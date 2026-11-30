import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { t, SUPPORTED_LANGUAGES } from "../src/renderer/utils/i18n.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("Workstream H+I: Packaging & Localization Config", () => {
  it("configures Squirrel.Windows Setup.exe and portable ZIP in forge.config.ts", () => {
    const forgePath = path.resolve(__dirname, "../forge.config.ts");
    const content = fs.readFileSync(forgePath, "utf8");
    assert.ok(content.includes("MakerSquirrel"));
    assert.ok(content.includes("MakerZIP"));
    assert.ok(content.includes("setupExe"));
    assert.ok(content.includes("DocuReady.exe"));
  });

  it("provides English, Hindi, and Odia translations with safe fallback", () => {
    const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
    assert.deepEqual(codes, ["en", "hi", "or"]);
    assert.equal(t("mode.single_document", "en"), "Single Document Check");
    assert.notEqual(t("mode.single_document", "hi"), "mode.single_document");
    assert.notEqual(t("mode.single_document", "or"), "mode.single_document");
    assert.equal(t("nonexistent.key", "hi"), "nonexistent.key");
  });
});
