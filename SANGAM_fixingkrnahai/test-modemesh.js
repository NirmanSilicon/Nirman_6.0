/*
 * MODEMESH routing tests (Node, no browser): the real assets/modemesh.js runs in a sandbox with stand-ins for the
 * speech engine, the vibration motor and the page. These prove the ROUTING decisions; they do not prove that a real
 * speaker, motor, display or microphone works (see TEST_REPORT.md).
 *
 *   node test-modemesh.js
 */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
let pass = 0, fail = 0;
function check(name, ok, extra) { console.log((ok ? "PASS" : "FAIL") + " — " + name + (extra ? "  (" + extra + ")" : "")); ok ? pass++ : fail++; }
const SRC = fs.readFileSync(path.join(__dirname, "assets", "modemesh.js"), "utf8");

// A fresh sandbox per "device". opts: { speech: bool, vibrate: bool }
function device(opts) {
  opts = Object.assign({ speech: true, vibrate: true }, opts || {});
  const spoken = [], vib = [], events = [];
  function node() { return { hidden: true, textContent: "", className: "", children: [], classList: { add() {}, remove() {} }, setAttribute() {}, appendChild(c) { this.children.push(c); return c; }, querySelector() { return null; }, addEventListener() {}, get offsetWidth() { return 1; } }; }
  const win = {
    Sangam: { speak: (t, o) => { spoken.push({ t, o }); return true; }, brailleDetail: (t) => ({ cells: "⠿" + t.length, unsupported: [] }), profile: {} },
    SangamOut: { classify: (t, k) => (k === "emergency" ? "EMERGENCY" : /^(yes|ok)$/i.test(t.trim()) ? "YES" : k === "clarify" ? "INFORMATION" : "RECEIVED"), vibrate: (n) => { if (!opts.vibrate) return false; vib.push(n); return true; }, activePattern: () => ({ p: [100] }) },
    dispatchEvent: (e) => events.push(e), CustomEvent: function (n, d) { this.type = n; this.detail = d && d.detail; },
  };
  if (opts.speech) { win.speechSynthesis = {}; win.SpeechSynthesisUtterance = function () {}; }
  const nav = {}; if (opts.vibrate) nav.vibrate = (p) => { vib.push(p); return true; };
  const doc = { createElement: node, getElementById: () => null, body: node() };
  const ctx = vm.createContext({ window: win, CustomEvent: win.CustomEvent, navigator: nav, document: doc, setTimeout, clearTimeout, Promise, Date, JSON, Object, Array, String, Number });
  vm.runInContext(SRC, ctx);
  return { M: win.SangamMesh, spoken, vib, events, node };
}
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.indexOf(x) >= 0);

(async () => {
  const D = device();
  const M = D.M;

  /* ---------------- normalisation (step 2) ---------------- */
  let n = M.normalize({ text: "  I   need\twater  ", source: "typed" });
  check("normalise trims and collapses runs of spaces, nothing else", n.ok && n.envelope.text === "I need water");
  n = M.normalize({ text: "Line one  \n\n\n\n  line two", source: "typed" });
  check("line breaks are kept (meaning preserved), only excess blank lines are trimmed", n.ok && n.envelope.text === "Line one\n\nline two");
  check("an empty message is refused", M.normalize({ text: "   " }).error === "empty");
  check("an over-long message is refused rather than cut off", M.normalize({ text: "x".repeat(1001) }).error === "too_long");
  check("speech-to-text that the sender has not reviewed is refused", M.normalize({ text: "hello", source: "voice" }).error === "not_reviewed");
  check("text read from a photo needs review too", M.normalize({ text: "hello", source: "ocr" }).error === "not_reviewed");
  check("sign recognition needs review too", M.normalize({ text: "hello", source: "sign", via: "model" }).error === "not_reviewed");
  n = M.normalize({ text: "hello", source: "sign", via: "model", reviewed: true });
  check("reviewed sign input keeps how it was recognised", n.ok && n.envelope.source === "sign" && n.envelope.via === "model");
  check("phrase board and typed input need no recognition review", M.normalize({ text: "Yes", source: "phrase" }).ok && M.normalize({ text: "Yes" }).ok);
  check("an unknown input source is treated as typed, not trusted", M.normalize({ text: "hi", source: "telepathy" }).envelope.source === "typed");
  n = M.normalize({ text: "Help", kind: "emergency", source: "phrase" });
  check("an emergency is always labelled as an emergency", n.envelope.kind === "emergency" && n.envelope.source === "emergency");

  /* ---------------- planning (steps 4–5): recipient preferences decide ---------------- */
  const A = { name: "Asha", inm: ["voice"], outm: ["captions"], rate: 1.2, lang: "en-IN", autoRead: false };
  const B = { name: "Bala", inm: ["symbols"], outm: ["audio", "captions"], rate: 0.8, lang: "hi-IN", autoRead: true, voice: "hi-voice" };
  const env = M.normalize({ text: "I am on my way", source: "voice", reviewed: true }).envelope;
  let p = M.plan(B, env);
  check("to Bala (speech + captions): text, captions and speech are used", sameSet(p.use, ["text", "captions", "audio"]) && !p.limited);
  check("…and outputs Bala did not choose stay off", sameSet(p.off, ["haptic", "braille", "visual"]));
  p = M.plan(A, env);
  check("to Asha (text out): only text and captions, never speech, whatever the sender uses", sameSet(p.use, ["text", "captions"]) && p.off.indexOf("audio") >= 0);
  p = M.plan({ outm: [] }, env);
  check("someone with no outputs chosen still gets text on screen", sameSet(p.use, ["text"]));
  p = M.plan({ outm: ["audio", "haptic", "braille", "visual", "captions"] }, env);
  check("multiple selected outputs are all used", sameSet(p.use, ["text", "audio", "haptic", "braille", "visual", "captions"]));

  /* ---------------- unsupported outputs and fallbacks ---------------- */
  const quiet = device({ speech: false, vibrate: false }).M;
  p = quiet.plan({ outm: ["audio", "haptic"] }, env);
  check("no speech engine and no vibration: both reported unavailable and 'limited'", sameSet(p.unavailable, ["audio", "haptic"]) && p.limited);
  check("…silent on-screen fallbacks stand in (captions for speech, visual alert for vibration)", sameSet(p.fallback, ["captions", "visual"]));
  check("…a fallback never switches on sound or vibration", p.fallback.indexOf("audio") < 0 && p.fallback.indexOf("haptic") < 0);
  p = M.plan({ outm: ["haptic"], hapOn: false }, env);
  check("vibration switched off by the person is 'off', not a failure, and gets no fallback", p.off.indexOf("haptic") >= 0 && !p.limited && p.fallback.length === 0);
  p = quiet.plan({ outm: ["captions", "haptic"] }, env);
  check("a fallback the person already uses is not added twice", p.use.indexOf("captions") >= 0 && sameSet(p.fallback, ["visual"]));

  /* ---------------- delivery (steps 6–7) with two simulated participants, both directions ---------------- */
  const cap = D.node(), li = D.node(); li.querySelector = () => null;
  let rep = await M.route(env, { name: "Bala", prefs: B }, { local: true, caption: cap, li: li });
  check("A → B: Bala gets captions", cap.hidden === false && /I am on my way/.test(cap.textContent));
  check("A → B: Bala hears it, in HER voice, rate and language (not Asha's)", D.spoken.length === 1 && D.spoken[0].o.rate === 0.8 && D.spoken[0].o.lang === "hi-IN" && D.spoken[0].o.voice === "hi-voice");
  check("A → B: the report lists what was used and is not limited", sameSet(rep.used, ["text", "captions", "audio"]) && !rep.limited && rep.channels.indexOf("speech") >= 0);
  const reply = M.normalize({ text: "Yes", source: "phrase", fromName: "Bala" }).envelope;
  const capA = D.node();
  rep = await M.route(reply, { name: "Asha", prefs: A }, { local: true, caption: capA });
  check("B → A: Asha gets the phrase-board reply as captions", capA.textContent === "Bala: Yes");
  check("B → A: Asha is NOT spoken to (she did not choose speech)", D.spoken.length === 1);
  check("B → A: report shows captions + text only", sameSet(rep.used, ["text", "captions"]));

  // Change preferences during the session: Asha now also wants vibration and speech.
  const A2 = Object.assign({}, A, { outm: ["captions", "haptic", "audio"], autoRead: true });
  rep = await M.route(reply, { name: "Asha", prefs: A2 }, { local: true, caption: capA });
  check("changing preferences mid-session takes effect on the next message", rep.used.indexOf("haptic") >= 0 && rep.used.indexOf("audio") >= 0 && D.spoken.length === 2 && D.spoken[1].o.rate === 1.2);
  check("the vibration played for a short 'Yes' (a meaningful pattern)", D.vib.length >= 1);

  // Emergency: speech and haptic adapters leave it to the emergency workflow, text is always shown.
  const em = M.normalize({ text: "Please help", kind: "emergency" }).envelope;
  const before = D.spoken.length;
  rep = await M.route(em, { name: "Bala", prefs: B }, { local: true, caption: D.node() });
  check("an emergency is not double-spoken by routing (the alert dialog speaks it)", D.spoken.length === before && rep.used.indexOf("text") >= 0);

  // Braille display the person relies on is missing → limited, reported without naming the person's needs to the sender.
  const real = device();
  real.M.registerOutput({ id: "braille", label: "Braille", deliver: () => ({ channels: ["braille-preview"], ok: false }) });
  rep = await real.M.route(env, { name: "C", prefs: { outm: ["braille"], brDevice: true } }, {});
  check("a Braille display that did not receive the message marks delivery as limited", rep.limited && rep.unavailable.indexOf("braille") >= 0);

  // A failing adapter does not stop the others.
  const flaky = device();
  flaky.M.registerOutput({ id: "visual", label: "Visual alert", deliver: () => { throw new Error("boom"); } });
  rep = await flaky.M.route(env, { name: "D", prefs: { outm: ["visual", "captions"] } }, { caption: flaky.node() });
  check("one output failing does not stop the others, and is reported", rep.used.indexOf("captions") >= 0 && rep.unavailable.indexOf("visual") >= 0 && rep.limited);

  check("every routing decision is logged on this device only", M.log().length >= 4 && M.log()[0].to);
  check("routing announces itself for the interface (sangam:mesh-route)", D.events.some((e) => e.type === "sangam:mesh-route"));

  // receive(): chat entry point uses THIS device's profile, never the sender's.
  D.M.selfPrefs = undefined;
  const self = device();
  self.M; // window.Sangam.profile is this device's profile
  const sCap = self.node(); sCap.hidden = false;
  const r2 = await self.M.receive({ text: "Hello", kind: "message", source: "voice", fromName: "Remote" }, { caption: sCap });
  check("a chat message to a device whose profile has no captions hides the caption line", sCap.hidden === true && r2.channels.indexOf("screen") >= 0);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
