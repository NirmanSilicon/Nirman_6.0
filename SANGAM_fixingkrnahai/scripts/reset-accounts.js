/*
 * Delete every SANGAM account (users, sign-in sessions, reset/verify tokens, connections, notifications, interpreter data,
 * learning progress) by removing the accounts data file. Volunteer/organisation data (data/sangam-assist.json) is untouched.
 *
 *   node scripts/reset-accounts.js          show what would be deleted
 *   node scripts/reset-accounts.js --yes    delete it
 *
 * Stop the server first: it keeps accounts in memory and would write them straight back to the file.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const http = require("http");

const file = process.env.DATA_FILE || path.join(__dirname, "..", "data", "sangam-data.json");
const port = parseInt(process.env.PORT, 10) || 8080;
const yes = process.argv.includes("--yes");

function serverIsUp() {
  return new Promise((resolve) => {
    const r = http.get({ host: "127.0.0.1", port, path: "/api/health", timeout: 1500 }, (res) => { res.resume(); resolve(res.statusCode === 200); });
    r.on("error", () => resolve(false)); r.on("timeout", () => { r.destroy(); resolve(false); });
  });
}

(async () => {
  if (!fs.existsSync(file)) { console.log("No accounts file at " + file + " - nothing to delete."); return; }
  let n = "an unreadable number of";
  try { n = Object.keys(JSON.parse(fs.readFileSync(file, "utf8")).users || {}).length; } catch (e) { /* corrupt file: still deletable */ }
  console.log(n + " account(s) in " + file);
  if (await serverIsUp()) { console.error("A SANGAM server is running on port " + port + ". Stop it first (close the Run Sangam window), then run this again."); process.exit(1); }
  if (!yes) { console.log("Dry run. Add --yes to delete them."); return; }
  fs.rmSync(file, { force: true });
  fs.rmSync(file + ".tmp", { force: true });
  console.log("Deleted. The next server start begins with no accounts.");
})();
