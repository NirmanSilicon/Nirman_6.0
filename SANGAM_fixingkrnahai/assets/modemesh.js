/*
 * MODEMESH: SANGAM's accessibility-aware routing layer.
 *
 * Every message, whichever way it was made, goes through the same seven steps:
 *
 *   1. INPUT      an input adapter receives it: typed text, speech-to-text, phrase board, text read from a photo (OCR),
 *                 sign recognition, an emergency message, a clarification request, or a translation.
 *   2. NORMALISE  it becomes one envelope: { v, kind, source, text, lang, via, reviewed, ... }. Text is trimmed and runs
 *                 of spaces are collapsed, nothing else is changed, so the meaning is preserved. Recognised input
 *                 (speech, photo, signing) must have been reviewed by the sender, or it is refused.
 *   3. RECIPIENT  the envelope is addressed: to the people in a live chat session, or to a named person on this device.
 *   4. PREFERENCES the RECIPIENT's preferences are read, never the sender's. Across two devices that happens on the
 *                 recipient's own device: preferences never travel over the network, so nobody learns how anyone else
 *                 receives messages (see docs/MODEMESH_ARCHITECTURE.md).
 *   5. RESOLVE    which chosen outputs this device can actually do right now (speech engine present, can vibrate,
 *                 vibration switched on, a Braille display connected...).
 *   6. DELIVER    each output adapter presents the message. If a chosen output is unavailable, a SILENT on-screen
 *                 fallback is added (captions or a visual alert). A fallback never switches on sound or vibration the
 *                 person did not choose. On-screen text is always present, whatever else happens.
 *   7. REPORT     a delivery report: which outputs were used, which were unavailable, which fallbacks stepped in, and
 *                 "limited" when the person could not receive it the way they chose. Across devices only
 *                 { channels, limited } goes back to the server, and only "limited" (no channel names) to the sender.
 *
 * Public interface (window.SangamMesh):
 *   inputs, outputs                      adapter descriptions
 *   normalize(raw)                       -> { ok, envelope } | { ok:false, error }
 *   plan(prefs, envelope)                -> { use, unavailable, off, fallback, limited }   (pure, no side effects)
 *   route(envelope, recipient, ctx)      -> Promise<report>   recipient = { name, prefs } (prefs: delivery preferences)
 *   receive(message, ctx)                chat entry point: routes to THIS device's profile
 *   send(raw)                            normalise, then hand to the live chat; returns the client id or null
 *   registerOutput(adapter)              add or replace an output adapter { id, label, available(prefs), deliver(env, ctx, prefs) }
 *   log()                                the last routing decisions made on this device (memory only)
 */
(function () {
  "use strict";
  var SG = window.Sangam || {};
  var MAX = 1000;

  /* ---------------------------------------------------------------- inputs */
  var INPUTS = {
    typed: { label: "Typed text", recognised: false },
    voice: { label: "Speech to text", recognised: true },
    phrase: { label: "Phrase board", recognised: false },
    ocr: { label: "Text read from a photo", recognised: true },
    sign: { label: "Sign recognition", recognised: true },
    emergency: { label: "Emergency message", recognised: false },
    translated: { label: "Translation", recognised: false }
  };
  var KINDS = ["message", "clarify", "emergency"];

  function normalize(raw) {
    raw = raw || {};
    var text = String(raw.text == null ? "" : raw.text).replace(/\r\n?/g, "\n").replace(/[^\S\n]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (!text) return { ok: false, error: "empty", message: "There is nothing to send." };
    if (text.length > MAX) return { ok: false, error: "too_long", message: "The message is longer than " + MAX + " characters. Shorten it rather than have it cut off." };
    var kind = KINDS.indexOf(raw.kind) >= 0 ? raw.kind : "message";
    var source = kind === "emergency" ? "emergency" : (INPUTS[raw.source] ? raw.source : "typed");
    // Recognised input is only ever sent after the sender has checked it. Every SANGAM screen that produces it sends
    // through an explicit "Send" after an editable review box; a caller that cannot say so is refused.
    if (INPUTS[source].recognised && raw.reviewed !== true) return { ok: false, error: "not_reviewed", message: "Recognised text must be checked by the sender before it is sent." };
    var env = { v: 1, kind: kind, source: source, text: text, reviewed: raw.reviewed === true || !INPUTS[source].recognised, ts: Date.now() };
    if (raw.clarifyType) env.clarifyType = String(raw.clarifyType).slice(0, 24);
    if (source === "sign" && (raw.via === "personal" || raw.via === "model")) env.via = raw.via;
    if (source === "translated") { if (raw.orig) env.orig = String(raw.orig).slice(0, MAX); if (raw.lang) env.lang = String(raw.lang).slice(0, 12); }
    if (raw.fromName) env.fromName = String(raw.fromName).slice(0, 60);
    return { ok: true, envelope: env };
  }

  /* --------------------------------------------------------------- outputs */
  var OUT = {}, ORDER = [];
  function registerOutput(a) {
    if (!a || !a.id || typeof a.deliver !== "function") return false;
    if (!OUT[a.id]) ORDER.push(a.id);
    OUT[a.id] = a; return true;
  }
  function has(list, id) { return (list || []).indexOf(id) >= 0; }
  var canSpeak = function () { return !!(window.speechSynthesis && window.SpeechSynthesisUtterance); };
  var canVibrate = function () { return typeof navigator.vibrate === "function"; };

  // Silent, on-screen fallbacks for an output that is chosen but unavailable. Never sound, never vibration.
  var FALLBACK = { audio: ["captions"], haptic: ["visual"], braille: ["captions"] };

  // The plan is pure: same preferences + same device abilities -> same plan. Tests rely on that.
  function plan(prefs, env) {
    prefs = prefs || {};
    var wanted = (prefs.outm || []).filter(function (id) { return OUT[id]; });
    var res = { use: ["text"], unavailable: [], off: [], fallback: [], limited: false };
    ORDER.forEach(function (id) {
      if (id === "text") return;
      var a = OUT[id];
      if (!has(wanted, id)) { res.off.push(id); return; }
      var why = a.available ? a.available(prefs, env) : true;
      if (why === true) res.use.push(id);
      else if (why === "off") res.off.push(id); // the person switched it off themselves: not a failure
      else { res.unavailable.push(id); res.limited = true; }
    });
    res.unavailable.forEach(function (id) {
      (FALLBACK[id] || []).forEach(function (f) { if (res.use.indexOf(f) < 0 && res.fallback.indexOf(f) < 0) res.fallback.push(f); });
    });
    return res;
  }

  var LOG = [];
  function route(env, recipient, ctx) {
    ctx = ctx || {}; recipient = recipient || {};
    var prefs = recipient.prefs || {}, p = plan(prefs, env);
    var rep = { recipient: recipient.name || "", used: [], unavailable: p.unavailable.slice(), off: p.off.slice(), fallback: p.fallback.slice(), channels: [], limited: p.limited };
    var jobs = p.use.concat(p.fallback).map(function (id) {
      return Promise.resolve().then(function () { return OUT[id].deliver(env, ctx, prefs); }).then(function (r) {
        r = r || {};
        if (r.ok === false) { if (rep.unavailable.indexOf(id) < 0) rep.unavailable.push(id); if (r.limited !== false) rep.limited = true; }
        else rep.used.push(id);
        (r.channels || []).forEach(function (c) { if (rep.channels.indexOf(c) < 0) rep.channels.push(c); });
      }, function () { rep.unavailable.push(id); rep.limited = true; });
    });
    return Promise.all(jobs).then(function () {
      if (rep.channels.indexOf("screen") < 0) rep.channels.unshift("screen");
      LOG.unshift({ at: Date.now(), input: env.source, kind: env.kind, to: rep.recipient || "this device", used: rep.used.slice(), unavailable: rep.unavailable.slice(), fallback: rep.fallback.slice(), limited: rep.limited });
      LOG = LOG.slice(0, 30);
      try { window.dispatchEvent(new CustomEvent("sangam:mesh-route", { detail: rep })); } catch (e) { /* old browser */ }
      return rep;
    });
  }

  /* ------------------------------------------------------- output adapters */
  // Text on screen: always present. In a chat the message bubble already is the text; elsewhere ctx.screen(env) draws it.
  registerOutput({ id: "text", label: "Text on screen", deliver: function (env, ctx) { if (typeof ctx.screen === "function") ctx.screen(env); return { channels: ["screen"] }; } });

  registerOutput({
    id: "captions", label: "Captions",
    deliver: function (env, ctx) {
      var el = ctx.caption; if (!el) return { channels: ["captions"] };
      el.hidden = false; el.textContent = (env.fromName ? env.fromName + ": " : "") + env.text;
      return { channels: ["captions"] };
    }
  });

  registerOutput({
    id: "audio", label: "Spoken (text to speech)",
    available: function () { return canSpeak() ? true : "missing"; },
    deliver: function (env, ctx, prefs) {
      var voice = { rate: prefs.rate, lang: prefs.lang, voice: prefs.voice };
      if (ctx.li) {
        var b = document.createElement("button"); b.type = "button"; b.className = "chip-btn msg-say"; b.textContent = "Read aloud";
        b.addEventListener("click", function () { SG.speak(env.text, voice); });
        var box = ctx.li.querySelector(".msg-b") || ctx.li; box.appendChild(b);
      }
      // Speaking automatically only when the person asked for it. Emergency text is spoken by the emergency workflow.
      var auto = ctx.readAloud != null ? ctx.readAloud : !!prefs.autoRead;
      if (auto && env.kind !== "emergency") { SG.speak(env.text, voice); return { channels: ["speech"] }; }
      return { channels: ["speech-offered"] };
    }
  });

  registerOutput({
    id: "haptic", label: "Vibration",
    available: function (prefs) { if (prefs.hapOn === false) return "off"; return canVibrate() ? true : "missing"; },
    deliver: function (env, ctx, prefs) {
      if (env.kind === "emergency") return { channels: [] }; // the emergency alert plays its own pattern
      var O = window.SangamOut; if (!O) return { ok: false };
      var name = O.classify(env.text, env.kind);
      var off = (prefs.hapOff || []).indexOf(name) >= 0 && name !== "EMERGENCY";
      if (off) return { channels: ["haptic-off"] };
      if (ctx.local) { // another person's settings on this device: play their rhythm directly
        var base = (prefs.hapCustom || {})[name] || (O.activePattern(name) || {}).p || [];
        var k = +prefs.hapScale || 1, pat = base.map(function (ms) { return Math.max(20, Math.round(ms * k)); });
        var ok = false; try { ok = navigator.vibrate(pat) !== false; } catch (e) { ok = false; }
        return ok ? { channels: ["haptic"] } : { ok: false };
      }
      return O.vibrate(name) ? { channels: ["haptic"] } : { ok: false };
    }
  });

  registerOutput({
    id: "braille", label: "Braille",
    deliver: function (env, ctx, prefs) {
      var O = window.SangamOut;
      if (ctx.local || !O || !O.brailleReceive) {
        if (typeof ctx.braille === "function") ctx.braille(SG.brailleDetail(env.text));
        return { channels: ["braille-preview"] };
      }
      return O.brailleReceive(env, ctx.li).then(function (r) {
        if (r && r.sent > 0) return { channels: ["braille-preview", "braille-display"] };
        if (prefs.brDevice) return { channels: ["braille-preview"], ok: false }; // they rely on a display and it did not get this
        return { channels: ["braille-preview"] };
      });
    }
  });

  // A visible banner: a silent alert that a message arrived. Also the fallback when vibration is unavailable.
  var bannerT = 0;
  registerOutput({
    id: "visual", label: "Visual alert",
    deliver: function (env, ctx) {
      if (typeof ctx.visual === "function") { ctx.visual(env); return { channels: ["visual-alert"] }; }
      var el = document.getElementById("meshBanner");
      if (!el) {
        el = document.createElement("div"); el.id = "meshBanner"; el.className = "mesh-banner"; el.setAttribute("role", "status");
        el.innerHTML = '<span class="mesh-banner-t"></span><button type="button" class="btn btn-sm">Dismiss</button>';
        el.querySelector("button").addEventListener("click", function () { el.hidden = true; });
        document.body.appendChild(el);
      }
      el.querySelector(".mesh-banner-t").textContent = (env.kind === "emergency" ? "Emergency from " : "New message from ") + (env.fromName || "the other person") + ": " + env.text;
      el.hidden = false; el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
      clearTimeout(bannerT); bannerT = setTimeout(function () { el.hidden = true; }, 8000);
      return { channels: ["visual-alert"] };
    }
  });

  /* ----------------------------------------------------- chat integration */
  function selfPrefs() {
    if (window.SangamProfiles && window.SangamProfiles.delivery) { var d = window.SangamProfiles.delivery(window.SangamProfiles.activeId()); if (d) return d; }
    return SG.profile || {};
  }
  // A message received in a live chat: present it the way THIS device's person chose.
  function receive(m, ctx) {
    var env = { v: 1, kind: m.kind || "message", source: m.source || "typed", text: m.text, fromName: m.fromName, via: m.via, reviewed: true, ts: m.ts || Date.now() };
    ctx = ctx || {};
    if (ctx.caption && !has(selfPrefs().outm, "captions")) ctx.caption.hidden = true;
    return route(env, { name: "", prefs: selfPrefs() }, ctx).then(function (rep) { return { channels: rep.channels, limited: rep.limited, used: rep.used, unavailable: rep.unavailable, fallback: rep.fallback }; });
  }
  // Send through the live chat. Returns the chat's client id, or null (the caller keeps its draft).
  var lastError = null;
  function send(raw) {
    var n = normalize(raw); lastError = n.ok ? null : n;
    if (!n.ok) return null;
    var C = window.SangamChat; if (!C || !C.send) { lastError = { error: "no_chat", message: "Not connected to a chat." }; return null; }
    var e = n.envelope;
    return C.send(e.text, { kind: e.kind, source: e.source, via: e.via, orig: e.orig, lang: e.lang, clarifyType: e.clarifyType, normalized: true });
  }

  window.SangamMesh = {
    version: 1, inputs: INPUTS, outputs: OUT, outputOrder: function () { return ORDER.slice(); },
    normalize: normalize, plan: plan, route: route, receive: receive, send: send, registerOutput: registerOutput,
    lastError: function () { return lastError; }, selfPrefs: selfPrefs,
    log: function () { return LOG.slice(); }, clearLog: function () { LOG = []; }
  };
})();
