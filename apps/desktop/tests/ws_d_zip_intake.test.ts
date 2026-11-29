import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  validateZipEntryPath,
  MAX_ZIP_ENTRIES,
  MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES,
  ALLOWED_INTAKE_EXTENSIONS,
} from "../src/main/security.ts";

describe("Workstream D: ZIP & Intake Security", () => {
  it("rejects path traversal and absolute paths in ZIP entries", () => {
    assert.equal(validateZipEntryPath("../evil.pdf").valid, false);
    assert.equal(validateZipEntryPath("docs/../../etc/passwd").valid, false);
    assert.equal(validateZipEntryPath("/etc/passwd").valid, false);
    assert.equal(validateZipEntryPath("C:\\Windows\\system32\\cmd.exe").valid, false);
  });

  it("accepts safe relative PDF/image ZIP entries and checks allowed extensions", () => {
    assert.equal(validateZipEntryPath("applicant/aadhaar.pdf").valid, true);
    assert.equal(validateZipEntryPath("income_cert.png").valid, true);
    assert.equal(ALLOWED_INTAKE_EXTENSIONS.has(".exe"), false);
    assert.equal(ALLOWED_INTAKE_EXTENSIONS.has(".js"), false);
  });

  it("enforces bounded ZIP limits", () => {
    assert.ok(MAX_ZIP_ENTRIES > 0);
    assert.ok(MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES > 0);
    assert.equal(ALLOWED_INTAKE_EXTENSIONS.has(".pdf"), true);
    assert.equal(ALLOWED_INTAKE_EXTENSIONS.has(".exe"), false);
  });
});
