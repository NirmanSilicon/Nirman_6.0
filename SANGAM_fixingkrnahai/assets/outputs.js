/*
 * SANGAM outputs: receive-side rendering that follows THIS device's profile.
 *
 *  - SangamOut.deliver(message, ctx)   legacy entry point; received messages now go through MODEMESH
 *    (assets/modemesh.js), which uses the haptic and Braille pieces exported here as output adapters
 *  - Semantic haptic patterns (YES, NO, HELP, EMERGENCY, INFORMATION, MESSAGE RECEIVED, MESSAGE SENT,
 *    CONNECTION LOST, CALL, ALERT, IMPORTANT NOTIFICATION, YOUR TURN) with the dedicated Haptic feedback
 *    section (#hapticRoot): master on/off, per-pattern on/off, test, your own rhythm per pattern
 *  - Braille preview card (honest about what it is) and a physical-display adapter boundary
 *  - Access-profile gating: an input mode that is switched off says so, and can be switched on
 *
 * The profile is read from window.Sangam.profile (this device only). Nothing here sends
 * profile data anywhere.
 */
(function () {
  "use strict";
  var SG = window.Sangam || {};
  var $ = SG.$, $$ = SG.$$, esc = SG.esc, ic = SG.ic;
  function P() { return SG.profile || { inm: [], outm: [] }; }
  function has(list, id) { return (list || []).indexOf(id) >= 0; }
  var canBuzz = typeof navigator.vibrate === "function";

  /* ---------------------------------------------------------------- haptics */
  var S = 100, L = 400, G = 120; // short pulse, long pulse, gap (ms)
  var PATTERNS = {
    YES: { n: "Yes", d: "Two short pulses.", p: [S, G, S] },
    NO: { n: "No", d: "One long pulse.", p: [L] },
    HELP: { n: "Help", d: "Three short pulses, then one long pulse.", p: [S, G, S, G, S, G * 2, L] },
    EMERGENCY: { n: "Emergency", d: "Four long pulses with short gaps. Repeats the strongest rhythm this device can make.", p: [L, G, L, G, L, G, L] },
    INFORMATION: { n: "Information", d: "One short pulse, then one long pulse.", p: [S, G, L] },
    RECEIVED: { n: "Message received", d: "One long pulse, then one short pulse.", p: [L, G, S] },
    SENT: { n: "Message sent", d: "One very short tick.", p: [60] },
    LOST: { n: "Connection lost", d: "Two long pulses, then one short pulse.", p: [L, G * 2, L, G * 2, S] },
    CALL: { n: "Call incoming", d: "Two long pulses with a long pause between, repeated once.", p: [L, G * 3, L, G * 5, L, G * 3, L] },
    ALERT: { n: "Alert", d: "Five very short pulses.", p: [S, S, S, S, S, S, S, S, S] },
    IMPORTANT: { n: "Important notification", d: "Three medium pulses with even gaps. Used when a volunteer accepts your request or someone asks for the turn.", p: [250, G * 2, 250, G * 2, 250] },
    TURN: { n: "Your turn", d: "One short pulse, one long pulse, one short pulse. Used when the turn passes to you. Nobody is forced to reply.", p: [S, G, L, G, S] }
  };
  var ORDER = ["YES", "NO", "HELP", "EMERGENCY", "INFORMATION", "RECEIVED", "SENT", "LOST", "CALL", "ALERT", "IMPORTANT", "TURN"];
  // A person can replace any pattern with their own rhythm: alternating vibrate / pause times in milliseconds.
  var CUSTOM_MAX_STEPS = 20, CUSTOM_MAX_MS = 2000;
  function parseCustom(text) {
    var parts = String(text || "").split(/[\s,]+/).filter(Boolean);
    if (!parts.length) return { ok: false, why: "Type at least one number." };
    if (parts.length > CUSTOM_MAX_STEPS) return { ok: false, why: "Use at most " + CUSTOM_MAX_STEPS + " numbers." };
    var p = [];
    for (var i = 0; i < parts.length; i++) {
      var n = Number(parts[i]);
      if (!/^\d+$/.test(parts[i]) || n < 20 || n > CUSTOM_MAX_MS) return { ok: false, why: "Each number must be a whole number of milliseconds from 20 to " + CUSTOM_MAX_MS + " (“" + parts[i] + "” is not)." };
      p.push(n);
    }
    if (p.length % 2 === 0) return { ok: false, why: "Use an odd count of numbers: vibrate, pause, vibrate … ending with a vibration." };
    return { ok: true, p: p };
  }
  function describe(p) {
    var on = p.filter(function (x, i) { return i % 2 === 0; });
    return on.length + " pulse" + (on.length === 1 ? "" : "s") + ": " + on.map(function (ms) { return ms >= 300 ? "long" : ms >= 180 ? "medium" : "short"; }).join(", ") + " (" + p.reduce(function (a, b) { return a + b; }, 0) + " ms in total).";
  }

  // Day 2 (Person 3) recorded its own rhythms for these four meanings, verbatim from that build's assets/app.js.
  // They are a genuinely different rhythm, not just a different scale, from SANGAM's own patterns above, so BOTH
  // are kept: a person picks which rhythm set plays for Yes / No / Help / Emergency. Information, Message received,
  // Message sent, Connection lost, Call incoming and Alert only ever existed in SANGAM's set and are unaffected.
  var DAY2_PATTERNS = {
    YES: { n: "Yes", d: "Two short pulses (Day 2 rhythm).", p: [90, 70, 90] },
    NO: { n: "No", d: "Two longer pulses (Day 2 rhythm).", p: [260, 100, 260] },
    HELP: { n: "Help", d: "Two short pulses followed by one longer pulse (Day 2 rhythm).", p: [100, 80, 100, 80, 320] },
    EMERGENCY: { n: "Emergency", d: "Three quick pulses, a longer pause, then two extended pulses (Day 2 rhythm). Repeats the strongest rhythm this device can make.", p: [180, 90, 180, 90, 180, 350, 500, 120, 500] }
  };
  var PRESETS = { sangam: PATTERNS, day2: DAY2_PATTERNS };
  function presetName() { return PRESETS[P().hapPreset] ? P().hapPreset : "sangam"; }
  // The active rhythm for a meaning: Day 2's four, if that preset is chosen and defines this meaning, else SANGAM's.
  function defOf(name) {
    var own = (P().hapCustom || {})[name];
    if (Array.isArray(own) && PATTERNS[name] && parseCustom(own.join(",")).ok) return { n: PATTERNS[name].n, d: "Your own rhythm. " + describe(own), p: own.slice(), custom: true };
    var preset = PRESETS[presetName()]; return (preset && preset[name]) || PATTERNS[name];
  }

  // Pulse length can be scaled (timing only: browsers cannot set vibration strength).
  function scaled(name) {
    var def = defOf(name); if (!def) return null;
    var k = +P().hapScale || 1;
    return def.p.map(function (ms) { return Math.max(20, Math.round(ms * k)); });
  }
  // A person can switch individual meanings off. Emergency cannot be switched off here.
  function patternOn(name) { return name === "EMERGENCY" || (P().hapOff || []).indexOf(name) < 0; }
  function hapticsOn() { return P().hapOn !== false; }
  function vibrate(name, force) {
    if (!PATTERNS[name] || !canBuzz) return false;
    if (!force && (!hapticsOn() || !patternOn(name))) return false;
    try { return navigator.vibrate(scaled(name)) !== false; } catch (e) { return false; }
  }
  function stopVibration() { if (canBuzz) { try { navigator.vibrate(0); } catch (e) {} } }

  // Only exact, short, unambiguous texts get a meaning. Everything else is a plain "received".
  function classify(text, kind) {
    if (kind === "emergency") return "EMERGENCY";
    var t = String(text || "").trim().toLowerCase().replace(/[.!]+$/, "");
    if (/^(yes|yeah|yep|ok|okay)$/.test(t)) return "YES";
    if (/^(no|nope)$/.test(t)) return "NO";
    if (/^(help|i need help|please help|i need help please)$/.test(t)) return "HELP";
    if (kind === "clarify") return "INFORMATION";
    return "RECEIVED";
  }

  /* ----------------------------------------------------------- receive side */
  var brailleLog = [];
  function wrapCells(cells, width) {
    var lines = [], cur = "";
    cells.split("⠀").forEach(function (word, i) {
      var w = (i ? "⠀" : "") + word;
      if (cur.length + w.length > width && cur) { lines.push(cur); cur = word; }
      else cur += w;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  /*
   * deliver() presents a received message the way THIS device's profile asks, and returns a Promise for a
   * report of what actually happened: { channels: [...], limited: bool }.
   *   channels  what this device really did: screen, speech, speech-offered, haptic, braille-preview, braille-display
   *   limited   true when the person chose a way of receiving (spoken, vibration, or a physical Braille display they
   *             told us they use) that this device could not deliver. The sender is told "limited", never which way.
   */
  function deliver(m, ctx) {
    if (window.SangamMesh && window.SangamMesh.receive) return window.SangamMesh.receive(m, ctx);
    ctx = ctx || {};
    var out = P().outm || [], emergency = m.kind === "emergency";
    var rep = { channels: ["screen"], limited: false };
    // Captions: a large, current caption of the newest message.
    if (ctx.caption && has(out, "captions")) {
      ctx.caption.hidden = false;
      ctx.caption.textContent = (m.fromName ? m.fromName + ": " : "") + m.text;
    } else if (ctx.caption) { ctx.caption.hidden = true; }
    // Spoken: a button on the message; automatic speech only when the person enabled it.
    // Emergency messages are spoken by the emergency workflow, never twice.
    if (has(out, "audio")) {
      var canSpeak = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
      if (!canSpeak) rep.limited = true;
      else {
        if (ctx.li) {
          var b = document.createElement("button"); b.type = "button"; b.className = "chip-btn msg-say"; b.textContent = "Read aloud";
          b.addEventListener("click", function () { SG.speak(m.text); });
          var box = ctx.li.querySelector(".msg-b"); if (box) box.appendChild(b);
        }
        if (ctx.readAloud && !emergency) { SG.speak(m.text); rep.channels.push("speech"); } else rep.channels.push("speech-offered");
      }
    }
    // Braille preview (always on screen) and, when a physical display is connected, the display.
    var brailleWork = Promise.resolve({ sent: 0 });
    if (has(out, "braille")) {
      var d = SG.brailleDetail(m.text);
      brailleLog.unshift({ cells: d.cells, from: m.fromName || "", unsupported: d.unsupported });
      brailleLog = brailleLog.slice(0, 5);
      if (ctx.li) {
        var sp = document.createElement("span"); sp.className = "msg-braille"; sp.setAttribute("aria-hidden", "true"); sp.textContent = d.cells;
        var bx = ctx.li.querySelector(".msg-b"); if (bx) bx.appendChild(sp);
      }
      renderBrailleRecv();
      rep.channels.push("braille-preview");
      brailleWork = sendToDisplays((m.fromName ? m.fromName + ": " : "") + m.text);
    }
    // Haptic.
    if (has(out, "haptic") && !emergency) {
      var name = classify(m.text, m.kind);
      if (patternOn(name)) { if (vibrate(name)) rep.channels.push("haptic"); else rep.limited = true; }
      else rep.channels.push("haptic-off"); // the person switched this meaning off: not a failure
    }
    return brailleWork.then(function (r) {
      if (r.sent > 0) rep.channels.push("braille-display");
      else if (has(out, "braille") && P().brDevice) rep.limited = true; // they told us they use a display and it did not receive this
      return rep;
    });
  }

  // Braille output for one received message: on-screen cells on the message, the recent list, and any connected
  // display. Resolves { sent } like sendToDisplays.
  function brailleReceive(m, li) {
    var d = SG.brailleDetail(m.text);
    brailleLog.unshift({ cells: d.cells, from: m.fromName || "", unsupported: d.unsupported });
    brailleLog = brailleLog.slice(0, 5);
    if (li) {
      var sp = document.createElement("span"); sp.className = "msg-braille"; sp.setAttribute("aria-hidden", "true"); sp.textContent = d.cells;
      var bx = li.querySelector(".msg-b") || li; bx.appendChild(sp);
    }
    renderBrailleRecv();
    return sendToDisplays((m.fromName ? m.fromName + ": " : "") + m.text);
  }
  // Event notifications by vibration, only for people who receive by haptic and have haptics switched on.
  function notify(name) { if (has(P().outm, "haptic")) return vibrate(name); return false; }

  // Sound alerts also go to a connected Braille display when the person receives as Braille.
  window.addEventListener("sangam:sound-alert", function (e) {
    var d = e.detail || {};
    if (has(P().outm, "braille")) sendToDisplays((d.test ? "Test alert: " : "Alert: ") + (d.label || "sound") + (d.test ? "" : " detected"));
  });
  window.addEventListener("sangam:chat-state", function (e) {
    if (e.detail && e.detail.state === "sent" && has(P().outm, "haptic")) vibrate("SENT");
  });
  window.addEventListener("sangam:chat-status", function (e) {
    var d = e.detail || {};
    if (d.connected === false && !d.ended && has(P().outm, "haptic")) vibrate("LOST");
  });

  window.SangamOut = { deliver: deliver, brailleReceive: brailleReceive, notify: notify, hapticsOn: hapticsOn, parseCustom: parseCustom, order: ORDER, patterns: PATTERNS, day2Patterns: DAY2_PATTERNS, activePattern: defOf, presetName: presetName, pattern: scaled, patternOn: patternOn, vibrate: vibrate, stop: stopVibration, classify: classify, canVibrate: canBuzz, wrapCells: wrapCells };

  /* -------------------------------------------------------- Braille adapters */
  // Boundary for a real refreshable display. An adapter is
  //   { id, name, isAvailable() -> bool, connect() -> Promise, sendCells(string) -> Promise, disconnect() }
  // None is bundled: SANGAM does not ship, simulate or pretend to drive Braille hardware.
  var adapters = {}, brState = {};
  function wrapForDisplay(text, a) {
    var d = SG.brailleDetail(text);
    return { lines: wrapCells(d.cells, Math.max(4, +a.cells || 32)), unsupported: d.unsupported };
  }
  // Send text to every CONNECTED display. Resolves { sent, errors }. A display counts as "sent" only when
  // its own sendCells() promise resolved; most displays give no read-back, so this means "handed to the device".
  function sendToDisplays(text) {
    var jobs = [];
    Object.keys(adapters).forEach(function (id) {
      var a = adapters[id], st = brState[id];
      if (!st.connected || P().brSend === false) return;
      var w = wrapForDisplay(text, a);
      if (!w.lines.length) { st.last = "Nothing to show: every character was unsupported."; return; }
      jobs.push(Promise.resolve().then(function () { return a.sendCells(w.lines.join("\n")); }).then(function () {
        st.last = "Sent " + w.lines.length + " line" + (w.lines.length === 1 ? "" : "s") + " at " + new Date().toLocaleTimeString() + (w.unsupported.length ? ". Not shown (no sure Braille form): " + w.unsupported.join(" ") : "") + "."; st.error = ""; return 1;
      }, function (e) {
        st.error = "The display did not accept the text: " + (e && e.message ? e.message : e) + ". It is still shown on screen."; return 0;
      }));
    });
    return Promise.all(jobs).then(function (r) { renderBrDevices(); return { sent: r.reduce(function (a, b) { return a + b; }, 0) }; });
  }
  window.SangamBraille = {
    register: function (a) {
      if (!(a && a.id && typeof a.sendCells === "function")) return false;
      adapters[a.id] = a; brState[a.id] = brState[a.id] || { connected: false, last: "", error: "" };
      renderBrDevices(); return true;
    },
    adapters: function () { return Object.keys(adapters).map(function (k) { return adapters[k]; }); },
    state: function (id) { return brState[id] ? Object.assign({}, brState[id]) : null; },
    // Adapters call this when the device goes away (unplugged, out of range).
    setConnected: function (id, on, why) { if (brState[id]) { brState[id].connected = !!on; if (!on) brState[id].error = why || "The display disconnected."; renderBrDevices(); } },
    send: sendToDisplays,
    detail: function (t) { return SG.brailleDetail(t); }
  };
  function connectDisplay(id) {
    var a = adapters[id], st = brState[id]; if (!a) return;
    st.error = ""; st.last = "Connecting…"; renderBrDevices();
    Promise.resolve().then(function () { return a.connect(); }).then(function () { st.connected = true; st.last = "Connected. Received messages will be sent to it."; renderBrDevices(); }, function (e) { st.connected = false; st.last = ""; st.error = "Could not connect: " + (e && e.message ? e.message : e); renderBrDevices(); });
  }
  function disconnectDisplay(id) {
    var a = adapters[id], st = brState[id]; if (!a) return;
    Promise.resolve().then(function () { return a.disconnect ? a.disconnect() : null; }).then(function () {}, function () {}).then(function () { st.connected = false; st.last = "Disconnected."; renderBrDevices(); });
  }
  function testDisplay(id) {
    var a = adapters[id], st = brState[id]; if (!a || !st.connected) return;
    var w = wrapForDisplay("Sangam test", a);
    Promise.resolve().then(function () { return a.sendCells(w.lines.join("\n")); }).then(function () { st.error = ""; st.last = "Test text sent at " + new Date().toLocaleTimeString() + ". Check the display yourself: SANGAM cannot read it back."; renderBrDevices(); }, function (e) { st.error = "Test failed: " + (e && e.message ? e.message : e); renderBrDevices(); });
  }
  function renderBrDevices() {
    var box = $("#brDevices"); if (!box) return;
    var ids = Object.keys(adapters), note = $("#brDev");
    if (!ids.length) { box.innerHTML = ""; return; }
    if (note) note.hidden = true;
    box.innerHTML = '<h4 class="pbox-h">Braille displays</h4><ul class="br-devs">' + ids.map(function (id) {
      var a = adapters[id], st = brState[id], avail = typeof a.isAvailable === "function" ? !!a.isAvailable() : true;
      return '<li class="br-dev" data-id="' + esc(id) + '"><div><b>' + esc(a.name || id) + '</b> <span class="stat ' + (st.connected ? "implemented-and-browser-tested" : "not-implemented") + '">' + (!avail ? "Not supported in this browser" : st.connected ? "Connected" : "Not connected") + "</span>" +
        '<span class="note" role="status">' + esc(st.error || st.last || "") + "</span></div>" +
        '<div class="row">' +
        (st.connected ? '<button class="btn btn-sm" type="button" data-brdev="test">Send test text</button><button class="btn btn-sm" type="button" data-brdev="disconnect">Disconnect</button>' : '<button class="btn btn-sm" type="button" data-brdev="connect"' + (avail ? "" : " disabled") + ">Connect</button>") +
        "</div></li>";
    }).join("") + "</ul>";
  }

  /* ------------------------------------------------- Haptic feedback section */
  // Rendered into its own dashboard section (#hapticRoot). Re-rendering only ever replaces this section, never the
  // Access profile cards around it.
  function bars(p) { return p.map(function (ms, i) { return i % 2 === 0 ? '<i class="' + (ms > 150 ? "l" : "s") + '"></i>' : '<i class="' + (ms > 200 ? "w" : "g") + '"></i>'; }).join(""); }
  var rhythmTimers = [];
  function stopRhythmPreview() {
    rhythmTimers.forEach(function (id) { clearTimeout(id); }); rhythmTimers = [];
    $$(".rhy i.is-pulsing").forEach(function (bar) { bar.classList.remove("is-pulsing"); });
  }
  function previewRhythm(pattern, node, done) {
    stopRhythmPreview(); if (!node) return;
    var bars = node.querySelectorAll("i"), elapsed = 0;
    pattern.forEach(function (ms, i) {
      (function (index, delay) {
        rhythmTimers.push(setTimeout(function () {
          if (index % 2 === 0 && bars[index]) bars[index].classList.add("is-pulsing");
          if (index % 2 === 1 && bars[index - 1]) bars[index - 1].classList.remove("is-pulsing");
          if (index % 2 === 0) rhythmTimers.push(setTimeout(function () { if (bars[index]) bars[index].classList.remove("is-pulsing"); }, ms));
          if (index === pattern.length - 1 && done) rhythmTimers.push(setTimeout(done, ms));
        }, delay));
      })(i, elapsed);
      elapsed += ms;
    });
  }
  var USES = [
    ["RECEIVED", "A message arrives (Yes, No and Help messages use their own pattern)"],
    ["SENT", "Your message reached the server"],
    ["LOST", "The chat connection drops"],
    ["EMERGENCY", "An emergency alert arrives"],
    ["TURN", "The turn in a conversation passes to you"],
    ["IMPORTANT", "Someone asks for the turn, or a volunteer accepts your request"],
    ["INFORMATION", "Someone asks you to clarify"],
    ["CALL", "A live voice call is offered"]
  ];
  function buildHaptics() {
    var host = $("#hapticRoot"); if (!host) return;
    var editing = host.dataset.editing || "";
    var rows = ORDER.map(function (k) {
      var d = defOf(k), isDay2Only = k in DAY2_PATTERNS, locked = k === "EMERGENCY", own = !!d.custom;
      return '<li class="hp-row" data-hprow="' + k + '"><div><b>' + esc(d.n) + "</b>" + (own ? ' <span class="hp-own">your rhythm</span>' : "") + "<span class=\"note\">" + esc(d.d) + (locked ? " Always on while vibration is on." : "") + (isDay2Only && !own && presetName() === "day2" ? " Using the Day 2 (Person 3) rhythm; switch Pattern style to SANGAM to hear the original rhythm instead." : "") + '</span></div><div class="rhy" aria-hidden="true">' + bars(d.p) + '</div>' +
        '<label class="hp-on"><input type="checkbox" data-hpon="' + k + '"' + (patternOn(k) ? " checked" : "") + (locked ? " disabled" : "") + ' aria-label="Use the ' + esc(d.n) + ' pattern"><span>On</span></label>' +
        '<button class="btn btn-sm" type="button" data-hp="' + k + '" aria-label="' + (canBuzz ? "Test " : "Preview ") + esc(d.n) + ' pattern">' + (canBuzz ? "Test" : "Preview") + '</button>' +
        '<button class="btn btn-sm" type="button" data-hpedit="' + k + '" aria-expanded="' + (editing === k) + '" aria-controls="hpEd-' + k + '" aria-label="Customise the ' + esc(d.n) + ' pattern">Customise</button>' +
        '<div class="hp-edit" id="hpEd-' + k + '"' + (editing === k ? "" : " hidden") + '><label for="hpIn-' + k + '">Your rhythm for ' + esc(d.n) + ': vibrate, pause, vibrate … in milliseconds</label>' +
        '<input id="hpIn-' + k + '" type="text" inputmode="numeric" autocomplete="off" value="' + esc(defOf(k).p.join(", ")) + '" aria-describedby="hpErr-' + k + ' hpHelp">' +
        '<div class="row"><button class="btn btn-fill btn-sm" type="button" data-hpsave="' + k + '">Save rhythm</button><button class="btn btn-sm" type="button" data-hptry="' + k + '">' + (canBuzz ? "Try vibration" : "Preview rhythm") + '</button>' + (own ? '<button class="btn btn-sm" type="button" data-hpreset="' + k + '">Back to the standard rhythm</button>' : "") + '</div>' +
        '<p class="note hp-err" id="hpErr-' + k + '" role="alert"></p></div></li>';
    }).join("");
    var recv = has(P().outm, "haptic");
    host.innerHTML =
      '<div class="pbox wide" id="hapticCard"><h3 class="pbox-h">Haptic feedback</h3>' +
      '<p class="note" id="hapSupport" role="status">' + (canBuzz ? "This browser supports device vibration. Patterns change timing only; browsers cannot set vibration strength, and SANGAM cannot confirm what you felt." : "This browser does not expose a vibration motor. Preview buttons animate the rhythm on screen so you can still inspect and customise it; actual vibration needs a supported mobile browser and device. Important alerts are also shown on screen or spoken, never vibration alone.") + "</p>" +
      '<label class="sw"><input type="checkbox" id="hapOn"' + (hapticsOn() ? " checked" : "") + '><span class="tr" aria-hidden="true"></span>Use vibration on this device</label>' +
      '<p class="note">Turning this off stops every SANGAM vibration, including emergency alerts (they still appear on screen, and are spoken if you receive by speech).</p>' +
      '<label class="sw mt"><input type="checkbox" id="hapRecv"' + (recv ? " checked" : "") + '><span class="tr" aria-hidden="true"></span>Receive messages and notifications by vibration</label>' +
      '<p class="note">The same as choosing Haptic under “I receive as” in your Access profile. Without it, messages never vibrate; only the Test buttons do.</p>' +
      '<div class="row mt"><button class="btn btn-fill btn-sm" id="hapTestAll" type="button">' + (canBuzz ? "Test vibration" : "Preview test rhythm") + '</button><button class="btn btn-sm" id="hapStop" type="button">Stop</button></div>' +
      '<p class="note" id="hapTestNote" role="status"></p>' +
      '<div class="row hp-scale"><label for="hapPreset">Pattern style for Yes / No / Help / Emergency</label><select id="hapPreset"><option value="sangam">SANGAM (default)</option><option value="day2">Day 2 (Person 3)</option></select></div>' +
      '<p class="note">Two people on this build recorded rhythms for Yes, No, Help and Emergency independently; they feel different, not just longer or shorter, so SANGAM keeps both rather than picking one. This only changes those four. A rhythm you set yourself always wins.</p>' +
      '<div class="row hp-scale"><label for="hapScale">Pulse length</label><select id="hapScale"><option value="0.7">Shorter</option><option value="1">Normal</option><option value="1.5">Longer</option><option value="2">Much longer</option></select></div>' +
      '<h4 class="pbox-h">Patterns</h4><p class="note" id="hpHelp">To customise a pattern, type alternating vibrate and pause times in milliseconds, separated by commas, starting and ending with a vibration. Each number from 20 to 2000, at most 20 numbers. Example: 100, 120, 100 is two short pulses.</p>' +
      '<ul class="hp-list">' + rows + "</ul>" +
      '<h4 class="pbox-h">Where SANGAM uses vibration</h4><ul class="hp-uses">' + USES.map(function (u) { return "<li><b>" + esc(defOf(u[0]).n) + ":</b> " + esc(u[1]) + "</li>"; }).join("") + '<li><b>Sound alerts:</b> set separately in Sound alerts, under “How to alert me”.</li></ul></div>';
    var hs = $("#hapScale"); hs.value = String(P().hapScale || 1); hs.addEventListener("change", function () { P().hapScale = +hs.value; SG.save(); });
    var hp = $("#hapPreset"); hp.value = presetName(); hp.addEventListener("change", function () { P().hapPreset = hp.value; SG.save(); buildHaptics(); var again = $("#hapPreset"); if (again) again.focus(); });
    $("#hapOn").addEventListener("change", function () { P().hapOn = this.checked; if (!this.checked) stopVibration(); SG.save(); $("#hapTestNote").textContent = this.checked ? "Vibration is on." : "Vibration is off. SANGAM will not vibrate for anything."; });
    $("#hapRecv").addEventListener("change", function () {
      var c = document.querySelector('#outChips input[value="haptic"]');
      if (c && c.checked !== this.checked) c.click(); // goes through the Access profile's own handler
      else { var o = (P().outm || []).filter(function (x) { return x !== "haptic"; }); if (this.checked) o.push("haptic"); P().outm = o; SG.save(); }
    });
    if (!host.dataset.wired) {
      host.dataset.wired = "1";
      host.addEventListener("change", function (e) {
        var c = e.target.closest("input[data-hpon]"); if (!c) return;
        var off = (P().hapOff || []).filter(function (x) { return x !== c.dataset.hpon; }); if (!c.checked) off.push(c.dataset.hpon);
        P().hapOff = off; SG.save();
      });
      host.addEventListener("click", function (e) {
        var t = e.target.closest("button[data-hp]"); if (t) { var n = $("#hapTestNote"), d = defOf(t.dataset.hp); if (canBuzz) { var ok = vibrate(t.dataset.hp, true); if (n) n.textContent = ok ? "Sent “" + d.n + "” to the vibration motor. SANGAM cannot confirm you felt it." : "The browser did not accept vibration; showing a visual preview instead."; if (!ok) previewRhythm(d.p, host.querySelector('[data-hprow="' + t.dataset.hp + '"] .rhy'), function () { if (n) n.textContent = "Visual rhythm preview complete."; }); } else { if (n) n.textContent = "Visual preview of “" + d.n + "”. This device has no browser vibration support."; previewRhythm(d.p, host.querySelector('[data-hprow="' + t.dataset.hp + '"] .rhy'), function () { if (n) n.textContent = "Visual rhythm preview complete."; }); } return; }
        var ed = e.target.closest("button[data-hpedit]");
        if (ed) { var k = ed.dataset.hpedit; host.dataset.editing = host.dataset.editing === k ? "" : k; buildHaptics(); var inp = $("#hpIn-" + k); var back = host.querySelector('button[data-hpedit="' + k + '"]'); if (host.dataset.editing && inp) inp.focus(); else if (back) back.focus(); return; }
        var sv = e.target.closest("button[data-hpsave]"), tr = e.target.closest("button[data-hptry]"), rs = e.target.closest("button[data-hpreset]");
        if (sv || tr) {
          var key = sv ? sv.dataset.hpsave : tr.dataset.hptry, field = $("#hpIn-" + key), r = parseCustom(field.value), err = $("#hpErr-" + key);
          if (!r.ok) { err.textContent = r.why; field.setAttribute("aria-invalid", "true"); field.focus(); return; }
          field.removeAttribute("aria-invalid"); err.textContent = "";
          if (tr) { if (canBuzz) { try { navigator.vibrate(r.p); } catch (x) { /* ignore */ } err.textContent = "Playing vibration once. Not saved yet."; } else { err.textContent = "Visual preview of your rhythm. Not saved yet."; previewRhythm(r.p, host.querySelector('[data-hprow="' + key + '"] .rhy'), function () { err.textContent = "Visual rhythm preview complete. Not saved yet."; }); } return; }
          var own = Object.assign({}, P().hapCustom || {}); own[key] = r.p; P().hapCustom = own; SG.save();
          host.dataset.editing = ""; buildHaptics(); $("#hapTestNote").textContent = "Saved your own rhythm for " + PATTERNS[key].n + ". " + describe(r.p);
          var b2 = host.querySelector('button[data-hpedit="' + key + '"]'); if (b2) b2.focus();
          return;
        }
        if (rs) { var k2 = rs.dataset.hpreset, own2 = Object.assign({}, P().hapCustom || {}); delete own2[k2]; P().hapCustom = own2; SG.save(); host.dataset.editing = ""; buildHaptics(); $("#hapTestNote").textContent = PATTERNS[k2].n + " is back to the standard rhythm."; var b3 = host.querySelector('button[data-hpedit="' + k2 + '"]'); if (b3) b3.focus(); return; }
        if (e.target.closest("#hapTestAll")) { var testPattern = [200, 100, 200], ok2 = false; try { ok2 = canBuzz && navigator.vibrate(testPattern) !== false; } catch (x) { ok2 = false; } var note = $("#hapTestNote"); if (ok2) { note.textContent = "Your browser accepted two vibration pulses. SANGAM cannot confirm you felt them."; } else { note.textContent = "Previewing two pulses on screen; this browser has no vibration support."; previewRhythm(testPattern, host.querySelector(".hp-row .rhy"), function () { note.textContent = "Visual test preview complete."; }); } return; }
        if (e.target.closest("#hapStop")) { stopRhythmPreview(); stopVibration(); $("#hapTestNote").textContent = "Stopped."; }
      });
      host.addEventListener("keydown", function (e) {
        if (e.key !== "Escape") return; var inp = e.target.closest(".hp-edit input"); if (!inp) return;
        var k = inp.id.replace("hpIn-", ""); host.dataset.editing = ""; buildHaptics(); var b = host.querySelector('button[data-hpedit="' + k + '"]'); if (b) b.focus();
      });
    }
  }
  window.addEventListener("sangam:profile-switched", buildHaptics);
  window.addEventListener("sangam:profile", function () { var c = $("#hapRecv"); if (c) c.checked = has(P().outm, "haptic"); });

  /* ------------------------------------------------------------- Braille card (Access profile) */
  function buildCards() {
    var host = $("#profileExtra"); if (!host) return;
    host.insertAdjacentHTML("afterbegin",
      '<div class="pbox wide" id="hapticPointer"><h3 class="pbox-h">Haptic patterns</h3><p class="note">Vibration settings have their own section now: switch vibration on or off, test it, and set your own rhythm for each pattern.</p><a class="btn btn-sm" href="#/dashboard/haptics">Open Haptic feedback</a></div>' +
      '<div class="pbox wide" id="brailleCard"><h3 class="pbox-h">Braille preview</h3>' +
      '<p class="note">An on-screen preview of <b>uncontracted (Grade 1) English Braille</b>, drawn with Unicode dots. It is <b>not</b> Grade 2 contracted Braille, not Braille for Hindi or Odia, and <b>not a physical Braille display</b>. Characters it cannot show are listed, never guessed.</p>' +
      '<label for="brIn">Text to preview</label><textarea id="brIn" rows="2" maxlength="300">Hello, I need help.</textarea>' +
      '<div class="row"><label for="brW">Cells per line</label><select id="brW"><option>14</option><option>20</option><option selected>32</option><option>40</option><option>80</option></select><button class="btn btn-sm" id="brCopy" type="button">Copy Braille</button></div>' +
      '<p class="br-out" id="brOut" aria-hidden="true"></p><p class="note" id="brNote" role="status"></p>' +
      '<div id="brRecv" class="br-recv"></div>' +
      '<label class="sw mt"><input type="checkbox" id="brDevice"><span class="tr" aria-hidden="true"></span>I use a refreshable Braille display</label>' +
      '<p class="note">Tells SANGAM that the on-screen preview is not enough for you. If a display is selected but cannot receive a message, the sender is told it may not have reached you in the way you prefer.</p>' +
      '<div id="brDevices"></div><label class="sw mt"><input type="checkbox" id="brSend"><span class="tr" aria-hidden="true"></span>Send received messages to a connected display</label>' +
      '<p class="note" id="brDev"></p></div>');
    var bd = $("#brDevice"), bsend = $("#brSend");
    function syncBr() { bd.checked = !!P().brDevice; bsend.checked = P().brSend !== false; }
    syncBr(); window.addEventListener("sangam:profile-switched", syncBr);
    bd.addEventListener("change", function () { P().brDevice = bd.checked; SG.save(); });
    bsend.addEventListener("change", function () { P().brSend = bsend.checked; SG.save(); });
    $("#brailleCard").addEventListener("click", function (e) {
      var dv = e.target.closest("button[data-brdev]");
      if (dv) { var id = dv.closest(".br-dev").dataset.id; ({ connect: connectDisplay, disconnect: disconnectDisplay, test: testDisplay })[dv.dataset.brdev](id); return; }
      if (e.target.closest("#brCopy")) copyBraille();
    });
    $("#brIn").addEventListener("input", renderBraille);
    $("#brW").addEventListener("change", renderBraille);
    renderBraille();
    var hasHid = !!navigator.hid, hasSerial = !!navigator.serial, hasBt = !!navigator.bluetooth;
    renderBrDevices();
    $("#brDev").textContent = "Physical Braille display: none connected, and no display driver is bundled. This browser " + ((hasHid || hasSerial || hasBt) ? "can reach USB or Bluetooth devices, but that does not mean any particular display is supported." : "cannot reach USB or Bluetooth devices at all.") + " To add one, register an adapter with SangamBraille.register() and verify it with the checklist in docs/BRAILLE_DEVICE_ADAPTER.md.";
  }
  function renderBraille() {
    var inp = $("#brIn"); if (!inp) return;
    var d = SG.brailleDetail(inp.value), w = parseInt($("#brW").value, 10) || 32;
    $("#brOut").textContent = wrapCells(d.cells, w).join("\n");
    $("#brNote").textContent = d.unsupported.length ? "Not shown (no sure Braille form in this preview): " + d.unsupported.map(function (c) { return "“" + c + "”"; }).join(" ") + "." : (inp.value.trim() ? "Every character was converted." : "");
  }
  function copyBraille() {
    var t = $("#brOut").textContent; if (!t) return SG.toast("Nothing to copy");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { SG.toast("Braille copied"); }, function () { SG.toast("Copy was blocked by the browser"); });
    else SG.toast("This browser cannot copy automatically");
  }
  function renderBrailleRecv() {
    var box = $("#brRecv"); if (!box) return;
    box.innerHTML = brailleLog.length ? '<h4 class="pbox-h">Latest received messages in Braille</h4>' + brailleLog.map(function (b) { return '<p class="br-out" aria-hidden="true">' + esc(b.cells) + "</p>"; }).join("") : "";
  }

  /* ------------------------------------------------------- input-mode gating */
  var GATES = [
    { need: "voice", sel: "#mic", label: "Voice input", box: ".box" },
    { need: "camera", sel: "#file", label: "Photo input", box: ".box" },
    { need: "text", sel: "#messageForm", label: "Text input", box: null }
  ];
  function applyGates() {
    var inm = P().inm || [];
    GATES.forEach(function (g) {
      var el = $(g.sel); if (!el) return;
      var box = g.box ? el.closest(g.box) : el;
      if (!box) return;
      var gate = box.previousElementSibling && box.previousElementSibling.classList.contains("gate") && box.previousElementSibling.dataset.need === g.need ? box.previousElementSibling : null;
      var off = !has(inm, g.need);
      box.hidden = off;
      if (off && !gate) {
        gate = document.createElement("div"); gate.className = "gate"; gate.dataset.need = g.need;
        gate.innerHTML = "<p><b>" + esc(g.label) + " is off in your Access profile.</b></p>";
        var btn = document.createElement("button"); btn.type = "button"; btn.className = "btn btn-sm"; btn.textContent = "Turn on " + g.label.toLowerCase();
        btn.addEventListener("click", function () { var c = $('#inChips input[value="' + g.need + '"]'); if (c && !c.checked) c.click(); applyGates(); var f = box.querySelector("button, textarea, input"); if (f) f.focus(); });
        gate.appendChild(btn);
        box.parentNode.insertBefore(gate, box);
      }
      if (!off && gate) gate.remove();
    });
  }

  // Switch input and switch scanning are one thing: choosing one sets the other.
  document.addEventListener("change", function (e) {
    var chip = e.target.closest && e.target.closest('#inChips input[value="symbols"]');
    if (chip) { P().scanOn = chip.checked; SG.save(); var c = $("#scanOn"); if (c) c.checked = chip.checked; }
    if (e.target && e.target.id === "scanOn") {
      var sym = $('#inChips input[value="symbols"]');
      if (sym && sym.checked !== e.target.checked) sym.click(); // goes through the normal chip handler
    }
    applyGates();
  });
  window.addEventListener("sangam:profile", applyGates);

  buildCards();
  buildHaptics();
  // The "Switch" input mode is the single source of truth for scanning.
  P().scanOn = has(P().inm, "symbols");
  if ($("#scanOn")) $("#scanOn").checked = P().scanOn;
  applyGates();
})();
