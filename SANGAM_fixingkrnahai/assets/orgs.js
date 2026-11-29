/*
 * SANGAM — Organisation partnerships.
 *
 *   Directory          approved partners only. SANGAM has none yet, and the page says so. No demonstration
 *                      organisations, volunteers or badges are shown.
 *   Enquiry            an organisation describes itself and asks to partner. It receives a reference and a key.
 *   Status / console   the same reference and key show the review status, and after approval open the
 *                      organisation console: public profile, volunteer join code, approve / verify / remove
 *                      volunteers, assign requests that were directed to the organisation.
 *   Administrator      (only when the server has ASSIST_ADMIN_TOKEN) review enquiries, verify volunteers, handle reports.
 *
 * Keys are kept in this tab's sessionStorage only (gone when the tab closes), never in localStorage.
 */
(function () {
  "use strict";
  var SG = window.Sangam || {};
  var $ = SG.$, esc = SG.esc, ic = SG.ic, toast = SG.toast || function () {};
  var root = $ && $("#orgsRoot"); if (!root) return;
  function api(path, opts) {
    opts = opts || {};
    return fetch(path, Object.assign({}, opts, { headers: Object.assign({ "Content-Type": "application/json" }, opts.headers || {}) })).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (b) { if (!r.ok) { var e = new Error(b.message || b.error || r.status); e.status = r.status; e.code = b.error; throw e; } return b; });
    });
  }
  var TYPES = [["sign_language", "Sign language"], ["deaf_hard_of_hearing", "Deaf and hard of hearing"], ["blind_low_vision", "Blind and low vision"], ["aac_speech", "AAC and speech"], ["deafblind", "Deafblind"], ["language", "Spoken language help"], ["general_disability", "General disability support"], ["other", "Other"]];
  var STATUS = { received: "Received, waiting for review", under_review: "Under review", info_requested: "More information needed", approved: "Approved partner", declined: "Not approved", suspended: "Partnership suspended" };
  var ORG_KEY = "sangam.org.cred", ADMIN_KEY = "sangam.admin.token";
  function ss(k, v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || "null"); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function typeName(t) { var x = TYPES.filter(function (y) { return y[0] === t; })[0]; return x ? x[1] : t; }

  root.innerHTML =
    '<div class="box"><h3 id="orgDirH">Partner organisations</h3><div id="orgDir" aria-labelledby="orgDirH"><p class="note">Loading…</p></div></div>' +
    '<div class="org-grid">' +
    '<form class="box assist-form" id="orgForm" novalidate aria-labelledby="orgFormH"><h3 id="orgFormH">Partnership enquiry</h3>' +
      '<p class="note">For volunteer groups, Deaf and disability organisations and accessibility groups that would like to offer help through SANGAM. A SANGAM administrator reviews every enquiry before anything is shown publicly.</p>' +
      '<label for="oName">Organisation name <span class="req">(required)</span></label><input id="oName" class="in" maxlength="120" autocomplete="organization" aria-describedby="oNameErr"><p class="field-err" id="oNameErr" role="alert"></p>' +
      '<label for="oDesc">What does your organisation do? <span class="req">(required)</span></label><textarea id="oDesc" class="in" rows="3" maxlength="1000" aria-describedby="oDescErr"></textarea><p class="field-err" id="oDescErr" role="alert"></p>' +
      '<fieldset class="assist-fs"><legend>Type of assistance you provide</legend><div class="chips">' + TYPES.map(function (t) { return '<label class="chip"><input type="checkbox" name="oType" value="' + t[0] + '"><span>' + esc(t[1]) + "</span></label>"; }).join("") + "</div></fieldset>" +
      '<div class="assist-two"><div><label for="oLangs">Languages supported</label><input id="oLangs" class="in" maxlength="200" placeholder="e.g. ISL, Hindi, Odia"></div><div><label for="oCap">Volunteers you could offer (approximate)</label><input id="oCap" class="in" type="number" min="0" max="100000" inputmode="numeric"></div></div>' +
      '<div class="assist-two"><div><label for="oContact">Contact person <span class="req">(required)</span></label><input id="oContact" class="in" maxlength="80" autocomplete="name" aria-describedby="oContactErr"><p class="field-err" id="oContactErr" role="alert"></p></div><div><label for="oEmail">Contact email <span class="req">(required, private)</span></label><input id="oEmail" class="in" type="email" maxlength="120" autocomplete="email" aria-describedby="oEmailErr"><p class="field-err" id="oEmailErr" role="alert"></p></div></div>' +
      '<div class="assist-two"><div><label for="oWeb">Website <span class="opt">(optional, https://…)</span></label><input id="oWeb" class="in" type="url" maxlength="200"></div><div><label for="oPublic">Public contact shown if approved <span class="opt">(optional)</span></label><input id="oPublic" class="in" maxlength="120"></div></div>' +
      '<label class="sign-check"><input type="checkbox" id="oConsent" aria-describedby="oConsentErr"> SANGAM may store these details to review this enquiry. The contact email is only seen by SANGAM administrators.</label><p class="field-err" id="oConsentErr" role="alert"></p>' +
      '<button class="btn btn-fill" type="submit">Send enquiry</button><div id="orgSent" role="status"></div></form>' +
    '<div class="box" id="orgAccess"><h3>Enquiry status and organisation console</h3>' +
      '<p class="note">Use the reference and key you received when you sent the enquiry. After approval the same key opens your console.</p>' +
      '<label for="oRef">Reference</label><input id="oRef" class="in" autocomplete="off"><label for="oKey">Key</label><input id="oKey" class="in" type="password" autocomplete="off">' +
      '<div class="row"><button class="btn btn-sm btn-fill" id="oOpen" type="button">Check status</button><button class="btn btn-sm" id="oForget" type="button">Forget on this tab</button></div>' +
      '<div id="orgConsole" aria-live="polite"></div></div>' +
    "</div>" +
    '<details class="box" id="orgAdmin"><summary>Administrator review</summary><p class="note">Only for SANGAM administrators. It works only when the server has ASSIST_ADMIN_TOKEN set, and the token stays in this tab only.</p>' +
      '<div class="row"><label for="admTok">Administrator token</label><input id="admTok" class="in" type="password" autocomplete="off"><button class="btn btn-sm" id="admGo" type="button">Open review</button></div><div id="admBody" aria-live="polite"></div></details>';

  /* ------------------------------------------------------------ directory */
  function loadDir() {
    api("/api/orgs").then(function (d) {
      var list = d.organisations || [], el = $("#orgDir");
      el.innerHTML = list.length ? '<ul class="org-list">' + list.map(function (o) {
        return '<li class="vol-card"><h4>' + esc(o.name) + '</h4><p>' + esc(o.description) + '</p><dl class="vc-meta"><div><dt>Helps with</dt><dd>' + esc((o.types || []).map(typeName).join(", ") || "Not stated") + "</dd></div><div><dt>Languages</dt><dd>" + esc((o.languages || []).join(", ") || "Not stated") + "</dd></div><div><dt>Volunteers on SANGAM</dt><dd>" + o.volunteers + "</dd></div><div><dt>Capacity</dt><dd>" + (o.capacity || "Not stated") + "</dd></div></dl>" +
          (o.publicContact ? '<p class="note">Contact: ' + esc(o.publicContact) + "</p>" : "") + (o.website ? '<p class="note"><a href="' + esc(o.website) + '" rel="noopener noreferrer" target="_blank">Website (opens in a new tab)</a></p>' : "") + "</li>";
      }).join("") + "</ul>" : '<p class="note">' + ic("info") + " SANGAM has no partner organisations yet. Nothing on this page is a demonstration: when real organisations are approved, they will be listed here. Until then, human assistance comes from individual registered volunteers, who are clearly marked as not verified unless someone verified them.</p>";
    }).catch(function () { $("#orgDir").innerHTML = '<p class="note">Could not load the directory. Is the server running?</p>'; });
  }

  /* ------------------------------------------------------------- enquiry */
  $("#orgForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = { name: $("#oName").value.trim(), description: $("#oDesc").value.trim(), contactName: $("#oContact").value.trim(), contactEmail: $("#oEmail").value.trim(), consent: $("#oConsent").checked };
    var errs = [["oName", !f.name && "Enter the organisation's name."], ["oDesc", !f.description && "Describe what your organisation does."], ["oContact", !f.contactName && "Enter a contact person."], ["oEmail", !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.contactEmail) && "Enter a valid email address, like name@example.org."], ["oConsent", !f.consent && "Tick the box so SANGAM may store these details for the review."]];
    var first = null;
    errs.forEach(function (x) { $("#" + x[0] + "Err").textContent = x[1] || ""; if (x[1]) { $("#" + x[0]).setAttribute("aria-invalid", "true"); first = first || x[0]; } else $("#" + x[0]).removeAttribute("aria-invalid"); });
    if (first) { $("#" + first).focus(); return; }
    var btn = this.querySelector("button[type=submit]"); btn.disabled = true;
    api("/api/orgs/enquiries", { method: "POST", body: JSON.stringify(Object.assign(f, {
      types: [].slice.call(document.querySelectorAll('input[name="oType"]:checked')).map(function (c) { return c.value; }),
      languages: $("#oLangs").value.split(",").map(function (x) { return x.trim(); }).filter(Boolean), capacity: $("#oCap").value, website: $("#oWeb").value.trim(), publicContact: $("#oPublic").value.trim()
    })) }).then(function (r) {
      btn.disabled = false; $("#orgForm").reset();
      $("#orgSent").innerHTML = '<div class="org-keys"><p><b>Enquiry received.</b> Save these two lines somewhere safe now: SANGAM cannot show the key again or email it.</p><p>Reference: <code>' + esc(r.id) + "</code></p><p>Key: <code>" + esc(r.enquiryKey) + '</code></p><button class="btn btn-sm" type="button" id="oCopy">Copy reference and key</button></div>';
      $("#oRef").value = r.id; $("#oKey").value = r.enquiryKey;
      $("#oCopy").addEventListener("click", function () { var t = "SANGAM partnership enquiry\nReference: " + r.id + "\nKey: " + r.enquiryKey; if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast("Copied"); }, function () { toast("Copy was blocked. Select the text instead."); }); });
      $("#orgSent").querySelector("b").setAttribute("tabindex", "-1"); $("#orgSent").querySelector("b").focus();
    }).catch(function (err) { btn.disabled = false; $("#orgSent").textContent = err.message || "Could not send. Is the server running?"; });
  });

  /* ------------------------------------------------------ status / console */
  function cred() { return { id: $("#oRef").value.trim(), key: $("#oKey").value.trim() }; }
  function oh(c) { return { "X-Org-Id": c.id, "X-Org-Key": c.key }; }
  function openConsole() {
    var c = cred(), box = $("#orgConsole");
    if (!c.id || !c.key) { box.innerHTML = '<p class="field-err" role="alert">Enter both the reference and the key.</p>'; return; }
    api("/api/orgs/enquiries/" + encodeURIComponent(c.id) + "?key=" + encodeURIComponent(c.key)).then(function (st) {
      ss(ORG_KEY, c);
      if (st.status !== "approved") { box.innerHTML = '<p class="as-badge">' + esc(STATUS[st.status] || st.status) + "</p>" + (st.statusNote ? '<p class="note">Note from SANGAM: ' + esc(st.statusNote) + "</p>" : "") + '<p class="note">' + esc(st.name) + ", sent " + new Date(st.createdAt).toLocaleDateString() + ".</p>"; return; }
      return api("/api/orgs/console", { headers: oh(c) }).then(drawConsole);
    }).catch(function (e) { box.innerHTML = '<p class="field-err" role="alert">' + esc(e.message || "Could not check.") + "</p>"; });
  }
  function drawConsole(d) {
    var o = d.organisation, box = $("#orgConsole");
    var avail = d.volunteers.filter(function (v) { return v.affiliation === "approved" && !v.suspended; });
    box.innerHTML = '<h4 class="pbox-h">' + esc(o.name) + ' <span class="as-badge">' + ic("badge-check") + "Approved partner</span></h4>" +
      '<p>Volunteer join code: <code>' + esc(o.joinCode) + '</code>. Give it to your volunteers: they enter it in Human assistance, then you approve them here.</p>' +
      '<h4 class="pbox-h">Volunteers (' + d.volunteers.length + ")</h4>" + (d.volunteers.length ? '<ul class="org-vols">' + d.volunteers.map(function (v) {
        return '<li class="vol-card"><b>' + esc(v.displayName) + "</b> <span class=\"note\">" + esc(v.affiliation === "approved" ? "approved" : "asked to join") + " · " + esc(v.availability) + (v.suspended ? " · suspended" : "") + " · " + (v.verification.status === "verified" ? "verified by " + esc(v.verification.by) : "not verified") + " · languages: " + esc(v.languages.join(", ") || "not stated") + "</span>" +
          '<div class="row">' + (v.affiliation !== "approved" ? '<button class="btn btn-sm btn-fill" data-ov="approve" data-vid="' + esc(v.volunteerId) + '">Approve</button>' : (v.verification.status === "verified" && v.verification.by === o.name ? '<button class="btn btn-sm" data-ov="unverify" data-vid="' + esc(v.volunteerId) + '">Remove verification</button>' : '<button class="btn btn-sm" data-ov="verify" data-vid="' + esc(v.volunteerId) + '">Mark as verified by us</button>')) + '<button class="btn btn-sm" data-ov="remove" data-vid="' + esc(v.volunteerId) + '">Remove</button></div></li>';
      }).join("") + "</ul>" : '<p class="note">No volunteers yet.</p>') +
      '<p class="note">Only mark someone verified when your organisation has actually checked them. SANGAM shows people your organisation’s name next to the word “verified”. Verification never means certified interpreter.</p>' +
      '<h4 class="pbox-h">Requests directed to you (' + d.requests.length + ")</h4>" + (d.requests.length ? d.requests.map(function (r) {
        return '<div class="vol-card"><b>' + esc(r.category) + "</b> · " + esc(r.language) + " · " + esc(r.method) + " · " + esc(r.status) + (r.description ? '<p class="vc-desc">' + esc(r.description) + "</p>" : "") +
          (r.status === "pending" ? '<div class="row"><label for="as-' + esc(r.id) + '">Offer to</label><select id="as-' + esc(r.id) + '"><option value="">Any of our volunteers</option>' + avail.map(function (v) { return '<option value="' + esc(v.volunteerId) + '"' + (r.assignedTo === v.volunteerId ? " selected" : "") + ">" + esc(v.displayName) + " (" + esc(v.availability) + ")</option>"; }).join("") + '</select><button class="btn btn-sm" data-assign="' + esc(r.id) + '">Assign</button></div>' : "") + "</div>";
      }).join("") : '<p class="note">No open requests for your organisation.</p>') +
      '<h4 class="pbox-h">Public profile</h4><label for="ocDesc">Description</label><textarea id="ocDesc" rows="3" maxlength="1000">' + esc(o.description) + '</textarea><div class="assist-two"><div><label for="ocLangs">Languages</label><input id="ocLangs" class="in" value="' + esc((o.languages || []).join(", ")) + '"></div><div><label for="ocCap">Capacity</label><input id="ocCap" class="in" type="number" min="0" value="' + esc(o.capacity || 0) + '"></div></div><label for="ocPub">Public contact</label><input id="ocPub" class="in" value="' + esc(o.publicContact || "") + '"><button class="btn btn-sm" id="ocSave" type="button">Save public profile</button>' +
      '<p class="note" id="ocMsg" role="status"></p>';
  }
  $("#oOpen").addEventListener("click", openConsole);
  $("#oForget").addEventListener("click", function () { ss(ORG_KEY, null); $("#oRef").value = ""; $("#oKey").value = ""; $("#orgConsole").innerHTML = '<p class="note">Forgotten on this tab.</p>'; });
  $("#orgConsole").addEventListener("click", function (e) {
    var c = cred(), b = e.target.closest("[data-ov]"), as = e.target.closest("[data-assign]");
    if (b) { api("/api/orgs/console/volunteers/" + encodeURIComponent(b.dataset.vid), { method: "POST", headers: oh(c), body: JSON.stringify({ action: b.dataset.ov }) }).then(function (d) { drawConsole(d); $("#ocMsg").textContent = "Updated."; }, function (x) { toast(x.message); }); return; }
    if (as) { var vid = $("#as-" + as.dataset.assign).value || null; api("/api/orgs/console/requests/" + encodeURIComponent(as.dataset.assign) + "/assign", { method: "POST", headers: oh(c), body: JSON.stringify({ volunteerId: vid }) }).then(function (d) { drawConsole(d); $("#ocMsg").textContent = vid ? "Offered to that volunteer only. They can accept or decline." : "Open to all your volunteers."; }, function (x) { toast(x.message); }); return; }
    if (e.target.closest("#ocSave")) api("/api/orgs/console", { method: "PUT", headers: oh(c), body: JSON.stringify({ description: $("#ocDesc").value, languages: $("#ocLangs").value.split(",").map(function (x) { return x.trim(); }).filter(Boolean), capacity: $("#ocCap").value, publicContact: $("#ocPub").value }) }).then(function (d) { drawConsole(d); $("#ocMsg").textContent = "Public profile saved."; loadDir(); }, function (x) { toast(x.message); });
  });

  /* -------------------------------------------------------- administrator */
  function ah() { return { "X-Admin-Token": ss(ADMIN_KEY) || "" }; }
  function loadAdmin() {
    var body = $("#admBody");
    api("/api/assist/admin/overview", { headers: ah() }).then(function (d) {
      body.innerHTML =
        '<h4 class="pbox-h">Partnership enquiries (' + d.organisations.length + ")</h4>" + (d.organisations.map(function (o) {
          return '<div class="vol-card"><b>' + esc(o.name) + "</b> · " + esc(STATUS[o.status] || o.status) + '<p class="note">' + esc(o.description) + "</p><p class=\"note\">Contact: " + esc(o.contactName) + " &lt;" + esc(o.contactEmail) + "&gt; · types: " + esc((o.types || []).map(typeName).join(", ")) + " · languages: " + esc((o.languages || []).join(", ")) + " · capacity " + o.capacity + '</p><div class="row"><label for="adN-' + esc(o.id) + '">Note</label><input id="adN-' + esc(o.id) + '" class="in" maxlength="300">' +
            ["under_review", "info_requested", "approved", "declined", "suspended"].map(function (s) { return '<button class="btn btn-sm" data-org="' + esc(o.id) + '" data-st="' + s + '">' + esc(STATUS[s]) + "</button>"; }).join("") + "</div></div>";
        }).join("") || '<p class="note">None.</p>') +
        '<h4 class="pbox-h">Volunteers (' + d.volunteers.length + ")</h4>" + (d.volunteers.map(function (v) {
          return '<div class="vol-card"><b>' + esc(v.displayName) + "</b> · " + (v.registered ? "registered" : "not registered") + " · " + esc(v.verification.status) + (v.verification.by ? " by " + esc(v.verification.by) : "") + (v.suspended ? " · SUSPENDED" : "") + " · open reports: " + v.openReports + (v.verificationRequestNote ? '<p class="note">Verification request: ' + esc(v.verificationRequestNote) + "</p>" : "") +
            '<div class="row">' + ["verify", "reject", v.suspended ? "unsuspend" : "suspend"].map(function (a) { return '<button class="btn btn-sm" data-vol="' + esc(v.volunteerId) + '" data-a="' + a + '">' + a.charAt(0).toUpperCase() + a.slice(1) + "</button>"; }).join("") + "</div></div>";
        }).join("") || '<p class="note">None.</p>') +
        '<h4 class="pbox-h">Reports (' + d.reports.length + ")</h4>" + (d.reports.map(function (r) {
          return '<div class="vol-card">' + esc(r.kind === "volunteer" ? "About a volunteer" : "About a request") + " · " + esc(r.reason) + " · " + esc(r.status) + " · " + new Date(r.at).toLocaleString() + (r.note ? '<p class="note">' + esc(r.note) + "</p>" : "") + (r.status === "open" ? '<div class="row"><button class="btn btn-sm" data-rep="' + esc(r.id) + '" data-s="actioned">Actioned</button><button class="btn btn-sm" data-rep="' + esc(r.id) + '" data-s="dismissed">Dismiss</button></div>' : "") + "</div>";
        }).join("") || '<p class="note">None.</p>') + '<p class="note" id="admMsg" role="status"></p>';
    }).catch(function (e) { body.innerHTML = '<p class="field-err" role="alert">' + esc(e.status === 503 ? "Administration is not configured on this server (ASSIST_ADMIN_TOKEN is not set)." : e.status === 401 ? "That token is not correct." : e.message) + "</p>"; });
  }
  $("#admGo").addEventListener("click", function () { ss(ADMIN_KEY, $("#admTok").value.trim()); $("#admTok").value = ""; loadAdmin(); });
  $("#admBody").addEventListener("click", function (e) {
    var o = e.target.closest("[data-org]"), v = e.target.closest("[data-vol]"), r = e.target.closest("[data-rep]");
    var done = function () { loadAdmin(); loadDir(); };
    if (o) api("/api/orgs/admin/" + encodeURIComponent(o.dataset.org), { method: "POST", headers: ah(), body: JSON.stringify({ status: o.dataset.st, note: ($("#adN-" + o.dataset.org) || {}).value || "" }) }).then(done, function (x) { toast(x.message); });
    if (v) api("/api/assist/admin/volunteers/" + encodeURIComponent(v.dataset.vol), { method: "POST", headers: ah(), body: JSON.stringify({ action: v.dataset.a }) }).then(done, function (x) { toast(x.message); });
    if (r) api("/api/assist/admin/reports/" + encodeURIComponent(r.dataset.rep), { method: "POST", headers: ah(), body: JSON.stringify({ status: r.dataset.s }) }).then(done, function (x) { toast(x.message); });
  });

  var saved = ss(ORG_KEY); if (saved) { $("#oRef").value = saved.id; $("#oKey").value = saved.key; }
  function onHash() { if ((location.hash || "").indexOf("#/dashboard/orgs") === 0) { loadDir(); if (saved && !$("#orgConsole").children.length) openConsole(); } }
  window.addEventListener("hashchange", onHash); onHash();
})();
