/*
 * Backend tests for the 2026-11 upgrade (no browser needed, real server in-process, throwaway data file):
 *   - Turn management: claim, request/queue, simultaneous claims, withdraw, status, clarify, more time, done, pass to queue
 *   - Human assistance: consent, registration, availability honesty, decline a volunteer, end session, feedback,
 *     report + block, automatic suspension, verification workflow, administration off by default
 *   - Organisation partnerships: enquiry, status check, review, public directory, console, join code, affiliation,
 *     organisation verification, directed requests and assignment
 *   - Privacy: no secrets in responses, only hashes on disk, request text never written to disk
 */
"use strict";
const os = require("os"), path = require("path"), fs = require("fs");
process.env.PORT = process.env.UPGRADE_PORT || "8121";
process.env.ASSIST_DATA_FILE = path.join(os.tmpdir(), "sangam-upgrade-assist-" + process.pid + ".json");
process.env.ASSIST_ADMIN_TOKEN = "test-admin-token-0123456789";
process.env.MAX_PARTICIPANTS = "4";
process.env.MSG_RATE_MAX = "100";

const { server } = require("./server.js");
const WebSocket = require("ws");
const BASE = "http://localhost:" + process.env.PORT;
let pass = 0, fail = 0;
function check(name, ok, extra) { console.log((ok ? "PASS" : "FAIL") + " — " + name + (extra ? "  (" + extra + ")" : "")); ok ? pass++ : fail++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function j(p, opts) {
  opts = opts || {};
  const r = await fetch(BASE + p, Object.assign({}, opts, { headers: Object.assign({ "Content-Type": "application/json" }, opts.headers || {}), body: opts.body && typeof opts.body !== "string" ? JSON.stringify(opts.body) : opts.body }));
  let b = {}; try { b = await r.json(); } catch (e) {}
  return { status: r.status, body: b };
}
function wsOpen(q) {
  return new Promise((res, rej) => {
    const qs = Object.keys(q).map((k) => k + "=" + encodeURIComponent(q[k])).join("&");
    const ws = new WebSocket("ws://localhost:" + process.env.PORT + "/ws?" + qs); ws._m = [];
    ws.on("message", (d) => { try { ws._m.push(JSON.parse(d.toString())); } catch (e) {} });
    ws.on("open", () => res(ws)); ws.on("error", rej);
  });
}
function until(cond, ms) { const end = Date.now() + (ms || 2500); return new Promise((res) => { (function loop() { if (cond()) return res(true); if (Date.now() > end) return res(false); setTimeout(loop, 25); })(); }); }
const last = (ws, pred) => ws._m.filter(pred).slice(-1)[0];
const turnFrames = (ws) => ws._m.filter((m) => m.type === "turn");

(async () => {
  await until(() => server.listening, 3000);

  /* ======================= TURN MANAGEMENT ======================= */
  const S = (await j("/api/sessions", { method: "POST", body: { name: "Turns" } })).body;
  const A = await wsOpen({ session: S.id, token: S.token, name: "Asha", hostKey: S.hostKey });
  await until(() => A._m.some((m) => m.type === "welcome"));
  const B = await wsOpen({ session: S.id, token: S.token, name: "Bala" });
  const C = await wsOpen({ session: S.id, token: S.token, name: "Chitra" });
  await until(() => B._m.some((m) => m.type === "welcome") && C._m.some((m) => m.type === "welcome"));
  const a = A._m.find((m) => m.type === "welcome").pid, b = B._m.find((m) => m.type === "welcome").pid, c = C._m.find((m) => m.type === "welcome").pid;
  check("welcome carries the shared turn state", !!A._m.find((m) => m.type === "welcome").turnState);

  // Simultaneous claims from B and C: exactly one wins, the other is queued, nobody's request is lost.
  B.send(JSON.stringify({ type: "turn", mode: "claim" })); C.send(JSON.stringify({ type: "turn", mode: "claim" }));
  await until(() => turnFrames(A).length >= 2);
  const st = last(A, (m) => m.type === "turn").turnState;
  const winner = st.holder, loser = winner === b ? c : b;
  check("simultaneous claims: exactly one person holds the turn", winner === b || winner === c, JSON.stringify(st));
  check("simultaneous claims: the other is queued, not dropped", st.queue.length === 1 && st.queue[0] === loser);
  const loserWs = loser === b ? B : C;
  check("the queued claimant is told why (forbidden + queued)", loserWs._m.some((m) => m.type === "error" && m.code === "forbidden" && /queue/i.test(m.message)));
  check("both participants' statuses are visible to everyone", st.status[winner] === "responding" && st.status[loser] === "waiting");

  // A asks without an error: request joins the queue behind the loser.
  A.send(JSON.stringify({ type: "turn", mode: "request" }));
  await until(() => (last(B, (m) => m.type === "turn").turnState.queue || []).length === 2);
  check("'request' queues in arrival order without an error", JSON.stringify(last(B, (m) => m.type === "turn").turnState.queue) === JSON.stringify([loser, a]) && !A._m.some((m) => m.type === "error"));
  A.send(JSON.stringify({ type: "turn", mode: "withdraw" }));
  await until(() => last(B, (m) => m.type === "turn").mode === "withdraw");
  check("withdraw leaves the queue", last(B, (m) => m.type === "turn").turnState.queue.indexOf(a) < 0);

  // Only the holder can finish; finishing hands to the next in the queue.
  loserWs.send(JSON.stringify({ type: "turn", mode: "done" }));
  await until(() => loserWs._m.some((m) => m.type === "error" && /do not hold/i.test(m.message)));
  check("someone without the turn cannot mark it done", loserWs._m.some((m) => m.type === "error" && /do not hold/i.test(m.message)));
  const winnerWs = winner === b ? B : C;
  winnerWs.send(JSON.stringify({ type: "turn", mode: "done" }));
  await until(() => last(A, (m) => m.type === "turn").mode === "done");
  let t = last(A, (m) => m.type === "turn");
  check("'done' hands the turn to the first in the queue", t.turn === loser && t.turnState.status[winner] === "done", JSON.stringify(t.turnState));

  // Status, more time and clarification are visible and never move the turn.
  A.send(JSON.stringify({ type: "turn", mode: "status", state: "responding" }));
  await until(() => last(B, (m) => m.type === "turn").mode === "status");
  check("a person can set their own status", last(B, (m) => m.type === "turn").turnState.status[a] === "responding" && last(B, (m) => m.type === "turn").turn === loser);
  A.send(JSON.stringify({ type: "turn", mode: "status", state: "made-up" }));
  await until(() => last(B, (m) => m.type === "turn").state === null);
  check("an unknown status clears instead of being stored", !last(B, (m) => m.type === "turn").turnState.status[a]);
  winnerWs.send(JSON.stringify({ type: "turn", mode: "wait", seconds: 60 }));
  await until(() => last(A, (m) => m.type === "turn").mode === "wait");
  t = last(A, (m) => m.type === "turn");
  check("'more time' (60 s) reaches everyone, turn unchanged", t.seconds === 60 && t.turn === loser && t.turnState.status[winner] === "more-time");
  A.send(JSON.stringify({ type: "turn", mode: "clarify" }));
  await until(() => last(B, (m) => m.type === "turn").mode === "clarify");
  check("'clarification needed' reaches everyone, turn unchanged", last(B, (m) => m.type === "turn").turnState.status[a] === "clarify" && last(B, (m) => m.type === "turn").turn === loser);

  // Pass without a target goes to the queue; a message hands to the queue first.
  winnerWs.send(JSON.stringify({ type: "turn", mode: "request" }));
  await until(() => (last(A, (m) => m.type === "turn").turnState.queue || []).indexOf(winner) >= 0);
  loserWs.send(JSON.stringify({ type: "message", text: "Finished, over to you" }));
  await until(() => A._m.some((m) => m.type === "message" && m.message.text === "Finished, over to you"));
  const mf = last(A, (m) => m.type === "message");
  check("sending a message hands the turn to whoever is waiting in the queue", mf.turn === winner && mf.turnState && mf.turnState.queue.length === 0);
  A.close(); B.close(); C.close();

  /* ======================= HUMAN ASSISTANCE ======================= */
  let r = await j("/api/assist/requests", { method: "POST", body: { category: "language", language: "Odia" } });
  check("a request without consent is refused", r.status === 400 && r.body.error === "consent_required");
  r = await j("/api/assist/stats");
  check("stats show honestly that no volunteer is available", r.status === 200 && r.body.volunteersAvailable === 0 && r.body.partnerOrganisations === 0);
  const R1 = (await j("/api/assist/requests", { method: "POST", body: { category: "communication", language: "Hindi", description: "Help me talk to the pharmacist", consent: true } })).body;
  check("a consented request is created and reports 0 available volunteers", !!R1.id && R1.availableNow === 0);

  const unreg = (await j("/api/assist/volunteer", { method: "POST", body: { displayName: "NoConduct" } })).body;
  const uH = { "X-Volunteer-Id": unreg.volunteerId, "X-Volunteer-Key": unreg.volunteerKey };
  r = await j("/api/assist/requests", { headers: uH });
  check("a volunteer who has not accepted the code of conduct sees no open requests", r.body.requests.length === 0 && r.body.registered === false);
  r = await j("/api/assist/requests/" + R1.id + "/accept", { method: "POST", headers: uH, body: {} });
  check("…and cannot accept one", r.status === 403 && r.body.error === "not_registered");

  const v1 = (await j("/api/assist/volunteer", { method: "POST", body: { displayName: "Asha", languages: ["Hindi"], categories: ["communication"], acceptConduct: true } })).body;
  const v2 = (await j("/api/assist/volunteer", { method: "POST", body: { displayName: "Bala", languages: ["Hindi"], categories: ["communication"], acceptConduct: true } })).body;
  const H1 = { "X-Volunteer-Id": v1.volunteerId, "X-Volunteer-Key": v1.volunteerKey }, H2 = { "X-Volunteer-Id": v2.volunteerId, "X-Volunteer-Key": v2.volunteerKey };
  check("a registered volunteer starts unverified (no badge is ever pre-set)", v1.registered === true && v1.verification.status === "unverified" && v1.verification.by === null);
  check("the profile response never contains the key hash", !("keyHash" in v1));
  r = await j("/api/assist/stats");
  check("stats count registered, available volunteers", r.body.volunteersAvailable === 2 && r.body.byCategory.communication === 2);

  await j("/api/assist/volunteer", { method: "PUT", headers: H2, body: { availability: "offline" } });
  r = await j("/api/assist/requests", { headers: H2 });
  check("an Offline volunteer is not shown open requests", r.body.requests.length === 0);
  await j("/api/assist/volunteer", { method: "PUT", headers: H2, body: { availability: "available" } });

  r = await j("/api/assist/requests/" + R1.id + "/accept", { method: "POST", headers: H1, body: {} });
  check("a registered volunteer accepts and gets a chat link", r.status === 200 && /#\/join\//.test(r.body.joinUrl));
  const chatId1 = r.body.joinUrl.match(/#\/join\/([^/]+)\//)[1];
  r = await j("/api/assist/volunteer/me", { headers: H1 });
  check("accepting sets the volunteer to Busy automatically", r.body.availability === "busy" && r.body.activeRequests === 1);
  r = await j("/api/assist/requests/" + R1.id + "?key=" + R1.claimKey);
  check("the requester sees who accepted, that they are NOT verified, and an opaque reference", r.body.status === "accepted" && r.body.volunteerName === "Asha" && r.body.volunteerVerified === false && /^[0-9a-f]{20}$/.test(r.body.volunteerRef));

  // Consent continues after acceptance: turn this volunteer down.
  r = await j("/api/assist/requests/" + R1.id + "/decline-volunteer", { method: "POST", body: { key: "wrong" } });
  check("only the requester can turn a volunteer down", r.status === 403);
  r = await j("/api/assist/requests/" + R1.id + "/decline-volunteer", { method: "POST", body: { key: R1.claimKey } });
  check("turning the volunteer down puts the request back in the queue", r.status === 200 && r.body.status === "pending" && /different volunteer/.test(r.body.note));
  r = await j("/api/sessions/" + chatId1 + "?token=x");
  check("…and closes the chat that had been opened", r.status === 403 || r.status === 410);
  r = await j("/api/assist/requests", { headers: H1 });
  check("…and that volunteer no longer sees it", !r.body.requests.some((x) => x.id === R1.id));
  r = await j("/api/assist/volunteer/me", { headers: H1 });
  check("…and they are Available again", r.body.availability === "available");

  // Volunteer 2 takes it; requester ends the session, then gives feedback once.
  r = await j("/api/assist/requests/" + R1.id + "/accept", { method: "POST", headers: H2, body: {} });
  check("another volunteer can accept it", r.status === 200);
  r = await j("/api/assist/requests/" + R1.id + "/feedback", { method: "POST", body: { key: R1.claimKey, rating: 5 } });
  check("feedback is refused before the assistance is complete", r.status === 409);
  r = await j("/api/assist/requests/" + R1.id + "/end", { method: "POST", body: { key: R1.claimKey } });
  check("the requester can end the assistance session", r.status === 200 && r.body.status === "completed");
  r = await j("/api/assist/requests/" + R1.id + "/feedback", { method: "POST", body: { key: R1.claimKey, rating: 9 } });
  check("a rating outside 1–5 is refused", r.status === 400);
  r = await j("/api/assist/requests/" + R1.id + "/feedback", { method: "POST", body: { key: R1.claimKey, rating: 4, comment: "Patient and clear" } });
  check("feedback is accepted once", r.status === 200);
  r = await j("/api/assist/requests/" + R1.id + "/feedback", { method: "POST", body: { key: R1.claimKey, rating: 4 } });
  check("…and only once", r.status === 409);
  r = await j("/api/assist/volunteer/me", { headers: H2 });
  check("the volunteer sees their feedback summary", r.body.feedback.count === 1 && r.body.feedback.average === 4 && r.body.availability === "available");

  // Report + block, and automatic suspension after three open reports.
  const blocked = [];
  for (let i = 0; i < 3; i++) {
    const Ri = (await j("/api/assist/requests", { method: "POST", body: { category: "communication", language: "Hindi", consent: true } })).body;
    await j("/api/assist/requests/" + Ri.id + "/accept", { method: "POST", headers: H1, body: {} });
    r = await j("/api/assist/requests/" + Ri.id + "/report", { method: "POST", body: { key: Ri.claimKey, reason: "inappropriate", note: "test " + i } });
    if (i === 0) check("a requester can report the volunteer and gets a reference to block them", r.status === 200 && /^[0-9a-f]{20}$/.test(r.body.volunteerRef) && r.body.status === "pending");
    blocked.push(r.body.volunteerRef);
  }
  r = await j("/api/assist/volunteer/me", { headers: H1 });
  check("three open reports suspend the volunteer automatically", r.body.suspended === true && r.body.availability === "offline");
  const Rs = (await j("/api/assist/requests", { method: "POST", body: { category: "communication", language: "Hindi", consent: true } })).body;
  r = await j("/api/assist/requests/" + Rs.id + "/accept", { method: "POST", headers: H1, body: {} });
  check("a suspended volunteer cannot accept", r.status === 403 && r.body.error === "suspended");
  await j("/api/assist/requests/" + Rs.id + "/cancel", { method: "POST", body: { key: Rs.claimKey } });

  const Rb = (await j("/api/assist/requests", { method: "POST", body: { category: "communication", language: "Hindi", consent: true, blocked: [blocked[0]] } })).body;
  const v1ref = blocked[0];
  r = await j("/api/assist/admin/volunteers/" + v1.volunteerId, { method: "POST", headers: { "X-Admin-Token": process.env.ASSIST_ADMIN_TOKEN }, body: { action: "unsuspend" } });
  check("an administrator can lift a suspension", r.status === 200 && r.body.suspended === false);
  await j("/api/assist/volunteer", { method: "PUT", headers: H1, body: { availability: "available" } });
  r = await j("/api/assist/requests", { headers: H1 });
  check("a blocked volunteer never sees that person's new request", !r.body.requests.some((x) => x.id === Rb.id) && !!v1ref);
  r = await j("/api/assist/requests/" + Rb.id + "/accept", { method: "POST", headers: H1, body: {} });
  check("…and cannot accept it directly either", r.status === 403);
  r = await j("/api/assist/requests/" + Rb.id + "/report", { method: "POST", headers: H2, body: { reason: "spam" } });
  check("a volunteer can report a request, which then disappears from their list", r.status === 200 && !(await j("/api/assist/requests", { headers: H2 })).body.requests.some((x) => x.id === Rb.id));
  await j("/api/assist/requests/" + Rb.id + "/cancel", { method: "POST", body: { key: Rb.claimKey } });

  // Verification workflow.
  r = await j("/api/assist/volunteer/verification", { method: "POST", headers: H2, body: { note: "Five years of volunteering at a Deaf club" } });
  check("a volunteer can ask to be verified (status pending, not verified)", r.body.verification.status === "pending");
  r = await j("/api/assist/admin/overview", { headers: { "X-Admin-Token": "wrong" } });
  check("administration rejects a wrong token", r.status === 401);
  r = await j("/api/assist/admin/volunteers/" + v2.volunteerId, { method: "POST", headers: { "X-Admin-Token": process.env.ASSIST_ADMIN_TOKEN }, body: { action: "verify", note: "Checked references" } });
  check("only the administrator verifies; the badge names who verified", r.body.verification.status === "verified" && r.body.verification.by === "SANGAM administrator");
  r = await j("/api/assist/admin/overview", { headers: { "X-Admin-Token": process.env.ASSIST_ADMIN_TOKEN } });
  check("the moderation overview lists reports without any contact details of requesters", r.status === 200 && r.body.reports.length >= 4 && r.body.reports.every((x) => !("claimKey" in x) && !("description" in x)));

  /* ======================= ORGANISATIONS ======================= */
  r = await j("/api/orgs");
  check("the directory is honestly empty at first", r.body.organisations.length === 0 && /no partner/i.test(r.body.note));
  r = await j("/api/orgs/enquiries", { method: "POST", body: { name: "Test Deaf Association", description: "Test", contactName: "R", contactEmail: "not-an-email", consent: true } });
  check("an enquiry needs a valid contact email", r.status === 400);
  r = await j("/api/orgs/enquiries", { method: "POST", body: { name: "Test Deaf Association", description: "A test organisation", contactName: "R", contactEmail: "r@example.org" } });
  check("an enquiry needs consent to store the details", r.status === 400 && r.body.error === "consent_required");
  const E = (await j("/api/orgs/enquiries", { method: "POST", body: { name: "Test Deaf Association", description: "A test organisation", types: ["sign_language", "bogus"], languages: ["ISL", "Hindi"], capacity: 12, contactName: "R", contactEmail: "r@example.org", publicContact: "hello@example.org", consent: true } })).body;
  check("an enquiry is received with a reference and key", !!E.id && !!E.enquiryKey && E.status === "received");
  r = await j("/api/orgs/enquiries/" + E.id + "?key=wrong");
  check("the status needs the key", r.status === 404);
  r = await j("/api/orgs/enquiries/" + E.id + "?key=" + E.enquiryKey);
  check("the enquirer can check the status", r.body.status === "received");
  const OH = { "X-Org-Id": E.id, "X-Org-Key": E.enquiryKey };
  r = await j("/api/orgs/console", { headers: OH });
  check("the console stays closed until approval", r.status === 403 && r.body.error === "not_approved");
  r = await j("/api/orgs");
  check("an unapproved organisation is not listed", r.body.organisations.length === 0);
  r = await j("/api/orgs/admin/" + E.id, { method: "POST", headers: { "X-Admin-Token": process.env.ASSIST_ADMIN_TOKEN }, body: { status: "approved", note: "Welcome" } });
  check("an administrator approves the partnership and a join code is issued", r.body.status === "approved" && /^[A-Z0-9]{8}$/.test(r.body.joinCode));
  const joinCode = r.body.joinCode;
  r = await j("/api/orgs");
  check("the approved organisation appears in the directory, without its private contact email", r.body.organisations.length === 1 && r.body.organisations[0].types.join() === "sign_language" && JSON.stringify(r.body).indexOf("r@example.org") < 0);
  r = await j("/api/orgs/console", { headers: OH });
  check("the console opens with the enquiry key after approval", r.status === 200 && r.body.organisation.joinCode === joinCode);

  r = await j("/api/assist/volunteer/affiliate", { method: "POST", headers: H2, body: { joinCode: "WRONG000" } });
  check("a wrong join code is refused", r.status === 404);
  r = await j("/api/assist/volunteer/affiliate", { method: "POST", headers: H2, body: { joinCode: joinCode } });
  check("a volunteer asks to join with the join code (pending)", r.body.organisation && r.body.organisation.status === "pending");
  r = await j("/api/orgs/console/volunteers/" + v2.volunteerId, { method: "POST", headers: OH, body: { action: "verify" } });
  check("the organisation cannot verify before approving the affiliation", r.status === 409);
  r = await j("/api/orgs/console/volunteers/" + v2.volunteerId, { method: "POST", headers: OH, body: { action: "approve" } });
  r = await j("/api/orgs/console/volunteers/" + v2.volunteerId, { method: "POST", headers: OH, body: { action: "verify" } });
  check("the organisation approves and verifies its volunteer", r.body.volunteers[0].affiliation === "approved" && r.body.volunteers[0].verification.by === "Test Deaf Association");

  const Ro = (await j("/api/assist/requests", { method: "POST", body: { category: "interpreter", language: "ISL", consent: true, orgId: E.id } })).body;
  r = await j("/api/assist/requests", { headers: H1 });
  check("a request directed to an organisation is hidden from volunteers outside it", !r.body.requests.some((x) => x.id === Ro.id));
  r = await j("/api/orgs/console/requests/" + Ro.id + "/assign", { method: "POST", headers: OH, body: { volunteerId: v1.volunteerId } });
  check("the organisation cannot assign to someone outside it", r.status === 400);
  r = await j("/api/orgs/console/requests/" + Ro.id + "/assign", { method: "POST", headers: OH, body: { volunteerId: v2.volunteerId } });
  check("the organisation assigns the request to its volunteer", r.status === 200 && r.body.requests[0].assignedTo === v2.volunteerId);
  r = await j("/api/assist/requests", { headers: H2 });
  check("the assigned volunteer sees it, marked as assigned to them", r.body.requests.some((x) => x.id === Ro.id && x.assignedToYou && x.organisation === "Test Deaf Association"));
  r = await j("/api/assist/requests/" + Ro.id + "/accept", { method: "POST", headers: H2, body: {} });
  r = await j("/api/assist/requests/" + Ro.id + "?key=" + Ro.claimKey);
  check("the requester sees the organisation and who verified the volunteer", r.body.status === "accepted" && r.body.volunteerVerified === true && r.body.volunteerVerifiedBy === "Test Deaf Association");
  await j("/api/assist/requests/" + Ro.id + "/complete", { method: "POST", headers: H2, body: {} });

  r = await j("/api/orgs/admin/" + E.id, { method: "POST", headers: { "X-Admin-Token": process.env.ASSIST_ADMIN_TOKEN }, body: { status: "suspended" } });
  r = await j("/api/orgs");
  check("a suspended partner disappears from the directory", r.body.organisations.length === 0);

  /* ======================= PRIVACY ON DISK ======================= */
  await sleep(150);
  const disk = fs.readFileSync(process.env.ASSIST_DATA_FILE, "utf8");
  check("volunteer and organisation keys are not on disk in plain text", disk.indexOf(v1.volunteerKey) < 0 && disk.indexOf(E.enquiryKey) < 0);
  check("what a person asked for help with is never written to disk", disk.indexOf("pharmacist") < 0);
  r = await j("/api/assist/volunteer", { method: "DELETE", headers: H1 });
  check("a volunteer can delete their profile", r.status === 200 && (await j("/api/assist/volunteer/me", { headers: H1 })).status === 401);

  console.log(`\n${pass} passed, ${fail} failed`);
  server.close();
  try { fs.unlinkSync(process.env.ASSIST_DATA_FILE); } catch (e) {}
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
