/*
 * Two-way conversation on one device (face to face), routed by MODEMESH.
 *
 * Two people share one phone, tablet or laptop. Each has their OWN settings: a named profile from this device or quick
 * settings that are not saved. Each sends in their own way (typing, speech to text, phrase board, text from a photo,
 * text from the Sign Language Camera) and receives in their own way (text, captions, speech, vibration, Braille
 * preview, visual alert). Every message goes through SangamMesh.normalize() and SangamMesh.route() with the
 * RECIPIENT's preferences, exactly like a message arriving from another device.
 *
 * For two separate devices use Connect & chat; MODEMESH runs there too, on each person's own device.
 * Nothing here is stored: the conversation disappears when the page is closed.
 */
(function () {
  "use strict";
  var SG = window.Sangam || {}, M = window.SangamMesh, PR = window.SangamProfiles;
  var $ = SG.$, esc = SG.esc, ic = SG.ic;
  var root = $ && $("#converseRoot"); if (!root || !M) return;

  var OUTS = (SG.outputModes ? SG.outputModes() : []);
  var SEND_WAYS = [
    { id: "typed", n: "Type", need: "text" },
    { id: "voice", n: "Speak", need: "voice" },
    { id: "phrase", n: "Phrase board", need: "symbols" },
    { id: "ocr", n: "Text from a photo", need: "camera" },
    { id: "sign", n: "Text from signing", need: "camera" }
  ];
  var QUICK = {
    A: { name: "Person A", inm: ["voice", "text"], outm: ["captions"], rate: 1, lang: "en-IN", autoRead: true, hapOn: true },
    B: { name: "Person B", inm: ["symbols", "text"], outm: ["audio", "captions"], rate: 1, lang: "en-IN", autoRead: true, hapOn: true }
  };
  var people = {
    A: { key: "A", src: PR ? PR.activeId() : "quick", quick: JSON.parse(JSON.stringify(QUICK.A)), source: "typed", speakAuto: true },
    B: { key: "B", src: "quick", quick: JSON.parse(JSON.stringify(QUICK.B)), source: "typed", speakAuto: true }
  };
  if (PR) { var others = PR.list().filter(function (x) { return !x.active; }); if (others.length) people.B.src = others[0].id; }
  var turn = null; // "A" | "B" | null
  function other(k) { return k === "A" ? "B" : "A"; }

  // The preferences MODEMESH uses for a person: their named profile's delivery preferences, or their quick settings.
  function prefsOf(k) {
    var p = people[k];
    if (p.src !== "quick" && PR) { var d = PR.delivery(p.src); if (d) return d; p.src = "quick"; }
    return p.quick;
  }
  function nameOf(k) { var p = prefsOf(k); return (p.displayName || p.name || ("Person " + k)).slice(0, 40); }
  function setPrefs(k, patch) {
    var p = people[k];
    if (p.src !== "quick" && PR) PR.update(p.src, patch); else Object.assign(p.quick, patch);
  }

  function personHtml(k) {
    return '<section class="cv-person box" data-person="' + k + '" aria-labelledby="cvH' + k + '">' +
      '<h3 id="cvH' + k + '" class="cv-name"></h3>' +
      '<div class="cv-who row"><label for="cvSrc' + k + '">Settings</label><select id="cvSrc' + k + '" class="cv-src"></select></div>' +
      '<div class="cv-who row cv-quickname"><label for="cvNm' + k + '">Name</label><input id="cvNm' + k + '" class="cv-nm" type="text" maxlength="40"></div>' +
      '<fieldset class="cv-recv"><legend>Receives as</legend><div class="chips cv-outs"></div><label class="sw mt"><input type="checkbox" class="cv-auto"><span class="tr" aria-hidden="true"></span>Speak messages to me automatically (when Spoken is chosen)</label></fieldset>' +
      '<div class="cv-inbox"><p class="cv-caption" aria-hidden="true" hidden></p><div class="cv-banner" role="status" hidden></div>' +
      '<div role="log" aria-live="polite" aria-label="Messages for person ' + k + '"><ul class="cv-log" tabindex="0" aria-label="Messages for person ' + k + '"><li class="cv-empty">No messages yet.</li></ul></div></div>' +
      '<div class="cv-turn" role="group" aria-label="Turn controls"><button class="chip-btn" type="button" data-t="claim">' + ic("hand") + 'Claim turn</button><button class="chip-btn" type="button" data-t="pass">' + ic("arrow-right") + 'Pass turn</button><button class="chip-btn" type="button" data-t="done">' + ic("check") + 'I have finished</button><button class="chip-btn" type="button" data-t="time">' + ic("hourglass") + 'I need more time</button><button class="chip-btn" type="button" data-t="clarify">' + ic("circle-help") + 'I need clarification</button></div>' +
      '<fieldset class="cv-send"><legend>Send</legend><div class="cv-ways" role="group" aria-label="Ways to send"></div>' +
      '<div class="cv-phr" hidden></div>' +
      '<p class="note cv-input-note" role="status"></p>' +
      '<label for="cvDraft' + k + '">Message (check it before sending)</label><textarea id="cvDraft' + k + '" class="cv-draft" rows="3" maxlength="1000"></textarea>' +
      '<div class="row"><button class="btn btn-fill btn-sm cv-sendbtn" type="button"></button><button class="btn btn-sm cv-clear" type="button">Clear</button></div>' +
      '<p class="note cv-report" role="status"></p></fieldset></section>';
  }

  root.innerHTML =
    '<div class="box cv-intro"><p>Two people, one device. Each person picks their own settings below. A message is always delivered the way the <b>person receiving it</b> chose, never the way the sender receives. Nothing is saved; the conversation disappears when you close the page. For two separate devices, use <a href="#/dashboard/connect">Connect &amp; chat</a>; the same routing runs there on each person’s own device.</p>' +
    '<nav class="cv-tools" aria-label="More ways to get communication help"><a class="btn btn-fill" href="#/dashboard/assist">' + ic("heart-handshake") + 'Request human assistance</a><a class="btn btn-line" href="#/dashboard/connect">' + ic("qr-code") + 'Start a QR conversation</a></nav>' +
    '<p class="cv-turnline" role="status" aria-live="polite"></p></div>' +
    '<div class="cv-grid">' + personHtml("A") + personHtml("B") + "</div>" +
    '<details class="box cv-how"><summary>How MODEMESH routed each message</summary><p class="note">Kept in this page’s memory only. Each line: where the message came from, who it went to, and which outputs were used, unavailable or stood in as a silent fallback.</p><ol class="cv-meshlog" id="cvMeshLog"><li>Nothing routed yet.</li></ol><button class="btn btn-sm" type="button" id="cvLogClear">Clear this list</button></details>';

  function el(k, sel) { return root.querySelector('[data-person="' + k + '"] ' + sel); }

  function drawPerson(k) {
    var pr = prefsOf(k), p = people[k];
    el(k, ".cv-name").textContent = nameOf(k) + (turn === k ? " — has the turn" : "");
    var srcSel = el(k, ".cv-src");
    var opts = (PR ? PR.list() : []).map(function (x) { return '<option value="' + esc(x.id) + '">Profile: ' + esc(x.name) + (x.active ? " (active)" : "") + "</option>"; }).join("");
    srcSel.innerHTML = opts + '<option value="quick">Quick settings (not saved)</option>';
    srcSel.value = p.src;
    el(k, ".cv-quickname").hidden = p.src !== "quick";
    el(k, ".cv-nm").value = p.quick.name;
    el(k, ".cv-outs").innerHTML = OUTS.map(function (o) {
      return '<label class="chip"><input type="checkbox" value="' + o.id + '"' + ((pr.outm || []).indexOf(o.id) >= 0 ? " checked" : "") + "><span>" + ic(o.i) + esc(o.n) + "</span></label>";
    }).join("");
    el(k, ".cv-auto").checked = p.speakAuto;
    var inm = pr.inm || [];
    el(k, ".cv-ways").innerHTML = SEND_WAYS.map(function (w) {
      var mainWay = inm.indexOf(w.need) >= 0 || w.id === "typed";
      return '<button class="chip-btn' + (mainWay ? "" : " cv-more") + '" type="button" data-way="' + w.id + '">' + esc(w.n) + (mainWay ? "" : " (not in their usual ways)") + "</button>";
    }).join("");
    el(k, ".cv-sendbtn").textContent = "Send to " + nameOf(other(k));
  }
  function drawTurn() {
    var line = root.querySelector(".cv-turnline");
    line.textContent = turn ? nameOf(turn) + " has the turn. Nobody has to reply straight away." : "No one has the turn. Either person can claim it, or just start.";
    ["A", "B"].forEach(function (k) {
      el(k, ".cv-name").textContent = nameOf(k) + (turn === k ? " — has the turn" : "");
      el(k, '[data-t="claim"]').hidden = !!turn;
      el(k, '[data-t="pass"]').hidden = turn !== k;
      el(k, '[data-t="done"]').hidden = turn !== k;
      root.querySelector('[data-person="' + k + '"]').setAttribute("data-turn", turn === k ? "holder" : "none");
    });
  }
  function drawLog() {
    var l = M.log(), ol = $("#cvMeshLog");
    if (!l.length) { ol.innerHTML = "<li>Nothing routed yet.</li>"; return; }
    var lbl = function (id) { var o = M.outputs[id]; return o ? o.label : id; };
    ol.innerHTML = l.map(function (x) {
      return "<li><b>" + esc((M.inputs[x.input] || {}).label || x.input) + "</b> → " + esc(x.to) + ": used " + esc(x.used.map(lbl).join(", ") || "none") +
        (x.unavailable.length ? "; unavailable " + esc(x.unavailable.map(lbl).join(", ")) : "") + (x.fallback.length ? "; silent fallback " + esc(x.fallback.map(lbl).join(", ")) : "") + "</li>";
    }).join("");
  }
  window.addEventListener("sangam:mesh-route", function () { if (!root.closest(".panel").hidden) drawLog(); });

  function system(k, text) {
    var log = el(k, ".cv-log"), e = log.querySelector(".cv-empty"); if (e) e.remove();
    var li = document.createElement("li"); li.className = "cv-sys"; li.textContent = text; log.appendChild(li); log.scrollTop = log.scrollHeight;
  }

  /* ---------------------------------------------------------------- delivery */
  function send(from) {
    var to = other(from), draft = el(from, ".cv-draft"), note = el(from, ".cv-report");
    var src = people[from].source || "typed";
    var n = M.normalize({ text: draft.value, source: src, reviewed: true, fromName: nameOf(from) });
    if (!n.ok) { note.textContent = n.message; draft.focus(); return; }
    var env = n.envelope;
    // The sender's own column shows what they sent, as plain text.
    var mine = el(from, ".cv-log"), e1 = mine.querySelector(".cv-empty"); if (e1) e1.remove();
    var me = document.createElement("li"); me.className = "cv-me"; me.innerHTML = '<span class="cv-t"></span><span class="note cv-src-l"></span>';
    me.querySelector(".cv-t").textContent = env.text; me.querySelector(".cv-src-l").textContent = "You sent this (" + M.inputs[env.source].label + ")."; mine.appendChild(me);
    // The recipient's column: the message is shown the way THEY chose.
    var log = el(to, ".cv-log"), e2 = log.querySelector(".cv-empty"); if (e2) e2.remove();
    var li = document.createElement("li"); li.className = "cv-them"; li.innerHTML = '<div class="msg-b"><span class="msg-who"></span><span class="cv-t"></span></div>';
    li.querySelector(".msg-who").textContent = nameOf(from); li.querySelector(".cv-t").textContent = env.text;
    log.appendChild(li); log.scrollTop = log.scrollHeight;
    var cap = el(to, ".cv-caption"); cap.hidden = true;
    var prefs = prefsOf(to);
    M.route(env, { name: nameOf(to), prefs: prefs }, {
      local: true, li: li, caption: cap,
      readAloud: people[to].speakAuto && (prefs.outm || []).indexOf("audio") >= 0,
      braille: function (d) { var b = document.createElement("span"); b.className = "msg-braille"; b.setAttribute("aria-hidden", "true"); b.textContent = d.cells; li.querySelector(".msg-b").appendChild(b); },
      visual: function (en) { var bn = el(to, ".cv-banner"); bn.textContent = "New message from " + (en.fromName || "the other person"); bn.hidden = false; bn.classList.remove("flash"); void bn.offsetWidth; bn.classList.add("flash"); setTimeout(function () { bn.hidden = true; }, 6000); }
    }).then(function (rep) {
      var lbl = function (id) { var o = M.outputs[id]; return o ? o.label.toLowerCase() : id; };
      var msg = "Delivered to " + nameOf(to) + " as " + (rep.used.map(lbl).join(", ") || "text on screen") + ".";
      if (rep.unavailable.length) msg += " Not available on this device: " + rep.unavailable.map(lbl).join(", ") + (rep.fallback.length ? " (shown as " + rep.fallback.map(lbl).join(", ") + " instead)" : "") + ".";
      note.textContent = msg;
      draft.value = ""; people[from].source = "typed";
      if (turn === from || !turn) { turn = to; drawTurn(); }
    });
  }

  /* --------------------------------------------------------- input methods */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, recFor = null;
  function stopDictation() { if (rec) { var r = rec; rec = null; try { r.stop(); } catch (e) { /* ignore */ } } if (recFor) { var b = el(recFor, '[data-way="voice"]'); if (b) b.textContent = "Speak"; recFor = null; } }
  function dictate(k) {
    var note = el(k, ".cv-input-note");
    if (rec && recFor === k) { stopDictation(); note.textContent = "Stopped listening. Check the words, then send."; return; }
    stopDictation();
    if (!SR) { note.textContent = "Speech to text needs Chrome or Edge. Type, or use the phrase board, instead."; return; }
    var r = new SR(), lang = prefsOf(k).lang || "en-US"; if (lang === "en-IN") lang = "en-US";
    r.lang = lang; r.continuous = true; r.interimResults = false;
    r.onresult = function (e) { var t = ""; for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript; t = t.trim(); if (!t) return; var d = el(k, ".cv-draft"); d.value = (d.value ? d.value.replace(/\s+$/, "") + " " : "") + t; people[k].source = "voice"; };
    r.onerror = function (e) { note.textContent = e.error === "not-allowed" || e.error === "service-not-allowed" ? "The microphone is blocked. Allow it in the browser settings, or type instead." : e.error === "no-speech" ? "Nothing was heard. Try again closer to the microphone." : "Listening stopped (" + e.error + ")."; stopDictation(); };
    r.onend = function () { if (rec === r) { try { r.start(); } catch (x) { stopDictation(); } } };
    try { r.start(); rec = r; recFor = k; el(k, '[data-way="voice"]').textContent = "Stop listening"; note.textContent = "Listening. What is said goes into the message box for checking. Nothing is sent by itself."; }
    catch (x) { note.textContent = "Could not start the microphone."; }
  }
  function phrases(k) {
    var box = el(k, ".cv-phr");
    if (!box.hidden) { box.hidden = true; return; }
    var all = SG.phrases ? SG.phrases() : {}, cats = Object.keys(all);
    box.innerHTML = cats.map(function (c) { return '<div class="cv-phc"><p class="note"><b>' + esc(c) + "</b></p>" + all[c].slice(0, 8).map(function (t) { return '<button class="chip-btn" type="button" data-phr="' + esc(t.text) + '">' + esc(t.label) + "</button>"; }).join("") + "</div>"; }).join("") || '<p class="note">No phrases available.</p>';
    box.hidden = false;
  }
  function importFrom(k, sel, src, where, label) {
    var t = ($(sel) || {}).value || "", note = el(k, ".cv-input-note");
    if (!t.trim()) { note.innerHTML = ""; note.appendChild(document.createTextNode("There is no " + label + " yet. ")); var a = document.createElement("a"); a.href = where; a.textContent = "Open " + (src === "ocr" ? "Read from a photo" : "the Sign Language Camera"); note.appendChild(a); note.appendChild(document.createTextNode(", then come back.")); return; }
    var d = el(k, ".cv-draft"); d.value = t.trim(); people[k].source = src;
    note.textContent = "Copied the " + label + " into the message box. Check it before sending: recognition can be wrong.";
    d.focus();
  }

  /* ---------------------------------------------------------------- events */
  root.addEventListener("click", function (e) {
    var sec = e.target.closest("[data-person]"); if (!sec) { if (e.target.closest("#cvLogClear")) { M.clearLog(); drawLog(); } return; }
    var k = sec.dataset.person;
    var way = e.target.closest("[data-way]");
    if (way) {
      var w = way.dataset.way;
      if (w === "typed") { el(k, ".cv-draft").focus(); people[k].source = el(k, ".cv-draft").value ? people[k].source : "typed"; }
      if (w === "voice") dictate(k);
      if (w === "phrase") phrases(k);
      if (w === "ocr") importFrom(k, "#scanText", "ocr", "#/dashboard/scan", "text read from a photo");
      if (w === "sign") importFrom(k, "#signText", "sign", "#/dashboard/sign", "recognised signing");
      return;
    }
    var ph = e.target.closest("[data-phr]");
    if (ph) { var d = el(k, ".cv-draft"); d.value = (d.value ? d.value.replace(/\s+$/, "") + " " : "") + ph.dataset.phr; if (people[k].source === "typed" && d.value === ph.dataset.phr) people[k].source = "phrase"; else if (people[k].source === "typed") people[k].source = "phrase"; return; }
    if (e.target.closest(".cv-sendbtn")) { stopDictation(); send(k); return; }
    if (e.target.closest(".cv-clear")) { el(k, ".cv-draft").value = ""; people[k].source = "typed"; el(k, ".cv-report").textContent = ""; return; }
    var t = e.target.closest("[data-t]");
    if (t) {
      var a = t.dataset.t, o = other(k);
      if (a === "claim" && !turn) { turn = k; system(o, nameOf(k) + " claimed the turn."); }
      if (a === "pass" && turn === k) { turn = o; system(o, nameOf(k) + " passed the turn to you."); }
      if (a === "done" && turn === k) { turn = null; system(o, nameOf(k) + " has finished. Anyone can take the turn."); }
      if (a === "time") system(o, nameOf(k) + " needs more time. Take yours too.");
      if (a === "clarify") system(o, nameOf(k) + " needs clarification. Try saying it another way.");
      if (a === "time" || a === "clarify") { var vis = (prefsOf(o).outm || []).indexOf("haptic") >= 0; if (vis && window.SangamOut) window.SangamOut.vibrate(a === "clarify" ? "INFORMATION" : "IMPORTANT"); }
      drawTurn(); return;
    }
  });
  root.addEventListener("change", function (e) {
    var sec = e.target.closest("[data-person]"); if (!sec) return;
    var k = sec.dataset.person;
    if (e.target.classList.contains("cv-src")) { people[k].src = e.target.value; drawPerson(k); drawPerson(other(k)); drawTurn(); return; }
    if (e.target.classList.contains("cv-auto")) { people[k].speakAuto = e.target.checked; return; }
    if (e.target.closest(".cv-outs")) {
      var outm = [].slice.call(el(k, ".cv-outs").querySelectorAll("input:checked")).map(function (x) { return x.value; });
      setPrefs(k, { outm: outm });
      el(k, ".cv-report").textContent = "From now on " + nameOf(k) + " receives as: " + (outm.length ? outm.map(function (id) { return (M.outputs[id] || { label: id }).label.toLowerCase(); }).join(", ") : "text on screen only") + ".";
    }
  });
  root.addEventListener("input", function (e) {
    if (e.target.classList.contains("cv-nm")) { var k = e.target.closest("[data-person]").dataset.person; people[k].quick.name = e.target.value.trim() || ("Person " + k); el(k, ".cv-name").textContent = nameOf(k); el(other(k), ".cv-sendbtn").textContent = "Send to " + nameOf(k); el(k, ".cv-sendbtn").textContent = "Send to " + nameOf(other(k)); }
  });
  root.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.target.classList.contains("cv-draft")) { e.preventDefault(); send(e.target.closest("[data-person]").dataset.person); } });
  window.addEventListener("sangam:profile-switched", function () { drawPerson("A"); drawPerson("B"); });
  window.addEventListener("hashchange", function () { if ((location.hash || "").indexOf("#/dashboard/converse") !== 0) stopDictation(); else { drawPerson("A"); drawPerson("B"); drawLog(); } });

  drawPerson("A"); drawPerson("B"); drawTurn(); drawLog();
  window.SangamConverse = { prefsOf: prefsOf, send: send, state: function () { return { turn: turn, A: people.A.src, B: people.B.src }; } };
})();
