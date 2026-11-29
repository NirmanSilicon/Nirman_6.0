/*
 * SANGAM named profiles.
 *
 * The Access profile (window.Sangam.profile, stored under "sangam.v2") stays the single live set of preferences that
 * every feature reads. This module adds NAMED copies of it on this device, so one device can hold several people's
 * settings (a family tablet, a clinic desk, or the two people in a face-to-face conversation) and switch between them.
 *
 *   sangam.profiles = { active: "<id>", list: [ { id, name, prefs: { ...the same fields as the Access profile } } ] }
 *
 * No medical or disability information is collected: a profile holds only communication preferences and a display
 * name the person chooses. Everything stays on this device (Your data -> export / delete covers it).
 *
 * Interface for other modules (MODEMESH uses these):
 *   SangamProfiles.list()            [{ id, name, active }]
 *   SangamProfiles.get(id)           a copy of that profile's preferences, or null
 *   SangamProfiles.delivery(id)      only what is needed to deliver a message to that person (outputs, voice, haptics)
 *   SangamProfiles.update(id, patch) change a stored profile (the active one is changed live)
 *   SangamProfiles.activeId()
 */
(function () {
  "use strict";
  var SG = window.Sangam || {};
  var $ = SG.$, esc = SG.esc;
  if (!SG.profile) return;
  var KEY = "sangam.profiles", MAX = 12;
  var DELIVERY_KEYS = ["outm", "inm", "rate", "lang", "voice", "autoRead", "hapOn", "hapOff", "hapScale", "hapPreset", "hapCustom", "brDevice", "brSend", "displayName", "turnSound", "scale", "hc"];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid() { return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function snapshot() { var p = clone(SG.profile); return p; }
  function load() {
    var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
    if (!d || !Array.isArray(d.list) || !d.list.length) d = { active: null, list: [] };
    d.list = d.list.filter(function (x) { return x && x.id && typeof x.name === "string" && x.prefs && typeof x.prefs === "object"; }).slice(0, MAX);
    if (!d.list.length) { var first = { id: uid(), name: (SG.profile.displayName || "").trim() || "My profile", prefs: snapshot() }; d.list.push(first); d.active = first.id; }
    if (!d.list.some(function (x) { return x.id === d.active; })) d.active = d.list[0].id;
    return d;
  }
  var D = load();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* storage blocked: still works for this visit */ } }
  persist();
  function rec(id) { return D.list.filter(function (x) { return x.id === id; })[0] || null; }
  function activeRec() { return rec(D.active); }

  // Keep the active named profile in step with every change made anywhere in the app.
  var syncing = false;
  window.addEventListener("sangam:profile", function () { if (syncing) return; var r = activeRec(); if (r) { r.prefs = snapshot(); persist(); draw(); } });

  // Load a named profile into the live Access profile (mutating it in place, because every module holds that object).
  function activate(id) {
    var r = rec(id); if (!r) return false;
    var cur = activeRec(); if (cur) cur.prefs = snapshot();
    var P = SG.profile, base = SG.defaults ? SG.defaults() : {};
    syncing = true;
    try {
      Object.keys(P).forEach(function (k) { delete P[k]; });
      Object.assign(P, base, clone(r.prefs));
      D.active = id; persist();
      SG.save(); if (SG.applyProfile) SG.applyProfile();
    } finally { syncing = false; }
    try { window.dispatchEvent(new CustomEvent("sangam:profile-switched", { detail: { id: id, name: r.name } })); } catch (e) {}
    draw();
    return true;
  }
  function create(name, fromCurrent) {
    if (D.list.length >= MAX) return null;
    var prefs = fromCurrent ? snapshot() : (SG.defaults ? SG.defaults() : snapshot());
    prefs.displayName = name;
    var r = { id: uid(), name: name, prefs: prefs }; D.list.push(r); persist(); return r;
  }
  function remove(id) {
    if (D.list.length <= 1) return false;
    D.list = D.list.filter(function (x) { return x.id !== id; });
    if (D.active === id) { D.active = null; activate(D.list[0].id); }
    persist(); return true;
  }
  function update(id, patch) {
    var r = rec(id); if (!r) return false;
    if (id === D.active) { Object.assign(SG.profile, clone(patch)); SG.save(); if (SG.applyProfile) SG.applyProfile(); }
    else { Object.assign(r.prefs, clone(patch)); persist(); }
    return true;
  }

  window.SangamProfiles = {
    list: function () { return D.list.map(function (x) { return { id: x.id, name: x.name, active: x.id === D.active }; }); },
    activeId: function () { return D.active; },
    get: function (id) { var r = rec(id); if (!r) return null; return clone(id === D.active ? SG.profile : r.prefs); },
    delivery: function (id) {
      var p = this.get(id); if (!p) return null; var out = {};
      DELIVERY_KEYS.forEach(function (k) { if (p[k] !== undefined) out[k] = clone(p[k]); });
      out.name = rec(id).name; return out;
    },
    update: update, activate: activate, create: create, remove: remove
  };

  /* ------------------------------------------------------------------ UI in the Access profile panel */
  var panel = document.querySelector('.panel[data-p="profile"]'); if (!panel) return;
  var box = document.createElement("div");
  box.className = "pbox wide prof-box"; box.id = "profilesCard";
  box.innerHTML =
    '<h3 class="pbox-h" id="profH">Profiles on this device</h3>' +
    '<p class="note">Keep separate settings for different people who use this device, or for different situations. Switching changes every setting below at once. Profiles hold communication preferences only, never medical or disability information, and never leave this device.</p>' +
    '<div class="row prof-row"><label for="profSel">Active profile</label><select id="profSel" aria-describedby="profStatus"></select></div>' +
    '<div class="row prof-row"><label for="profDisplay">Display name <span class="opt">(shown to people you chat with)</span></label><input id="profDisplay" type="text" maxlength="60" autocomplete="nickname"></div>' +
    '<div class="row"><button class="btn btn-sm" id="profNew" type="button">New profile</button><button class="btn btn-sm" id="profCopy" type="button">Duplicate</button><button class="btn btn-sm" id="profRename" type="button">Rename</button><button class="btn btn-sm" id="profDelete" type="button">Delete</button></div>' +
    '<div class="prof-form" id="profForm" hidden><label for="profName" id="profNameLbl">Profile name</label><div class="row"><input id="profName" type="text" maxlength="40" autocomplete="off"><button class="btn btn-fill btn-sm" id="profOk" type="button">Save</button><button class="btn btn-sm" id="profCancel" type="button">Cancel</button></div></div>' +
    '<p class="note" id="profStatus" role="status"></p>';
  var head = panel.querySelector(".p-head");
  head.parentNode.insertBefore(box, head.nextSibling);

  var formMode = null, armedDelete = null, armT = 0;
  function status(t) { $("#profStatus").textContent = t || ""; }
  function draw() {
    var sel = $("#profSel"); if (!sel) return;
    sel.innerHTML = D.list.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.name) + "</option>"; }).join("");
    sel.value = D.active;
    $("#profDisplay").value = SG.profile.displayName || "";
    $("#profDelete").disabled = D.list.length <= 1;
    $("#profNew").disabled = $("#profCopy").disabled = D.list.length >= MAX;
  }
  function openForm(mode) {
    formMode = mode; $("#profForm").hidden = false;
    $("#profNameLbl").textContent = mode === "rename" ? "New name for this profile" : mode === "copy" ? "Name for the copy" : "Name for the new profile";
    $("#profName").value = mode === "rename" ? activeRec().name : ""; $("#profName").focus();
  }
  function closeForm() { formMode = null; $("#profForm").hidden = true; }
  $("#profSel").addEventListener("change", function () { if (activate(this.value)) status("Switched to " + activeRec().name + ". Every setting on this page now follows this profile."); });
  $("#profDisplay").addEventListener("input", function () { SG.profile.displayName = this.value.slice(0, 60); SG.save(); });
  $("#profNew").addEventListener("click", function () { openForm("new"); });
  $("#profCopy").addEventListener("click", function () { openForm("copy"); });
  $("#profRename").addEventListener("click", function () { openForm("rename"); });
  $("#profCancel").addEventListener("click", function () { closeForm(); $("#profRename").focus(); });
  $("#profName").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); $("#profOk").click(); } if (e.key === "Escape") { e.preventDefault(); closeForm(); } });
  $("#profOk").addEventListener("click", function () {
    var name = $("#profName").value.trim().slice(0, 40);
    if (!name) { status("Type a name first."); $("#profName").focus(); return; }
    if (D.list.some(function (x) { return x.name.toLowerCase() === name.toLowerCase() && (formMode !== "rename" || x.id !== D.active); })) { status("A profile with that name already exists."); return; }
    if (formMode === "rename") { activeRec().name = name; persist(); draw(); status("Renamed to " + name + "."); }
    else { var r = create(name, formMode === "copy"); if (!r) { status("This device already has the most profiles allowed (" + MAX + ")."); return; } activate(r.id); status("Created and switched to " + name + (formMode === "copy" ? ", a copy of your previous settings." : ", starting from the default settings.")); }
    closeForm(); $("#profSel").focus();
  });
  $("#profDelete").addEventListener("click", function () {
    var r = activeRec(); if (!r || D.list.length <= 1) return;
    if (armedDelete !== r.id) {
      armedDelete = r.id; this.textContent = "Press again to delete " + r.name;
      status("Deleting removes the profile " + r.name + " from this device. Press the button again within 8 seconds to confirm.");
      var btn = this; clearTimeout(armT); armT = setTimeout(function () { armedDelete = null; btn.textContent = "Delete"; status("Not deleted."); }, 8000);
      return;
    }
    clearTimeout(armT); armedDelete = null; this.textContent = "Delete";
    var name = r.name; remove(r.id); status("Deleted " + name + ". Now using " + activeRec().name + ".");
  });
  draw();
})();
