/*
 * SANGAM — Integrated human assistance (requester and volunteer sides).
 *
 * Honest status: a request only shows "accepted" after a real volunteer action, and "verified" only after an
 * administrator or an approved partner organisation verified that volunteer. Volunteers are never described as
 * certified interpreters. Only minimal information is collected; no contact details are required or stored.
 * Server side: server/assist.js. Organisation partnerships: assets/orgs.js.
 */
(function () {
  "use strict";
  var SG = window.Sangam || {};
  var $ = SG.$ || function (s, r) { return (r || document).querySelector(s); };
  var ic = SG.ic || function (n) { return '<svg class="icon" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  var esc = SG.esc || function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var toast = SG.toast || function () {};
  function say(msg, level) { if (SG.announce) SG.announce(msg, level || "info"); }

  function api(path, opts) {
    opts = opts || {};
    var headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
    return fetch(path, Object.assign({}, opts, { headers: headers })).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (b) { if (!r.ok) { var e = new Error(b.message || b.error || r.status); e.status = r.status; e.code = b.error; throw e; } return b; });
    });
  }
  var REQ_KEY = "sangam.assist.req", VOL_IDENT_KEY = "sangam.assist.volIdent", BLOCK_KEY = "sangam.assist.blocked";
  function getJ(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function setJ(k, v) { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) {} }
  function getReq() { return getJ(REQ_KEY); } function setReq(v) { setJ(REQ_KEY, v); }
  function getVol() { return getJ(VOL_IDENT_KEY); } function setVol(v) { setJ(VOL_IDENT_KEY, v); }
  // Volunteers this person blocked: opaque references only (they reveal nothing about the volunteer).
  function blocked() { var b = getJ(BLOCK_KEY); return Array.isArray(b) ? b.slice(0, 20) : []; }
  function addBlocked(ref) { if (!ref) return; var b = blocked().filter(function (x) { return x !== ref; }); b.unshift(ref); setJ(BLOCK_KEY, b.slice(0, 20)); }
  function volHeaders(v) { return { "X-Volunteer-Id": v.volunteerId, "X-Volunteer-Key": v.volunteerKey }; }
  function keepVol(res) { var v = getVol() || {}; ["volunteerId", "displayName", "languages", "categories", "skills", "availability", "registered", "suspended", "verification", "organisation", "feedback", "activeRequests"].forEach(function (k) { if (res[k] !== undefined) v[k] = res[k]; }); if (res.volunteerKey) v.volunteerKey = res.volunteerKey; setVol(v); return v; }

  var CATS = [
    ["language", "Language assistance", "languages"],
    ["communication", "Communication support", "message-circle"],
    ["accessibility", "Accessibility guidance", "accessibility"],
    ["interpreter", "Sign-language help (volunteer, not a certified interpreter)", "hand"]
  ];
  var METHODS = ["Text chat", "Voice call", "Video call", "In person", "Any"];
  var AVAIL_OPTS = [["available", "Available"], ["busy", "Busy"], ["offline", "Offline"]];
  var REASONS = [["inappropriate", "Inappropriate or disrespectful"], ["unsafe", "Made me feel unsafe"], ["privacy", "Asked for private information"], ["no_show", "Did not help / did not respond"], ["spam", "Spam or advertising"], ["other", "Something else"]];
  var pollTimer = null, mode = "request", lastStatus = null;

  function gotoJoin(url) { if (!url) return; location.hash = url.indexOf("#") >= 0 ? url.slice(url.indexOf("#")) : url; }
  function labelFor(cat) { var c = CATS.filter(function (x) { return x[0] === cat; })[0]; return c ? c[1] : cat; }
  function verifiedText(ok, by) { return ok ? ic("badge-check") + "Verified by " + esc(by) : "Not verified"; }

  function render() {
    var root = $("#assistRoot"); if (!root) return;
    root.innerHTML =
      '<div class="assist-switch" role="tablist" aria-label="Assistance mode">' +
        '<button class="seg on" role="tab" id="asTabReq" data-mode="request" aria-selected="true" aria-controls="assistBody">' + ic("hand-helping") + "I need help</button>" +
        '<button class="seg" role="tab" id="asTabVol" data-mode="volunteer" aria-selected="false" aria-controls="assistBody" tabindex="-1">' + ic("heart-handshake") + "I'm a volunteer</button>" +
      "</div>" +
      '<p class="assist-disclaimer">' + ic("info") + "Human assistance is optional. Volunteers are helpful people, not certified professionals or certified interpreters. For legal, medical or official settings, ask for a qualified interpreter. SANGAM has no partner organisations yet; see <a href=\"#/dashboard/orgs\">Organisation partnerships</a>.</p>" +
      '<div id="assistBody" role="tabpanel" aria-labelledby="asTabReq"></div>';
    var sw = root.querySelector(".assist-switch");
    function pick(b) {
      mode = b.dataset.mode;
      root.querySelectorAll(".seg").forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; });
      $("#assistBody").setAttribute("aria-labelledby", b.id);
      draw();
    }
    sw.addEventListener("click", function (e) { var b = e.target.closest("button[data-mode]"); if (b) pick(b); });
    sw.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      var tabs = [].slice.call(sw.querySelectorAll(".seg")), i = tabs.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault(); var n = tabs[(i + 1) % tabs.length]; n.focus(); pick(n);
    });
    draw();
  }
  function draw() { stopPoll(); if (mode === "request") drawRequest(); else drawVolunteer(); }

  /* ======================================================== requester side */
  function drawRequest() {
    var existing = getReq();
    if (existing) { drawStatus(existing); return; }
    $("#assistBody").innerHTML =
      '<form class="box assist-form" id="reqForm" novalidate>' +
        "<h3>Request assistance</h3>" +
        '<p class="note" id="asAvail" role="status">Checking how many volunteers are available…</p>' +
        '<fieldset class="assist-fs"><legend>Type of assistance</legend><div class="assist-cats" id="aCat">' +
          CATS.map(function (c, i) { return '<label class="radio-card"><input type="radio" name="cat" value="' + c[0] + '"' + (i === 0 ? " checked" : "") + ">" + ic(c[2]) + "<span>" + esc(c[1]) + "</span></label>"; }).join("") +
        "</div></fieldset>" +
        '<div class="assist-two">' +
          '<div><label for="aLang">Preferred language <span class="req">(required)</span></label><input id="aLang" class="in" type="text" maxlength="40" placeholder="e.g. Hindi, Odia, ISL" aria-describedby="aLangErr" required><p class="field-err" id="aLangErr" role="alert"></p></div>' +
          '<div><label for="aMethod">Preferred communication method</label><select id="aMethod" class="in">' + METHODS.map(function (m) { return '<option value="' + esc(m) + '">' + esc(m) + "</option>"; }).join("") + "</select></div>" +
        "</div>" +
        '<label for="aOrg">Who should help?</label><select id="aOrg" class="in"><option value="">Any registered volunteer</option></select>' +
        '<label for="aDesc">Briefly, what do you need? <span class="opt">(optional)</span></label>' +
        '<textarea id="aDesc" class="in" rows="3" maxlength="400" aria-describedby="aDescHelp" placeholder="A short description helps a volunteer decide."></textarea>' +
        '<p class="note" id="aDescHelp">Please do not include your phone number, address or medical details. The request is deleted from the server after a few hours.</p>' +
        '<label class="sign-check assist-consent"><input type="checkbox" id="aConsent" aria-describedby="aConsentErr"> I agree that volunteers can see this request (type, language, method and description). A chat only opens if a volunteer accepts and I choose to open it.</label>' +
        '<p class="field-err" id="aConsentErr" role="alert"></p>' +
        (blocked().length ? '<p class="note">' + blocked().length + " volunteer(s) you blocked will not see this request. <button class=\"btn btn-sm\" type=\"button\" id=\"aUnblock\">Clear my block list</button></p>" : "") +
        '<button class="btn btn-fill" type="submit">' + ic("hand-helping") + "Submit request</button>" +
        '<p class="note">We only store what you enter here. No name, phone number or contact details are required.</p>' +
      "</form>";
    api("/api/assist/stats").then(function (s) {
      var n = s.volunteersAvailable, el = $("#asAvail"); if (!el) return;
      el.textContent = n ? n + " volunteer" + (n === 1 ? " is" : "s are") + " available right now. Availability changes all the time, so this is not a promise." : "No volunteer is available right now. You can still send a request: it stays open for a few hours, and you can cancel it at any time.";
    }).catch(function () { var el = $("#asAvail"); if (el) el.textContent = "Could not check volunteer availability. Is the server running?"; });
    api("/api/orgs").then(function (d) {
      var sel = $("#aOrg"); if (!sel) return;
      (d.organisations || []).forEach(function (o) { var op = document.createElement("option"); op.value = o.id; op.textContent = "Volunteers of " + o.name + " (approved partner)"; sel.appendChild(op); });
    }).catch(function () {});
    var ub = $("#aUnblock"); if (ub) ub.addEventListener("click", function () { setJ(BLOCK_KEY, null); drawRequest(); toast("Block list cleared"); });
    $("#reqForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = e.target.querySelector("button[type=submit]");
      var cat = (document.querySelector('input[name="cat"]:checked') || {}).value;
      var body = { category: cat, language: $("#aLang").value.trim(), method: $("#aMethod").value, description: $("#aDesc").value.trim(), consent: $("#aConsent").checked, orgId: $("#aOrg").value || null, blocked: blocked() };
      $("#aLangErr").textContent = ""; $("#aConsentErr").textContent = ""; $("#aLang").removeAttribute("aria-invalid"); $("#aConsent").removeAttribute("aria-invalid");
      if (!body.language) { $("#aLangErr").textContent = "Enter the language you would like help in."; $("#aLang").setAttribute("aria-invalid", "true"); $("#aLang").focus(); return; }
      if (!body.consent) { $("#aConsentErr").textContent = "Tick the box to agree that volunteers can see your request, or do not send it."; $("#aConsent").setAttribute("aria-invalid", "true"); $("#aConsent").focus(); return; }
      btn.disabled = true;
      api("/api/assist/requests", { method: "POST", body: JSON.stringify(body) }).then(function (r) {
        var rec = { id: r.id, claimKey: r.claimKey, category: cat, language: body.language, method: body.method, description: body.description };
        setReq(rec); toast("Request submitted"); say("Request submitted. Waiting for a volunteer.", "important");
        drawStatus(rec);
      }).catch(function (err) { btn.disabled = false; toast(err.message || "Could not submit. Is the server running?"); });
    });
  }

  var STATUS_LABEL = {
    pending: ["hourglass", "Pending", "Waiting for a volunteer to accept."],
    accepted: ["check", "Accepted", "A volunteer accepted. You decide whether to open the conversation."],
    completed: ["badge-check", "Completed", "This assistance is complete."],
    cancelled: ["x", "Cancelled", "This request was cancelled."]
  };
  function drawStatus(rec) {
    var body = $("#assistBody");
    var qrRequested = false, qrDataUrl = null, qrError = null;
    function paint(data) {
      var st = data.status || "pending", L = STATUS_LABEL[st] || STATUS_LABEL.pending;
      if (lastStatus && lastStatus !== st && st === "accepted") { say("A volunteer accepted your request.", "important"); if (window.SangamOut && window.SangamOut.notify) window.SangamOut.notify("IMPORTANT"); }
      lastStatus = st;
      var keepFocus = document.activeElement && document.activeElement.id;
      body.innerHTML =
        '<div class="box assist-status" data-st="' + st + '">' +
          '<div class="as-head"><span class="as-badge">' + ic(L[0]) + esc(L[1]) + '</span><span class="as-cat">' + esc(labelFor(rec.category)) + "</span></div>" +
          '<p class="as-msg" role="status">' + esc(L[2]) + "</p>" +
          (data.note ? '<p class="note">' + esc(data.note) + "</p>" : "") +
          (st === "pending" ? '<p class="note">' + (data.availableNow ? data.availableNow + " volunteer" + (data.availableNow === 1 ? " is" : "s are") + " available who can see this request." : "No volunteer who can see this request is available right now. It stays open; you can cancel at any time.") + "</p>" : "") +
          '<dl class="as-meta"><div><dt>Language</dt><dd>' + esc(rec.language) + "</dd></div>" +
            "<div><dt>Method</dt><dd>" + esc(rec.method || "Any") + "</dd></div>" +
            (data.organisation ? "<div><dt>Organisation</dt><dd>" + esc(data.organisation) + "</dd></div>" : "") +
            (data.volunteerName ? "<div><dt>Volunteer</dt><dd>" + esc(data.volunteerName) + ' <span class="as-ver" data-ver="' + (data.volunteerVerified ? "yes" : "no") + '">' + verifiedText(data.volunteerVerified, data.volunteerVerifiedBy) + "</span></dd></div>" : "") + "</dl>" +
          (rec.description ? '<p class="as-desc">' + esc(rec.description) + "</p>" : "") +
          '<div class="row as-actions">' +
            (st === "accepted" && data.joinUrl ? '<button class="btn btn-fill" id="asJoin" type="button">' + ic("log-in") + "Open conversation</button>" : "") +
            (st === "accepted" ? '<button class="btn btn-sm" id="asOther" type="button">Ask for a different volunteer</button><button class="btn btn-sm" id="asDone" type="button">' + ic("check") + "End assistance session</button>" : "") +
            (st === "pending" || st === "accepted" ? '<button class="btn btn-sm" id="asCancel" type="button">' + ic("x") + "Cancel request</button>" : "") +
            ((st === "accepted" || ((st === "completed" || st === "pending") && data.volunteerRef)) ? '<button class="btn btn-sm" id="asReport" type="button" aria-expanded="false" aria-controls="asReportForm">Report or block the volunteer</button>' : "") +
            (st === "completed" || st === "cancelled" ? '<button class="btn btn-sm" id="asNew" type="button">' + ic("arrow-right") + "New request</button>" : "") +
          "</div>" +
          (st === "accepted" && data.qrDataUrl ? '<section class="as-qr" aria-labelledby="asQrTitle"><div><h3 id="asQrTitle">Join with a QR code</h3><p>Scan this code on another device to join the same help conversation. Share it only with the people taking part.</p></div><img src="' + esc(data.qrDataUrl) + '" width="192" height="192" alt="QR code for this private assistance conversation"></section>' : "") +
          (st === "accepted" && data.qrError ? '<p class="note" role="status">' + esc(data.qrError) + "</p>" : "") +
          (st === "accepted" ? '<p class="note">Opening the conversation connects you with this volunteer in a SANGAM chat. Your access settings stay on your device. You can leave at any time.</p>' : "") +
          (st === "completed" && !data.feedbackGiven && (data.volunteerRef) ? feedbackForm() : "") +
          (st === "completed" && data.feedbackGiven ? '<p class="note">Thank you for your feedback.</p>' : "") +
          '<form class="as-report" id="asReportForm" hidden><fieldset><legend>Report the volunteer</legend>' + REASONS.map(function (r, i) { return '<label class="sign-check"><input type="radio" name="asReason" value="' + r[0] + '"' + (i === 0 ? " checked" : "") + "> " + esc(r[1]) + "</label>"; }).join("") +
          '<label for="asRepNote">Anything else a moderator should know? <span class="opt">(optional)</span></label><textarea id="asRepNote" rows="2" maxlength="300"></textarea>' +
          '<p class="note">Reporting closes any open conversation with this volunteer and blocks them from your future requests on this device. A moderator reviews reports; three open reports suspend a volunteer.</p>' +
          '<div class="row"><button class="btn btn-emg btn-sm" type="submit">Send report and block</button><button class="btn btn-sm" type="button" id="asRepCancel">Cancel</button></div></fieldset></form>' +
          (st === "pending" ? '<p class="note as-live"><span class="live-pulse" aria-hidden="true"></span>Checking for a volunteer…</p>' : "") +
        "</div>";
      if (keepFocus && document.getElementById(keepFocus)) document.getElementById(keepFocus).focus();
      wire(data);
    }
    function feedbackForm() {
      return '<form class="as-fb" id="asFb"><fieldset><legend>How was the help? <span class="opt">(optional)</span></legend><div class="as-stars" role="radiogroup" aria-label="Rating from 1 to 5">' +
        [1, 2, 3, 4, 5].map(function (n) { return '<label class="chip"><input type="radio" name="asRate" value="' + n + '"><span>' + n + (n === 1 ? " (poor)" : n === 5 ? " (excellent)" : "") + "</span></label>"; }).join("") +
        '</div><label for="asFbNote">Comment <span class="opt">(optional, shared with the volunteer without your details)</span></label><textarea id="asFbNote" rows="2" maxlength="300"></textarea>' +
        '<p class="field-err" id="asFbErr" role="alert"></p><button class="btn btn-sm btn-fill" type="submit">Send feedback</button></fieldset></form>';
    }
    function act(path, payload, done) { return api("/api/assist/requests/" + rec.id + "/" + path, { method: "POST", body: JSON.stringify(Object.assign({ key: rec.claimKey }, payload || {})) }).then(function (r) { if (done) done(r); poll(); }, function (e) { toast(e.message || "Something went wrong."); }); }
    function wire(data) {
      var j = $("#asJoin"); if (j) j.addEventListener("click", function () { gotoJoin(data.joinUrl); });
      var dn = $("#asDone"); if (dn) dn.addEventListener("click", function () { act("end", null, function () { toast("Assistance session ended"); say("Assistance session ended.", "important"); }); });
      var oth = $("#asOther"); if (oth) oth.addEventListener("click", function () { act("decline-volunteer", null, function () { toast("Looking for another volunteer"); }); });
      var cancel = $("#asCancel"); if (cancel) cancel.addEventListener("click", function () { act("cancel", null, function () { toast("Request cancelled"); }); });
      var nw = $("#asNew"); if (nw) nw.addEventListener("click", function () { setReq(null); lastStatus = null; drawRequest(); });
      var rp = $("#asReport"), rf = $("#asReportForm");
      if (rp) rp.addEventListener("click", function () { stopPoll(); rf.hidden = false; rp.setAttribute("aria-expanded", "true"); rf.querySelector("input").focus(); });
      if (rf) {
        $("#asRepCancel").addEventListener("click", function () { rf.hidden = true; rp.setAttribute("aria-expanded", "false"); rp.focus(); poll(); });
        rf.addEventListener("submit", function (e) {
          e.preventDefault();
          var reason = (rf.querySelector('input[name="asReason"]:checked') || {}).value;
          act("report", { reason: reason, note: $("#asRepNote").value.trim() }, function (r) { addBlocked(r.volunteerRef || data.volunteerRef); toast("Reported. This volunteer is blocked from your requests."); say("Report sent. The volunteer is blocked from your requests.", "important"); });
        });
      }
      var fb = $("#asFb");
      if (fb) fb.addEventListener("submit", function (e) {
        e.preventDefault();
        var rate = (fb.querySelector('input[name="asRate"]:checked') || {}).value;
        if (!rate) { $("#asFbErr").textContent = "Choose a rating from 1 to 5, or leave the form empty."; return; }
        act("feedback", { rating: +rate, comment: $("#asFbNote").value.trim() }, function () { toast("Feedback sent"); });
      });
    }
    function poll() {
      api("/api/assist/requests/" + rec.id + "?key=" + encodeURIComponent(rec.claimKey) + (qrRequested ? "" : "&qr=1")).then(function (data) {
        if (data.qrDataUrl) { qrDataUrl = data.qrDataUrl; qrRequested = true; }
        if (data.status === "accepted" && data.qrError) { qrError = data.qrError; qrRequested = true; }
        if (data.status === "accepted" && qrRequested) { data.qrDataUrl = qrDataUrl; data.qrError = qrError; }
        paint(data);
        if (data.status === "pending" || data.status === "accepted") scheduleReqPoll(poll); else stopPoll();
      }).catch(function (e) {
        if (e.status === 404) { setReq(null); lastStatus = null; drawRequest(); var n = document.createElement("p"); n.className = "note"; n.setAttribute("role", "status"); n.textContent = "Your earlier request has expired or the server restarted, so it is gone. You can send a new one."; var f = $("#reqForm"); if (f) f.insertBefore(n, f.firstChild.nextSibling); }
        else scheduleReqPoll(poll);
      });
    }
    paint({ status: "pending" });
    poll();
  }
  function scheduleReqPoll(fn) { stopPoll(); pollTimer = setTimeout(fn, 4000); }

  /* ======================================================== volunteer side */
  function drawVolunteer() {
    var v = getVol() || {};
    var reg = !!v.registered;
    var ver = v.verification || { status: "unverified" };
    $("#assistBody").innerHTML =
      '<form class="box vol-id" id="volForm" novalidate>' +
        "<h3>" + (reg ? "Your volunteer profile" : "Register as a volunteer") + "</h3>" +
        (v.suspended ? '<p class="note emg-status" role="alert">Your volunteer profile is suspended while a report is reviewed by a moderator. You cannot take new requests until then.</p>' : "") +
        '<label for="volName">Volunteer display name</label>' +
        '<input id="volName" class="in" type="text" maxlength="60" placeholder="e.g. Asha" value="' + esc(v.displayName || "") + '">' +
        '<label for="volLangs">Languages you speak or sign</label>' +
        '<input id="volLangs" class="in" type="text" maxlength="200" placeholder="e.g. English, Hindi, ISL" value="' + esc((v.languages || []).join(", ")) + '">' +
        '<fieldset class="assist-fs"><legend>Types of help you can offer</legend><div class="assist-cats vol-cats" id="volCats">' +
          CATS.map(function (c) { var checked = (v.categories || []).indexOf(c[0]) >= 0 ? " checked" : ""; return '<label class="radio-card"><input type="checkbox" name="volcat" value="' + c[0] + '"' + checked + ">" + ic(c[2]) + "<span>" + esc(c[1]) + "</span></label>"; }).join("") +
        "</div></fieldset>" +
        '<label for="volSkills">Skills and experience <span class="opt">(optional)</span></label><textarea id="volSkills" class="in" rows="2" maxlength="200" placeholder="e.g. Basic ISL, worked at a Deaf club">' + esc(v.skills || "") + "</textarea>" +
        '<label for="volAvail">Availability</label>' +
        '<select id="volAvail" class="in">' + AVAIL_OPTS.map(function (a) { return '<option value="' + a[0] + '"' + (a[0] === (v.availability || "available") ? " selected" : "") + ">" + a[1] + "</option>"; }).join("") + "</select>" +
        '<p class="note">Available: you see new requests. Busy: set automatically while you help someone; you still see new requests. Offline: you see no new requests.</p>' +
        (reg ? "" : '<details class="vol-conduct" open><summary>Volunteer code of conduct</summary><ul><li>I help as a volunteer. I do not claim to be a certified or qualified interpreter unless SANGAM shows that I am verified.</li><li>I keep what people tell me private, and I never ask for phone numbers, addresses, passwords or money.</li><li>I am respectful and patient, and I let the person decide how the conversation goes.</li><li>I end the session if I cannot help, and I never pressure anyone.</li><li>I understand that people can report me, and that a moderator can suspend my profile.</li></ul></details>' +
          '<label class="sign-check"><input type="checkbox" id="volConduct" aria-describedby="volConductErr"> I have read and accept the volunteer code of conduct.</label><p class="field-err" id="volConductErr" role="alert"></p>') +
        '<div class="row"><button class="btn btn-fill btn-sm" id="volSave" type="submit">' + (reg ? "Save profile" : "Register") + "</button>" + (v.volunteerId ? '<button class="btn btn-sm" id="volDelete" type="button">Delete my volunteer profile</button>' : "") + "</div>" +
        '<p class="note" id="volMsg" role="status"></p>' +
      "</form>" +
      (reg ? '<div class="box vol-ver"><h3>Verification</h3><p>' + (ver.status === "verified" ? ic("badge-check") + " Verified by " + esc(ver.by) + "." : ver.status === "pending" ? "You asked to be verified. An administrator or your partner organisation will review it." : ver.status === "rejected" ? "Verification was not granted" + (ver.note ? ": " + esc(ver.note) : ".") : "Not verified. People you help are told this.") + "</p>" +
        (ver.status === "unverified" || ver.status === "rejected" ? '<label for="volVerNote">What should a reviewer know? <span class="opt">(optional)</span></label><textarea id="volVerNote" rows="2" maxlength="300"></textarea><button class="btn btn-sm" type="button" id="volVerAsk">Ask to be verified</button>' : "") +
        '<h4 class="pbox-h">Partner organisation</h4><p class="note">' + (v.organisation ? esc(v.organisation.name) + ": " + (v.organisation.status === "approved" ? "you are an approved volunteer." : "waiting for the organisation to approve you.") : "Not linked to an organisation. If an approved partner gave you a join code, enter it here.") + '</p>' +
        '<div class="row"><label for="volOrgCode" class="vis-hidden">Organisation join code</label><input id="volOrgCode" class="in" type="text" maxlength="12" placeholder="Join code" autocomplete="off"><button class="btn btn-sm" type="button" id="volOrgJoin">Join organisation</button>' + (v.organisation ? '<button class="btn btn-sm" type="button" id="volOrgLeave">Leave organisation</button>' : "") + "</div>" +
        '<p class="note">Feedback: ' + ((v.feedback || {}).count ? v.feedback.count + " rating(s), average " + v.feedback.average + " out of 5." : "none yet.") + "</p></div>" : "") +
      (reg ? '<div class="vol-list-head"><h3>Requests</h3><button class="btn btn-sm" id="volRefresh" type="button">' + ic("rotate-ccw") + "Refresh</button></div>" +
        '<div id="volList" class="vol-list" aria-live="polite"><p class="note">Loading…</p></div>' : '<p class="note">Register to see requests for help.</p>');
    wireVolForm(v);
    if (reg) {
      $("#volRefresh").addEventListener("click", loadVol);
      api("/api/assist/volunteer/me", { headers: volHeaders(v) }).then(function (me) { var before = JSON.stringify([v.verification, v.organisation, v.suspended, v.feedback]); var nv = keepVol(me); if (JSON.stringify([nv.verification, nv.organisation, nv.suspended, nv.feedback]) !== before) drawVolunteer(); else loadVol(); })
        .catch(function (e) { if (e.status === 401) { setVol(null); drawVolunteer(); } else loadVol(); });
    }
  }
  function wireVolForm(v) {
    function fields() {
      return {
        displayName: $("#volName").value.trim() || "Volunteer",
        languages: ($("#volLangs").value || "").split(",").map(function (l) { return l.trim(); }).filter(Boolean),
        categories: [].slice.call(document.querySelectorAll('input[name="volcat"]:checked')).map(function (c) { return c.value; }),
        skills: $("#volSkills").value.trim(), availability: $("#volAvail").value
      };
    }
    $("#volForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var b = fields(), msg = $("#volMsg");
      if (!v.registered) {
        if (!$("#volConduct").checked) { $("#volConductErr").textContent = "You need to accept the code of conduct to register."; $("#volConduct").setAttribute("aria-invalid", "true"); $("#volConduct").focus(); return; }
        b.acceptConduct = true;
      }
      var p = v.volunteerId && v.volunteerKey ? api("/api/assist/volunteer", { method: "PUT", headers: volHeaders(v), body: JSON.stringify(b) }) : api("/api/assist/volunteer", { method: "POST", body: JSON.stringify(b) });
      p.then(function (res) { var was = v.registered; keepVol(res); toast(was ? "Profile saved" : "Registered. Thank you for volunteering."); say(was ? "Profile saved." : "Registered as a volunteer.", "important"); drawVolunteer(); })
        .catch(function (err) { if (err.status === 401) { setVol(null); msg.textContent = "Your volunteer identity on this device was not recognised (the server data may have been reset). Register again."; drawVolunteer(); } else msg.textContent = err.message || "Could not save. Is the server running?"; });
    });
    var del = $("#volDelete"), armed = false;
    if (del) del.addEventListener("click", function () {
      if (!armed) { armed = true; del.textContent = "Press again to delete"; $("#volMsg").textContent = "This deletes your volunteer profile from the server. Requests you accepted go back to the queue."; setTimeout(function () { armed = false; if (del.isConnected) del.textContent = "Delete my volunteer profile"; }, 8000); return; }
      api("/api/assist/volunteer", { method: "DELETE", headers: volHeaders(v) }).then(function () { setVol(null); toast("Volunteer profile deleted"); drawVolunteer(); }, function (e) { if (e.status === 401) { setVol(null); drawVolunteer(); } else toast(e.message); });
    });
    var ask = $("#volVerAsk"); if (ask) ask.addEventListener("click", function () { api("/api/assist/volunteer/verification", { method: "POST", headers: volHeaders(v), body: JSON.stringify({ note: $("#volVerNote").value.trim() }) }).then(function (r) { keepVol(r); toast("Verification requested"); drawVolunteer(); }, function (e) { toast(e.message); }); });
    var jn = $("#volOrgJoin"); if (jn) jn.addEventListener("click", function () { var code = $("#volOrgCode").value.trim(); if (!code) { $("#volOrgCode").focus(); return; } api("/api/assist/volunteer/affiliate", { method: "POST", headers: volHeaders(v), body: JSON.stringify({ joinCode: code }) }).then(function (r) { keepVol(r); toast("Request sent to " + r.organisation.name); drawVolunteer(); }, function (e) { toast(e.message || "That code did not work."); }); });
    var lv = $("#volOrgLeave"); if (lv) lv.addEventListener("click", function () { api("/api/assist/volunteer/affiliate", { method: "POST", headers: volHeaders(v), body: JSON.stringify({ joinCode: "" }) }).then(function (r) { keepVol(r); r.organisation = null; var nv = getVol(); nv.organisation = null; setVol(nv); drawVolunteer(); }, function (e) { toast(e.message); }); });
  }

  function loadVol() {
    var v = getVol(); if (!v || !v.volunteerKey) return;
    api("/api/assist/requests", { headers: volHeaders(v) }).then(function (d) {
      var list = d.requests || [], el = $("#volList"); if (!el) return;
      var active = list.filter(function (r) { return r.status === "accepted"; }), open = list.filter(function (r) { return r.status !== "accepted"; });
      var html = "";
      if (active.length) html += '<h4 class="pbox-h">Your active assistance sessions</h4>' + active.map(card).join("");
      html += '<h4 class="pbox-h">Open requests</h4>';
      if (d.availability === "offline") html += '<p class="note">You are Offline, so new requests are hidden. Set yourself Available to see them.</p>';
      else if (d.suspended) html += '<p class="note">Suspended: new requests are hidden.</p>';
      else if (!open.length) html += '<p class="note vol-empty">' + ic("check") + "No open requests right now. Thank you for being here.</p>";
      html += open.map(card).join("");
      el.innerHTML = html;
      stopPoll(); pollTimer = setTimeout(loadVol, 5000);
    }).catch(function (e) {
      var el = $("#volList"); if (el) el.innerHTML = '<p class="note">' + (e.status === 401 ? "Your volunteer identity was not recognised. Register again." : "Could not load requests. Is the server running?") + "</p>";
      if (e.status === 401) { setVol(null); }
    });
  }
  function card(r) {
    var accepted = r.status === "accepted";
    return '<article class="vol-card" data-id="' + esc(r.id) + '" aria-label="' + esc(labelFor(r.category)) + ", " + esc(r.language) + '">' +
      '<div class="vc-top"><span class="vc-cat">' + esc(labelFor(r.category)) + "</span>" + (r.assignedToYou ? '<span class="vc-age">Assigned to you by ' + esc(r.organisation || "your organisation") + "</span>" : r.organisation ? '<span class="vc-age">For ' + esc(r.organisation) + "</span>" : "") +
        '<span class="vc-age">' + timeAgo(r.createdAt) + "</span></div>" +
      '<dl class="vc-meta"><div><dt>Language</dt><dd>' + esc(r.language) + "</dd></div><div><dt>Method</dt><dd>" + esc(r.method) + "</dd></div></dl>" +
      (r.description ? '<p class="vc-desc">' + esc(r.description) + "</p>" : '<p class="vc-desc muted">No extra details.</p>') +
      (accepted
        ? '<div class="row"><button class="btn btn-sm btn-fill" data-vact="open" data-url="' + esc(r.joinUrl || "") + '">' + ic("log-in") + "Open conversation</button><button class=\"btn btn-sm\" data-vact=\"complete\" data-id=\"" + esc(r.id) + '">' + ic("check") + "Complete</button></div>"
        : '<div class="row"><button class="btn btn-sm btn-fill" data-vact="accept" data-id="' + esc(r.id) + '">' + ic("check") + "Accept</button>" +
          '<button class="btn btn-sm" data-vact="decline" data-id="' + esc(r.id) + '">' + ic("x") + "Decline</button><button class=\"btn btn-sm\" data-vact=\"report\" data-id=\"" + esc(r.id) + '">Report</button></div>') +
      "</article>";
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("#volList [data-vact]"); if (!b) return;
    var id = b.dataset.id, v = getVol(); if (!v) return;
    var act = b.dataset.vact;
    if (act === "open") { var url = b.dataset.url; var m = url.match(/#\/join\/([^/]+)\//); if (m && v.hostKeys && v.hostKeys[m[1]]) { try { sessionStorage.setItem("sangam.hostkey." + m[1], v.hostKeys[m[1]]); } catch (x) {} } gotoJoin(url); return; }
    if (act === "decline") { api("/api/assist/requests/" + id + "/decline", { method: "POST", headers: volHeaders(v), body: "{}" }).then(loadVol, function () { toast("Could not decline."); }); return; }
    if (act === "complete") { api("/api/assist/requests/" + id + "/complete", { method: "POST", headers: volHeaders(v), body: "{}" }).then(function () { toast("Marked complete. Thank you."); loadVol(); }, function (x) { toast(x.message); }); return; }
    if (act === "report") {
      // A small inline form keeps this keyboard and screen-reader friendly (no browser prompt).
      var art = b.closest(".vol-card"); if (art.querySelector(".vc-report")) return;
      var f = document.createElement("form"); f.className = "vc-report";
      f.innerHTML = '<label for="vcR-' + esc(id) + '">Why are you reporting this request?</label><select id="vcR-' + esc(id) + '">' + REASONS.map(function (r) { return '<option value="' + r[0] + '">' + esc(r[1]) + "</option>"; }).join("") + '</select><div class="row"><button class="btn btn-sm btn-emg" type="submit">Report and hide</button><button class="btn btn-sm" type="button">Cancel</button></div>';
      art.appendChild(f); stopPoll(); f.querySelector("select").focus();
      f.querySelector('button[type="button"]').addEventListener("click", function () { f.remove(); b.focus(); loadVol(); });
      f.addEventListener("submit", function (ev) { ev.preventDefault(); api("/api/assist/requests/" + id + "/report", { method: "POST", headers: volHeaders(v), body: JSON.stringify({ reason: f.querySelector("select").value }) }).then(function () { toast("Reported. You will not see this request again."); loadVol(); }, function (x) { toast(x.message); }); });
      return;
    }
    if (act === "accept") {
      b.disabled = true;
      api("/api/assist/requests/" + id + "/accept", { method: "POST", headers: volHeaders(v), body: JSON.stringify({ volunteerName: v.displayName || "Volunteer" }) }).then(function (res) {
        toast("Accepted. Opening the conversation…");
        // The volunteer hosts the derived chat. Keep the hostKey so connect.js can pick it up (and so "Open
        // conversation" in the active list can, later).
        try { if (res.hostKey && res.joinUrl) { var m2 = res.joinUrl.match(/#\/join\/([^/]+)\/([^/?&]+)/); if (m2) { sessionStorage.setItem("sangam.hostkey." + m2[1], res.hostKey); sessionStorage.setItem("sangam.share." + m2[1], JSON.stringify({ joinUrl: res.joinUrl, qrDataUrl: res.qrDataUrl || null, qrError: res.qrError || null })); var nv = getVol(); nv.hostKeys = nv.hostKeys || {}; nv.hostKeys[m2[1]] = res.hostKey; var ks = Object.keys(nv.hostKeys); if (ks.length > 10) delete nv.hostKeys[ks[0]]; setVol(nv); } } } catch (x) {}
        gotoJoin(res.joinUrl);
      }).catch(function (err) { b.disabled = false; toast(err.message || "Could not accept (maybe already taken)."); loadVol(); });
    }
  });

  function timeAgo(ts) { var s = Math.floor((Date.now() - ts) / 1000); if (s < 60) return s + "s ago"; var m = Math.floor(s / 60); if (m < 60) return m + "m ago"; return Math.floor(m / 60) + "h ago"; }
  function stopPoll() { if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; } }

  function onHash() {
    var active = (location.hash || "").indexOf("#/dashboard/assist") === 0;
    if (active) { if (!$("#assistRoot").children.length) render(); else draw(); }
    else stopPoll();
  }
  function boot() {
    if ($("#assistRoot") && !$("#assistRoot").children.length && (location.hash || "").indexOf("#/dashboard/assist") === 0) render();
    window.addEventListener("hashchange", onHash);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
