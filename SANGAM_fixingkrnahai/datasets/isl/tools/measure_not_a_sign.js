/*
 * Measure "is this a sign at all?" signals for the ISL SL-GCN model on REAL INCLUDE keypoints versus non-sign movement.
 *
 *   node datasets/isl/tools/measure_not_a_sign.js --mode seasons_c1_live10   measure one tracking setting (slow; run the three in parallel)
 *   node datasets/isl/tools/measure_not_a_sign.js                            summarise into datasets/isl/reports/not_a_sign.json
 *
 * Positives: the app's own segment of each real INCLUDE video (85 videos x 3 tracking settings), kept apart by split. The
 * model was TRAINED on the train-split videos, so their scores are optimistic; thresholds are chosen on the TEST split only.
 * Negatives, all built from the same real hands so they look like real tracking, but are not signs:
 *   reversed   the sign played backwards            scrambled  4-frame blocks shuffled
 *   still      one real frame held for ~1.5 s        drift      one real hand shape moved along a slow random path
 *   wave       one real hand shape waved side to side spliced    first half of one sign + second half of another
 * Signals (per clip, over the allowed vocabulary): msp = top softmax probability, maxlogit, energy = log-sum-exp of logits,
 * cos = cosine between the clip embedding and the predicted class's weight vector.
 * Limits: no real webcam footage of people NOT signing (talking, resting, waving) exists in INCLUDE, so the negatives here
 * are built from signing footage. Six words only (the Seasons category). Treat results as indicative, not as a guarantee.
 */
"use strict";
const fs = require("fs"), path = require("path");
const PROJ = path.resolve(__dirname, "..", "..", "..");
const M = require(path.join(PROJ, "assets", "sign-model.js"));
const E = require(path.join(PROJ, "assets", "sign-engine.js"));
const ALL_MODES = ["seasons_c1_full", "seasons_c1_live10", "seasons_c2_live10"];
// Usage: no argument = summarise saved rows; "--mode <name>" = measure one tracking setting (run the three in parallel).
const ONE = process.argv.includes("--mode") ? process.argv[process.argv.indexOf("--mode") + 1] : null;
const MODES = ONE ? [ONE] : [];
const ROWS = (m) => path.join(PROJ, "datasets", "isl", "reports", "_not_a_sign_rows_" + m + ".json");
const hasHand = (p, o) => { for (let i = o; i < o + 42; i++) if (p[i] !== 0) return true; return false; };
const toFrames = (v) => v.frames.map((f) => ({ points: Float32Array.from(f.p), t: f.t }));
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

function segmentLikeApp(frames) {
  const seg = new E.Segmenter(); let best = null, t = 0;
  const feed = (f, present, tt) => { const ev = seg.push({ points: f && f.points, present, t: tt }, tt); if (ev.event === "end" && (!best || ev.frames.length > best.length)) best = ev.frames; };
  frames.forEach((f) => { t = f.t; feed(f, [hasHand(f.points, 66), hasHand(f.points, 108)], f.t); });
  for (let i = 1; i <= 12; i++) feed(null, [false, false], t + i * 100);
  return best;
}
const reversed = (fr) => { const T = fr[fr.length - 1].t + fr[0].t; return fr.slice().reverse().map((f) => ({ points: f.points, t: T - f.t })); };
function scrambled(fr, block) {
  const blocks = []; for (let i = 0; i < fr.length; i += block) blocks.push(fr.slice(i, i + block));
  for (let i = blocks.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [blocks[i], blocks[j]] = [blocks[j], blocks[i]]; }
  const out = []; let t = fr[0].t; const dt = (fr[fr.length - 1].t - fr[0].t) / Math.max(1, fr.length - 1);
  blocks.forEach((b) => b.forEach((f) => { out.push({ points: f.points, t }); t += dt; })); return out;
}
function still(fr) { const f = fr[Math.floor(fr.length / 2)], dt = (fr[fr.length - 1].t - fr[0].t) / Math.max(1, fr.length - 1) || 100; return Array.from({ length: Math.max(15, fr.length) }, (_, i) => ({ points: f.points, t: i * dt })); }
// Move the hands of one real frame along a path (dx, dy per step, in image fractions); the body stays where it was.
function moveHands(fr, pathFn) {
  const base = fr[Math.floor(fr.length / 2)].points, dt = (fr[fr.length - 1].t - fr[0].t) / Math.max(1, fr.length - 1) || 100, n = Math.max(15, fr.length);
  return Array.from({ length: n }, (_, i) => {
    const [dx, dy] = pathFn(i, n), p = Float32Array.from(base);
    for (let k = 66; k < 150; k += 2) if (p[k] !== 0 || p[k + 1] !== 0) { p[k] += dx; p[k + 1] += dy; }
    return { points: p, t: i * dt };
  });
}
function drift(fr) { let x = 0, y = 0, vx = 0, vy = 0; const steps = []; for (let i = 0; i < 200; i++) { vx = 0.8 * vx + (rnd() - 0.5) * 0.01; vy = 0.8 * vy + (rnd() - 0.5) * 0.01; x += vx; y += vy; steps.push([x, y]); } return moveHands(fr, (i) => steps[i]); }
const wave = (fr) => moveHands(fr, (i, n) => [Math.sin((i / n) * Math.PI * 6) * 0.08, 0]);
function spliced(a, b) { const h1 = a.slice(0, Math.floor(a.length / 2)), h2 = b.slice(Math.floor(b.length / 2)); const dt = 100; return h1.concat(h2).map((f, i) => ({ points: f.points, t: i * dt })); }

function signals(a, fr, allowed) {
  const probs = a._probs(fr, allowed); if (!probs) return null;
  const L = a.net ? a.lastLogits : null, feat = a.net.lastFeature, idx = allowed || [...Array(L.length).keys()];
  let top = idx[0]; idx.forEach((k) => { if (probs[k] > probs[top]) top = k; });
  let m = -Infinity; idx.forEach((k) => { if (L[k] > m) m = L[k]; }); let s = 0; idx.forEach((k) => { s += Math.exp(L[k] - m); });
  const D = feat.length, W = a.net.clsW; let dot = 0, nf = 0, nw = 0; for (let c = 0; c < D; c++) { dot += feat[c] * W[top * D + c]; nf += feat[c] * feat[c]; nw += W[top * D + c] * W[top * D + c]; }
  return { msp: probs[top], maxlogit: L[top], energy: m + Math.log(s), cos: dot / Math.sqrt(nf * nw + 1e-12), handFrames: M.handFrames(fr) };
}
function auroc(pos, neg) { let w = 0; pos.forEach((p) => neg.forEach((n) => { w += p > n ? 1 : p === n ? 0.5 : 0; })); return pos.length && neg.length ? w / (pos.length * neg.length) : null; }
const q = (arr, f) => { const s = arr.slice().sort((x, y) => x - y); return s[Math.max(0, Math.min(s.length - 1, Math.floor(f * (s.length - 1))))]; };

(async () => {
  const dir = path.join(PROJ, "vendor", "sign-models", "isl", "include-slgcn") + path.sep;
  const a = new M.PretrainedAdapter(dir, (u) => Promise.resolve(fs.readFileSync(u.startsWith(dir) ? u : path.join(PROJ, u))), {});
  await a.load(); a.opts.cameraAspect = 16 / 9;
  const allowed = a.allowedIndices();
  const rows = [];
  for (const mode of MODES) {
    const KP = path.join(PROJ, "datasets", "isl", "keypoints", mode);
    const segs = fs.readdirSync(KP).filter((f) => f.endsWith(".json")).sort().map((f) => { const v = JSON.parse(fs.readFileSync(path.join(KP, f), "utf8")); return { v, seg: segmentLikeApp(toFrames(v)) }; }).filter((x) => x.seg && x.seg.length >= M.MIN_CLASSIFY_FRAMES);
    segs.forEach((x, i) => {
      const other = segs[(i + 7) % segs.length];
      const kinds = { sign: x.seg, reversed: reversed(x.seg), scrambled: scrambled(x.seg, 4), still: still(x.seg), drift: drift(x.seg), wave: wave(x.seg), spliced: other.v.label !== x.v.label ? spliced(x.seg, other.seg) : null };
      for (const [kind, fr] of Object.entries(kinds)) { if (!fr) continue; const s = signals(a, fr, allowed); if (s) rows.push(Object.assign({ mode, split: x.v.split, label: x.v.label, kind }, s)); }
    });
    process.stdout.write(mode + " done\n");
  }
  if (ONE) { fs.writeFileSync(ROWS(ONE), JSON.stringify(rows)); return console.log("saved " + rows.length + " rows for " + ONE); }
  ALL_MODES.forEach((m) => { if (fs.existsSync(ROWS(m))) JSON.parse(fs.readFileSync(ROWS(m), "utf8")).forEach((r) => rows.push(r)); });
  const KEYS = ["msp", "maxlogit", "energy", "cos"], NEG = ["reversed", "scrambled", "still", "drift", "wave", "spliced"];
  const posTest = rows.filter((r) => r.kind === "sign" && r.split === "test"), posTrain = rows.filter((r) => r.kind === "sign" && r.split === "train");
  const out = { positives: { test: posTest.length, train: posTrain.length }, signals: {} };
  console.log("\nAUROC (1.0 = signal perfectly separates real test-split signs from this kind of non-sign; 0.5 = no better than chance)");
  console.log("signal    " + NEG.map((n) => n.padStart(9)).join(""));
  for (const k of KEYS) {
    const P = posTest.map((r) => r[k]), line = NEG.map((n) => auroc(P, rows.filter((r) => r.kind === n).map((r) => r[k])));
    out.signals[k] = { auroc: Object.fromEntries(NEG.map((n, i) => [n, line[i] && +line[i].toFixed(3)])) };
    console.log(k.padEnd(10) + line.map((x) => (x == null ? "-" : x.toFixed(3)).padStart(9)).join(""));
  }
  // Thresholds: keep 95% and 90% of real TEST-split signs; report what that rejects.
  for (const k of KEYS) {
    const P = posTest.map((r) => r[k]);
    out.signals[k].at = {};
    for (const keep of [0.95, 0.9]) {
      const th = q(P, 1 - keep), rej = {};
      NEG.forEach((n) => { const N = rows.filter((r) => r.kind === n); rej[n] = N.length ? +(N.filter((r) => r[k] < th).length / N.length).toFixed(3) : null; });
      const trainKept = posTrain.filter((r) => r[k] >= th).length / posTrain.length;
      out.signals[k].at[keep] = { threshold: +th.toFixed(4), realTestKept: keep, realTrainKept: +trainKept.toFixed(3), nonSignRejected: rej };
    }
  }
  console.log("\nRejection of non-sign movement when the threshold keeps 95% of real test-split signs:");
  KEYS.forEach((k) => { const r = out.signals[k].at[0.95]; console.log(k.padEnd(10) + " threshold " + r.threshold + "  real train kept " + r.realTrainKept + "  rejected: " + NEG.map((n) => n + " " + r.nonSignRejected[n]).join(", ")); });
  fs.writeFileSync(path.join(PROJ, "datasets", "isl", "reports", "not_a_sign.json"), JSON.stringify(out, null, 2));
})();
