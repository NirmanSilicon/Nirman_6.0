/*
 * SANGAM integrated human assistance + organisation partnerships.
 * ----------------------------------------------------------------------------
 * Moved out of server.js (where the original volunteer request flow lived) and extended. Every route that existed before
 * keeps its path, inputs and outputs; see server/smoke-test.js. Added here:
 *
 *   Volunteers     registration with a code of conduct, profile, skills, Available / Busy / Offline, verification
 *                  workflow (unverified -> pending -> verified | rejected), suspension, feedback summary, delete.
 *   Requests       consent before a request is shared, optional partner organisation, "no volunteer available" honesty,
 *                  requester can turn a volunteer down (back to the queue), end the session, give feedback, report and
 *                  block. Volunteers can report a request.
 *   Moderation     reports queue; three open reports suspend a volunteer automatically until an administrator reviews.
 *   Organisations  partnership enquiry -> received -> under review -> approved | declined | more information needed |
 *                  suspended. Approved organisations appear in a public directory, get a console (with the same key the
 *                  enquirer received), a join code for volunteers, affiliation approval, organisation-level verification,
 *                  and assignment of requests directed to them.
 *
 * WHAT IS DELIBERATELY NOT HERE
 *   - No organisation, volunteer or verification badge is pre-loaded. SANGAM has no partners yet, and the directory
 *     says so. Nothing is marked "verified" unless an administrator or an approved organisation did it.
 *   - Volunteers are never described as certified interpreters.
 *   - Requests (what someone needs help with) are kept in memory only and expire (ASSIST_TTL_MINUTES). Volunteer
 *     profiles, organisations and moderation reports are kept in ASSIST_DATA_FILE so real partners survive a restart.
 *     Secrets (volunteer keys, organisation keys) are stored only as SHA-256 hashes.
 *
 * ADMINISTRATION
 *   Set ASSIST_ADMIN_TOKEN to a long random string to enable verification, moderation and partnership review
 *   (header X-Admin-Token). Without it those endpoints answer 503 "not configured" and nothing can be verified.
 */
"use strict";
const crypto = require("crypto");
const path = require("path");
const { createStore } = require("./db");

const CATEGORIES = ["language", "communication", "accessibility", "interpreter"];
const AVAIL = ["available", "busy", "offline"];
const REPORT_REASONS = ["inappropriate", "unsafe", "no_show", "privacy", "spam", "other"];
const ORG_TYPES = ["sign_language", "deaf_hard_of_hearing", "blind_low_vision", "aac_speech", "deafblind", "language", "general_disability", "other"];
const ORG_STATUS = ["received", "under_review", "info_requested", "approved", "declined", "suspended"];
const AUTO_SUSPEND_REPORTS = 3;

module.exports = function mountAssist(app, ctx) {
  const env = ctx.env || process.env;
  const { rateLimitIp, safeEqual, token, shortId, clamp, now, createSession, createQr, endSession, baseUrl } = ctx;
  const TTL = (parseInt(env.ASSIST_TTL_MINUTES, 10) || 180) * 60 * 1000;
  const ADMIN = (env.ASSIST_ADMIN_TOKEN || "").trim();
  const store = createStore(env.ASSIST_DATA_FILE || path.join(__dirname, "..", "data", "sangam-assist.json"), ["volunteers", "orgs", "reports", "meta"]);
  const D = store.data;
  if (!D.meta.secret) { D.meta.secret = crypto.randomBytes(32).toString("hex"); store.save(); }

  const hash = (s) => crypto.createHash("sha256").update(String(s || "")).digest("hex");
  // An opaque, stable reference to a volunteer that a requester can keep to block them later. It does not reveal the
  // volunteer's id or key and cannot be turned back into either.
  const refOf = (vid) => crypto.createHmac("sha256", D.meta.secret).update("vol:" + vid).digest("hex").slice(0, 20);
  const list = (v, max, each) => (Array.isArray(v) ? v : []).map((x) => clamp(String(x), each || 40)).filter(Boolean).slice(0, max);
  const pick = (v, allowed, max) => (Array.isArray(v) ? v : []).filter((x) => allowed.indexOf(x) >= 0).filter((x, i, a) => a.indexOf(x) === i).slice(0, max);
  const fail = (res, status, error, message) => res.status(status).json({ error, message });
  const limited = (name, max, win) => (req, res, next) => (rateLimitIp(name + ":" + (req.ip || "-"), max, win) ? next() : fail(res, 429, "rate_limited", "Too many requests. Try again shortly."));

  /* -------------------------------------------------------------- volunteers */
  const V = () => D.volunteers;
  function verificationOf(v) {
    const ver = v.verification || { status: "unverified" };
    const org = ver.byOrg && D.orgs[ver.byOrg];
    return { status: ver.status, by: ver.status === "verified" ? (ver.byOrg ? (org ? org.name : "a partner organisation") : "SANGAM administrator") : null, at: ver.at || null, note: ver.note || null };
  }
  function orgOf(v) { const o = v.orgId && D.orgs[v.orgId]; return o ? { id: o.id, name: o.name, status: v.orgStatus || "pending" } : null; }
  function selfView(v) {
    return {
      volunteerId: v.volunteerId, displayName: v.displayName, languages: v.languages, categories: v.categories, skills: v.skills || "",
      availability: v.availability, registered: !!v.registered, suspended: !!v.suspended, verification: verificationOf(v), organisation: orgOf(v),
      feedback: { count: (v.feedback || {}).count || 0, average: (v.feedback || {}).count ? Math.round(((v.feedback.sum / v.feedback.count) * 10)) / 10 : null },
      activeRequests: activeFor(v.volunteerId).length,
    };
  }
  function applyProfile(v, b, creating) {
    const name = clamp(b.displayName || "", 60);
    if (name || creating) v.displayName = name || v.displayName || "Volunteer";
    if (Array.isArray(b.languages) || creating) v.languages = list(b.languages, 10);
    if (Array.isArray(b.categories) || creating) v.categories = pick(b.categories, CATEGORIES, 4);
    if (typeof b.skills === "string") v.skills = clamp(b.skills, 200);
    if (AVAIL.indexOf(b.availability) >= 0) v.availability = v.suspended ? "offline" : b.availability;
    else if (creating) v.availability = "available";
    if (b.acceptConduct === true && !v.registered) { v.registered = true; v.conductAt = now(); }
  }
  function volunteerFromReq(req) {
    const vid = req.get("X-Volunteer-Id") || req.query.vid || "";
    const vk = req.get("X-Volunteer-Key") || req.query.vk || "";
    const v = vid && V()[vid];
    if (!v || !safeEqual(hash(vk), v.keyHash)) return null;
    return v;
  }
  function requireVolunteer(req, res, next) {
    const v = volunteerFromReq(req);
    if (!v) return fail(res, 401, "unauthorized", "Volunteer authentication required. Provision one with POST /api/assist/volunteer.");
    v.lastSeen = now(); store.save();
    req.volunteer = v; next();
  }

  // Provision (and optionally register) a volunteer identity for this browser.
  app.post("/api/assist/volunteer", limited("vol", 30, 60 * 1000), (req, res) => {
    const b = req.body || {};
    const key = token(24);
    const v = { volunteerId: shortId(), keyHash: hash(key), createdAt: now(), lastSeen: now(), registered: false, verification: { status: "unverified" }, orgId: null, orgStatus: null, suspended: false, reports: 0, feedback: { count: 0, sum: 0 } };
    applyProfile(v, b, true);
    V()[v.volunteerId] = v; store.save();
    res.json(Object.assign({ volunteerKey: key }, selfView(v)));
  });
  app.get("/api/assist/volunteer/me", requireVolunteer, (req, res) => res.json(selfView(req.volunteer)));
  app.put("/api/assist/volunteer", requireVolunteer, (req, res) => {
    applyProfile(req.volunteer, req.body || {}, false); store.save();
    res.json(selfView(req.volunteer));
  });
  // A volunteer can delete their profile. Any request they had accepted goes back to the queue.
  app.delete("/api/assist/volunteer", requireVolunteer, (req, res) => {
    const vid = req.volunteer.volunteerId;
    activeFor(vid).forEach((r) => requeue(r, "The volunteer left SANGAM. Your request is open again."));
    delete V()[vid]; store.save();
    res.json({ ok: true });
  });
  // Ask for verification. Only an administrator or the volunteer's approved partner organisation can grant it.
  app.post("/api/assist/volunteer/verification", requireVolunteer, (req, res) => {
    const v = req.volunteer, b = req.body || {};
    if (!v.registered) return fail(res, 409, "not_registered", "Accept the volunteer code of conduct first.");
    if (v.verification.status === "verified") return fail(res, 409, "already_verified", "You are already verified.");
    v.verification = { status: "pending", note: clamp(b.note, 300) || null, requestedAt: now() };
    store.save(); res.json(selfView(v));
  });
  // Ask to join an approved partner organisation with its join code.
  app.post("/api/assist/volunteer/affiliate", requireVolunteer, limited("affil", 20, 60 * 1000), (req, res) => {
    const code = clamp((req.body || {}).joinCode, 20).toUpperCase();
    if (!code) { req.volunteer.orgId = null; req.volunteer.orgStatus = null; store.save(); return res.json(selfView(req.volunteer)); }
    const org = Object.values(D.orgs).find((o) => o.status === "approved" && o.joinCode && safeEqual(o.joinCode, code));
    if (!org) return fail(res, 404, "not_found", "No approved partner organisation has that join code.");
    req.volunteer.orgId = org.id; req.volunteer.orgStatus = "pending"; store.save();
    res.json(selfView(req.volunteer));
  });

  /* ---------------------------------------------------------------- requests */
  const requests = new Map(); // in memory only: what a person needs help with is never written to disk
  function activeFor(vid) { const a = []; requests.forEach((r) => { if (r.status === "accepted" && r.acceptedBy === vid) a.push(r); }); return a; }
  function availableVolunteers(r) {
    return Object.values(V()).filter((v) => v.registered && !v.suspended && v.availability === "available" && (!r || canSee(v, r)));
  }
  function canSee(v, r) {
    if (r.declinedBy.has(v.volunteerId) || r.blocked.has(refOf(v.volunteerId))) return false;
    if (r.assignedTo && r.assignedTo !== v.volunteerId) return false;
    if (r.orgId && !(v.orgId === r.orgId && v.orgStatus === "approved")) return false;
    return true;
  }
  function volunteerBadge(vid) {
    const v = vid && V()[vid]; if (!v) return { volunteerVerified: false, volunteerVerifiedBy: null };
    const ver = verificationOf(v); return { volunteerVerified: ver.status === "verified", volunteerVerifiedBy: ver.by };
  }
  function forVolunteer(r) {
    const o = r.orgId && D.orgs[r.orgId];
    return { id: r.id, category: r.category, language: r.language, method: r.method, description: r.description, status: r.status, createdAt: r.createdAt, updatedAt: r.updatedAt, volunteerName: r.volunteerName || null, organisation: o ? o.name : null, assignedToYou: !!r.assignedTo };
  }
  function forOwner(r) {
    const o = r.orgId && D.orgs[r.orgId];
    return Object.assign(forVolunteer(r), { joinUrl: r.joinUrl || null, sessionId: r.sessionId || null, note: r.note || null, feedbackGiven: !!r.feedback, volunteerRef: r.acceptedBy ? refOf(r.acceptedBy) : (r.lastVolunteer ? refOf(r.lastVolunteer) : null), availableNow: availableVolunteers(r).length, organisation: o ? o.name : null }, volunteerBadge(r.acceptedBy));
  }
  function ownerOk(req, r) { const k = (req.body && req.body.key) || req.query.key || ""; return !!k && safeEqual(k, r.claimKey); }
  function setVolAvail(vid, a) { const v = V()[vid]; if (v && !v.suspended) { v.availability = a; store.save(); } }
  function closeChat(r) { if (r.sessionId) { try { endSession(r.sessionId); } catch (e) { /* already gone */ } } }
  function requeue(r, note) {
    closeChat(r);
    if (r.acceptedBy) { r.declinedBy.add(r.acceptedBy); r.lastVolunteer = r.acceptedBy; if (!activeFor(r.acceptedBy).filter((x) => x !== r).length) setVolAvail(r.acceptedBy, "available"); }
    r.status = "pending"; r.acceptedBy = null; r.volunteerName = null; r.sessionId = null; r.joinUrl = null; r.qrDataUrl = null; r.assignedTo = null; r.note = note || null; r.updatedAt = now();
  }

  app.get("/api/assist/stats", (req, res) => {
    const by = {}; CATEGORIES.forEach((c) => { by[c] = 0; });
    const avail = availableVolunteers(null);
    avail.forEach((v) => v.categories.forEach((c) => { by[c] += 1; }));
    res.json({ volunteersAvailable: avail.length, byCategory: by, partnerOrganisations: Object.values(D.orgs).filter((o) => o.status === "approved").length });
  });

  // Anyone can ask for help. Consent is required: the request is shown to volunteers.
  app.post("/api/assist/requests", limited("req", 15, 60 * 1000), (req, res) => {
    const b = req.body || {};
    const category = CATEGORIES.indexOf(b.category) >= 0 ? b.category : null;
    const language = clamp(b.language, 40);
    if (!category) return fail(res, 400, "invalid_category", "Choose a valid assistance category.");
    if (!language) return fail(res, 400, "missing_language", "Please provide a preferred language.");
    if (b.consent !== true) return fail(res, 400, "consent_required", "Please confirm that volunteers may see this request.");
    let orgId = null;
    if (b.orgId) { const o = D.orgs[String(b.orgId)]; if (!o || o.status !== "approved") return fail(res, 400, "invalid_org", "That organisation is not an approved partner."); orgId = o.id; }
    const r = {
      id: shortId(), claimKey: token(24), category, language, method: clamp(b.method, 40) || "Any", description: clamp(b.description, 400),
      status: "pending", createdAt: now(), updatedAt: now(), acceptedBy: null, volunteerName: null, declinedBy: new Set(),
      blocked: new Set(list(b.blocked, 20, 20)), orgId, assignedTo: null, sessionId: null, joinUrl: null, qrDataUrl: null, feedback: null, lastVolunteer: null, note: null,
    };
    requests.set(r.id, r);
    res.json({ id: r.id, claimKey: r.claimKey, status: r.status, createdAt: r.createdAt, availableNow: availableVolunteers(r).length });
  });

  // Volunteer's queue: open requests they may see, plus their own accepted ones. Offline or suspended volunteers see
  // only what they already accepted.
  app.get("/api/assist/requests", requireVolunteer, (req, res) => {
    const v = req.volunteer, out = [];
    const open = v.registered && !v.suspended && v.availability !== "offline";
    requests.forEach((r) => {
      if (r.status === "pending" && open && canSee(v, r)) out.push(forVolunteer(r));
      else if (r.status === "accepted" && r.acceptedBy === v.volunteerId) out.push(Object.assign(forVolunteer(r), { joinUrl: r.joinUrl || null }));
    });
    out.sort((a, b) => b.createdAt - a.createdAt);
    res.json({ requests: out, registered: !!v.registered, suspended: !!v.suspended, availability: v.availability });
  });

  app.get("/api/assist/requests/:id", (req, res) => {
    const r = requests.get(req.params.id);
    if (!r) return fail(res, 404, "not_found");
    if (!safeEqual(req.query.key || "", r.claimKey)) return fail(res, 403, "forbidden");
    const view = forOwner(r);
    // The relatively large QR data URL is sent once, when the requester asks for it, rather than on every poll.
    if (req.query.qr === "1" && r.status === "accepted") {
      view.qrDataUrl = r.qrDataUrl || null;
      view.qrError = r.qrDataUrl ? null : "QR code is unavailable. Open the conversation or share its join link instead.";
    }
    res.json(view);
  });

  // Accept: first authorised accept wins (compare-and-set on status).
  app.post("/api/assist/requests/:id/accept", requireVolunteer, async (req, res) => {
    const r = requests.get(req.params.id), v = req.volunteer;
    if (!r) return fail(res, 404, "not_found");
    if (!v.registered) return fail(res, 403, "not_registered", "Accept the volunteer code of conduct before taking requests.");
    if (v.suspended) return fail(res, 403, "suspended", "Your volunteer profile is suspended while a report is reviewed.");
    if (r.status !== "pending") return fail(res, 409, "already_" + r.status, "This request is no longer open.");
    if (!canSee(v, r)) return fail(res, 403, "not_eligible", "This request is not available to you.");
    const session = await createSession(req, "Assistance: " + r.category);
    const joinUrl = baseUrl(req) + "/#/join/" + session.id + "/" + session.token;
    let qrDataUrl = null;
    try { if (createQr) qrDataUrl = await createQr(joinUrl); } catch (e) { qrDataUrl = null; }
    r.status = "accepted"; r.acceptedBy = v.volunteerId; r.volunteerName = clamp((req.body && req.body.volunteerName) || v.displayName, 60) || "Volunteer";
    r.sessionId = session.id; r.joinUrl = joinUrl; r.qrDataUrl = qrDataUrl; r.updatedAt = now(); r.note = null;
    setVolAvail(v.volunteerId, "busy");
    res.json({ ok: true, status: r.status, joinUrl: r.joinUrl, qrDataUrl: r.qrDataUrl, qrError: qrDataUrl ? null : "QR unavailable; use the join link instead.", hostKey: session.hostKey });
  });

  // Decline is personal: the request stays open for everyone else. If it was offered to this volunteer by their
  // organisation, it goes back to the organisation's pool.
  app.post("/api/assist/requests/:id/decline", requireVolunteer, (req, res) => {
    const r = requests.get(req.params.id);
    if (!r) return fail(res, 404, "not_found");
    r.declinedBy.add(req.volunteer.volunteerId);
    if (r.assignedTo === req.volunteer.volunteerId) r.assignedTo = null;
    res.json({ ok: true, status: r.status });
  });

  function finish(req, res, status) {
    const r = requests.get(req.params.id);
    if (!r) return fail(res, 404, "not_found");
    if (r.status !== "accepted") return fail(res, 409, "not_accepted");
    const v = volunteerFromReq(req);
    if (!ownerOk(req, r) && !(v && v.volunteerId === r.acceptedBy)) return fail(res, 403, "forbidden", "Only the requester or the accepting volunteer can do this.");
    closeChat(r);
    r.status = status; r.updatedAt = now(); r.lastVolunteer = r.acceptedBy;
    if (!activeFor(r.acceptedBy).length) setVolAvail(r.acceptedBy, "available");
    res.json({ ok: true, status: r.status });
  }
  app.post("/api/assist/requests/:id/complete", (req, res) => finish(req, res, "completed"));
  // "End assistance session": ends the chat for both people and closes the request.
  app.post("/api/assist/requests/:id/end", (req, res) => finish(req, res, "completed"));

  app.post("/api/assist/requests/:id/cancel", (req, res) => {
    const r = requests.get(req.params.id);
    if (!r) return fail(res, 404, "not_found");
    if (!ownerOk(req, r)) return fail(res, 403, "forbidden", "Only the requester can cancel this request.");
    if (r.status === "completed") return fail(res, 409, "already_completed");
    const vid = r.acceptedBy; closeChat(r);
    r.status = "cancelled"; r.updatedAt = now();
    if (vid && !activeFor(vid).length) setVolAvail(vid, "available");
    res.json({ ok: true, status: r.status });
  });

  // Consent continues after acceptance: the requester can turn this volunteer down. The request goes back to the queue
  // and that volunteer will not see it again.
  app.post("/api/assist/requests/:id/decline-volunteer", (req, res) => {
    const r = requests.get(req.params.id);
    if (!r) return fail(res, 404, "not_found");
    if (!ownerOk(req, r)) return fail(res, 403, "forbidden");
    if (r.status !== "accepted") return fail(res, 409, "not_accepted");
    requeue(r, "You asked for a different volunteer. Your request is open again.");
    res.json(forOwner(r));
  });

  app.post("/api/assist/requests/:id/feedback", limited("fb", 20, 60 * 1000), (req, res) => {
    const r = requests.get(req.params.id), b = req.body || {};
    if (!r) return fail(res, 404, "not_found");
    if (!ownerOk(req, r)) return fail(res, 403, "forbidden");
    if (r.status !== "completed") return fail(res, 409, "not_completed", "Feedback can be given once the assistance is complete.");
    if (r.feedback) return fail(res, 409, "already_given", "Feedback was already given for this request.");
    const rating = parseInt(b.rating, 10);
    if (!(rating >= 1 && rating <= 5)) return fail(res, 400, "bad_rating", "Choose a rating from 1 to 5.");
    r.feedback = { rating, comment: clamp(b.comment, 300) || null, at: now() };
    const v = V()[r.lastVolunteer || r.acceptedBy];
    if (v) { v.feedback = v.feedback || { count: 0, sum: 0 }; v.feedback.count += 1; v.feedback.sum += rating; if (r.feedback.comment) { v.feedbackComments = (v.feedbackComments || []).concat([{ rating, comment: r.feedback.comment, at: r.feedback.at }]).slice(-20); } store.save(); }
    res.json({ ok: true });
  });

  // Report. From the requester (claim key): about the volunteer, who is blocked from this request. From a volunteer:
  // about the request, which they will no longer see. Reports carry no contact details.
  app.post("/api/assist/requests/:id/report", limited("report", 10, 60 * 1000), (req, res) => {
    const r = requests.get(req.params.id), b = req.body || {};
    if (!r) return fail(res, 404, "not_found");
    const reason = REPORT_REASONS.indexOf(b.reason) >= 0 ? b.reason : null;
    if (!reason) return fail(res, 400, "bad_reason", "Choose a reason for the report.");
    const note = clamp(b.note, 300) || null;
    const v = volunteerFromReq(req);
    let rep;
    if (ownerOk(req, r)) {
      const target = r.acceptedBy || r.lastVolunteer;
      if (!target) return fail(res, 409, "no_volunteer", "No volunteer has taken this request, so there is no one to report.");
      rep = { id: shortId(), kind: "volunteer", target, requestCategory: r.category, reason, note, at: now(), status: "open" };
      D.reports[rep.id] = rep;
      const tv = V()[target];
      if (tv) {
        tv.reports = Object.values(D.reports).filter((x) => x.kind === "volunteer" && x.target === target && x.status === "open").length;
        if (tv.reports >= AUTO_SUSPEND_REPORTS) { tv.suspended = true; tv.availability = "offline"; }
      }
      if (r.status === "accepted" && b.endSession !== false) requeue(r, "You reported the volunteer. The conversation was closed and your request is open again.");
      r.blocked.add(refOf(target)); r.declinedBy.add(target);
      store.save();
      return res.json({ ok: true, reportId: rep.id, volunteerRef: refOf(target), status: r.status });
    }
    if (v) {
      rep = { id: shortId(), kind: "request", target: r.id, requestCategory: r.category, reason, note, at: now(), status: "open" };
      D.reports[rep.id] = rep; r.declinedBy.add(v.volunteerId); r.reportedByVolunteer = true; store.save();
      return res.json({ ok: true, reportId: rep.id });
    }
    return fail(res, 403, "forbidden", "Only the requester or a volunteer can report.");
  });

  /* ------------------------------------------------------------ organisations */
  function orgPublic(o) { return { id: o.id, name: o.name, description: o.description, types: o.types, languages: o.languages, capacity: o.capacity, publicContact: o.publicContact || null, website: o.website || null, volunteers: Object.values(V()).filter((v) => v.orgId === o.id && v.orgStatus === "approved").length }; }
  function orgStatusView(o) { return { id: o.id, name: o.name, status: o.status, statusNote: o.statusNote || null, createdAt: o.createdAt, updatedAt: o.updatedAt }; }
  function orgFromReq(req) {
    const id = req.get("X-Org-Id") || "", key = req.get("X-Org-Key") || "";
    const o = id && D.orgs[id];
    return o && safeEqual(hash(key), o.keyHash) ? o : null;
  }

  app.get("/api/orgs", (req, res) => {
    const orgs = Object.values(D.orgs).filter((o) => o.status === "approved").map(orgPublic).sort((a, b) => a.name.localeCompare(b.name));
    res.json({ organisations: orgs, note: orgs.length ? null : "SANGAM has no partner organisations yet." });
  });
  app.post("/api/orgs/enquiries", limited("org", 5, 60 * 60 * 1000), (req, res) => {
    const b = req.body || {};
    const name = clamp(b.name, 120), contactName = clamp(b.contactName, 80), contactEmail = clamp(b.contactEmail, 120);
    if (!name) return fail(res, 400, "missing_name", "Organisation name is required.");
    if (!clamp(b.description, 1000)) return fail(res, 400, "missing_description", "Please describe your organisation.");
    if (!contactName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) return fail(res, 400, "missing_contact", "A contact name and a valid email address are required.");
    if (b.consent !== true) return fail(res, 400, "consent_required", "Please confirm SANGAM may store these details to review the enquiry.");
    const key = token(24);
    const o = {
      id: shortId(), name, description: clamp(b.description, 1000), types: pick(b.types, ORG_TYPES, ORG_TYPES.length), languages: list(b.languages, 15),
      capacity: Math.max(0, Math.min(100000, parseInt(b.capacity, 10) || 0)), contactName, contactEmail, website: /^https?:\/\//i.test(b.website || "") ? clamp(b.website, 200) : null,
      publicContact: clamp(b.publicContact, 120) || null, status: "received", statusNote: null, createdAt: now(), updatedAt: now(), keyHash: hash(key), joinCode: null, history: [{ status: "received", at: now() }],
    };
    D.orgs[o.id] = o; store.save();
    res.json({ id: o.id, enquiryKey: key, status: o.status, message: "Enquiry received. Keep the reference and key: you need both to check the status and, if approved, to open your organisation console." });
  });
  app.get("/api/orgs/enquiries/:id", (req, res) => {
    const o = D.orgs[req.params.id];
    if (!o || !safeEqual(hash(req.query.key || ""), o.keyHash)) return fail(res, 404, "not_found", "No enquiry matches that reference and key.");
    res.json(orgStatusView(o));
  });

  // Organisation console (approved partners only, except reading their own status).
  function requireOrg(req, res, next) {
    const o = orgFromReq(req);
    if (!o) return fail(res, 401, "unauthorized", "Organisation reference and key required.");
    if (o.status !== "approved") return fail(res, 403, "not_approved", "This console opens once the partnership is approved. Current status: " + o.status.replace(/_/g, " ") + ".");
    req.org = o; next();
  }
  function consoleView(o) {
    const vols = Object.values(V()).filter((v) => v.orgId === o.id).map((v) => ({ volunteerId: v.volunteerId, displayName: v.displayName, languages: v.languages, categories: v.categories, availability: v.availability, affiliation: v.orgStatus, suspended: !!v.suspended, verification: verificationOf(v), active: activeFor(v.volunteerId).length }));
    const reqs = []; requests.forEach((r) => { if (r.orgId === o.id && (r.status === "pending" || r.status === "accepted")) reqs.push(Object.assign(forVolunteer(r), { assignedTo: r.assignedTo, acceptedBy: r.acceptedBy })); });
    return { organisation: Object.assign(orgPublic(o), { status: o.status, joinCode: o.joinCode }), volunteers: vols, requests: reqs };
  }
  app.get("/api/orgs/console", requireOrg, (req, res) => res.json(consoleView(req.org)));
  app.put("/api/orgs/console", requireOrg, (req, res) => {
    const o = req.org, b = req.body || {};
    if (typeof b.description === "string" && clamp(b.description, 1000)) o.description = clamp(b.description, 1000);
    if (Array.isArray(b.types)) o.types = pick(b.types, ORG_TYPES, ORG_TYPES.length);
    if (Array.isArray(b.languages)) o.languages = list(b.languages, 15);
    if (b.capacity != null) o.capacity = Math.max(0, Math.min(100000, parseInt(b.capacity, 10) || 0));
    if (typeof b.publicContact === "string") o.publicContact = clamp(b.publicContact, 120) || null;
    o.updatedAt = now(); store.save(); res.json(consoleView(o));
  });
  app.post("/api/orgs/console/volunteers/:vid", requireOrg, (req, res) => {
    const o = req.org, v = V()[req.params.vid], action = (req.body || {}).action;
    if (!v || v.orgId !== o.id) return fail(res, 404, "not_found", "That volunteer has not asked to join your organisation.");
    if (action === "approve") v.orgStatus = "approved";
    else if (action === "remove") { v.orgId = null; v.orgStatus = null; if (v.verification.byOrg === o.id) v.verification = { status: "unverified" }; }
    else if (action === "verify") { if (v.orgStatus !== "approved") return fail(res, 409, "not_affiliated", "Approve the volunteer's affiliation first."); v.verification = { status: "verified", byOrg: o.id, at: now(), note: clamp((req.body || {}).note, 200) || null }; }
    else if (action === "unverify") { if (v.verification.byOrg === o.id) v.verification = { status: "unverified" }; }
    else return fail(res, 400, "bad_action", "Unknown action.");
    store.save(); res.json(consoleView(o));
  });
  // Assign a request that was directed to this organisation to one of its volunteers. Only that volunteer then sees it;
  // they can still accept or decline.
  app.post("/api/orgs/console/requests/:id/assign", requireOrg, (req, res) => {
    const o = req.org, r = requests.get(req.params.id), vid = (req.body || {}).volunteerId || null;
    if (!r || r.orgId !== o.id) return fail(res, 404, "not_found");
    if (r.status !== "pending") return fail(res, 409, "not_pending", "Only open requests can be assigned.");
    if (vid) { const v = V()[vid]; if (!v || v.orgId !== o.id || v.orgStatus !== "approved" || v.suspended) return fail(res, 400, "bad_volunteer", "Choose an approved volunteer of your organisation."); r.declinedBy.delete(vid); }
    r.assignedTo = vid; r.updatedAt = now();
    res.json(consoleView(o));
  });

  /* ---------------------------------------------------------- administration */
  function requireAdmin(req, res, next) {
    if (!ADMIN) return fail(res, 503, "not_configured", "Administration is not configured. Set ASSIST_ADMIN_TOKEN on the server.");
    if (!safeEqual(req.get("X-Admin-Token") || "", ADMIN)) return fail(res, 401, "unauthorized", "Administrator token required.");
    next();
  }
  app.get("/api/assist/admin/overview", requireAdmin, (req, res) => {
    res.json({
      volunteers: Object.values(V()).map((v) => Object.assign(selfView(v), { createdAt: v.createdAt, verificationRequestNote: (v.verification || {}).note || null, openReports: v.reports || 0 })),
      reports: Object.values(D.reports).sort((a, b) => b.at - a.at),
      organisations: Object.values(D.orgs).map((o) => Object.assign(orgPublic(o), { status: o.status, statusNote: o.statusNote, contactName: o.contactName, contactEmail: o.contactEmail, createdAt: o.createdAt, history: o.history })),
      openRequests: [...requests.values()].filter((r) => r.status === "pending").length,
    });
  });
  app.post("/api/assist/admin/volunteers/:vid", requireAdmin, (req, res) => {
    const v = V()[req.params.vid], b = req.body || {};
    if (!v) return fail(res, 404, "not_found");
    if (b.action === "verify") v.verification = { status: "verified", byOrg: null, at: now(), note: clamp(b.note, 200) || null };
    else if (b.action === "reject") v.verification = { status: "rejected", at: now(), note: clamp(b.note, 200) || null };
    else if (b.action === "suspend") { v.suspended = true; v.availability = "offline"; activeFor(v.volunteerId).forEach((r) => requeue(r, "The volunteer is unavailable. Your request is open again.")); }
    else if (b.action === "unsuspend") { v.suspended = false; v.reports = 0; Object.values(D.reports).forEach((r) => { if (r.kind === "volunteer" && r.target === v.volunteerId && r.status === "open") r.status = "reviewed"; }); }
    else return fail(res, 400, "bad_action", "Unknown action.");
    store.save(); res.json(selfView(v));
  });
  app.post("/api/assist/admin/reports/:id", requireAdmin, (req, res) => {
    const r = D.reports[req.params.id], s = (req.body || {}).status;
    if (!r) return fail(res, 404, "not_found");
    if (["reviewed", "dismissed", "actioned"].indexOf(s) < 0) return fail(res, 400, "bad_status");
    r.status = s; r.reviewedAt = now();
    if (r.kind === "volunteer" && V()[r.target]) V()[r.target].reports = Object.values(D.reports).filter((x) => x.kind === "volunteer" && x.target === r.target && x.status === "open").length;
    store.save(); res.json({ ok: true, report: r });
  });
  app.post("/api/orgs/admin/:id", requireAdmin, (req, res) => {
    const o = D.orgs[req.params.id], b = req.body || {};
    if (!o) return fail(res, 404, "not_found");
    if (ORG_STATUS.indexOf(b.status) < 0 || b.status === "received") return fail(res, 400, "bad_status", "Unknown partnership status.");
    o.status = b.status; o.statusNote = clamp(b.note, 300) || null; o.updatedAt = now();
    if (o.status === "approved" && !o.joinCode) o.joinCode = crypto.randomBytes(6).toString("base64url").replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase().padEnd(8, "X");
    if (o.status !== "approved") { requests.forEach((r) => { if (r.orgId === o.id && r.status === "pending") { r.orgId = null; r.assignedTo = null; r.note = "The organisation you chose is not taking requests right now. Your request is open to all volunteers."; } }); }
    o.history = (o.history || []).concat([{ status: o.status, at: now(), note: o.statusNote }]).slice(-30);
    store.save(); res.json(Object.assign(orgStatusView(o), { joinCode: o.joinCode }));
  });

  /* ------------------------------------------------------------------ cleanup */
  setInterval(() => {
    const n = now();
    requests.forEach((r, id) => { if (n > r.createdAt + TTL) { closeChat(r); requests.delete(id); } });
    let changed = false;
    Object.values(V()).forEach((v) => {
      // Unregistered identities (opened the volunteer tab, never registered) go after a day; registered ones after 180 idle days.
      if (n > v.lastSeen + (v.registered ? 180 : 1) * 24 * 60 * 60 * 1000) { delete V()[v.volunteerId]; changed = true; }
    });
    if (changed) store.save();
  }, 30 * 1000).unref();

  return {
    counts: () => ({ requests: requests.size, volunteers: Object.keys(V()).length, organisations: Object.keys(D.orgs).length }),
    store,
  };
};
