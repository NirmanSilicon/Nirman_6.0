import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { EvidenceProvenanceDTO, RedactedFinding } from "../src/shared/types.ts";

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".tsx")) {
      const source = fs.readFileSync(new URL(url), "utf8");
      const transpiled = ts.transpileModule(source, {
        fileName: url,
        compilerOptions: {
          target: ts.ScriptTarget.ES2022,
          module: ts.ModuleKind.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
          esModuleInterop: true
        }
      });
      return {
        format: "module",
        shortCircuit: true,
        source: transpiled.outputText
      };
    }
    return nextLoad(url, context);
  }
});

const {
  EvidenceExplorerPanel,
  canInspectEvidenceRegion,
  clampEvidenceIndex,
  findMatchingCorrection,
  formatBoundingBox,
  formatConfidence,
  formatExtractionMethod,
  getProvenanceUnavailableReason,
  isValidPageNumber
} = await import("../src/renderer/components/EvidenceExplorerPanel.tsx");

function makeBaseFinding(overrides: Partial<RedactedFinding> = {}): RedactedFinding {
  return {
    rule_id: "RULE-NAME-01",
    rule_name: "Applicant Name Verification",
    status: "WARN",
    severity: "WARNING",
    penalty: 10,
    field: "APPLICANT_NAME",
    documents_involved: ["APPLICATION_FORM", "INCOME_CERT"],
    message: "Initials differ slightly across documents.",
    match_grade: "FUZZY",
    reason_code: "NAME_INITIAL_MISMATCH",
    evidence: [],
    ...overrides
  };
}

function makeEvidence(overrides: Partial<EvidenceProvenanceDTO> = {}): EvidenceProvenanceDTO {
  return {
    document_type: "INCOME_CERT",
    file_name: "income_cert.pdf",
    page_number: 2,
    bounding_box: [42, 118.5, 290, 144],
    raw_snippet: "R. K. SHARMA",
    extracted_field: "applicant_name",
    extraction_method: "TESSERACT_OCR",
    ocr_confidence: 0.914,
    ...overrides
  };
}

describe("EvidenceExplorerPanel provenance helpers", () => {
  it("validates page numbers strictly as positive integers", () => {
    assert.equal(isValidPageNumber(1), true);
    assert.equal(isValidPageNumber(4), true);
    assert.equal(isValidPageNumber(0), false);
    assert.equal(isValidPageNumber(-1), false);
    assert.equal(isValidPageNumber(1.5), false);
    assert.equal(isValidPageNumber(null), false);
    assert.equal(isValidPageNumber(undefined), false);
    assert.equal(isValidPageNumber(Number.NaN), false);
  });

  it("formats bounding boxes, confidence, and extraction methods cleanly", () => {
    assert.equal(formatBoundingBox([42, 118.5, 290, 144]), "[42, 118.5, 290, 144]");
    assert.equal(formatBoundingBox(null), "Coordinates unavailable");
    assert.equal(formatBoundingBox([10, Number.NaN, 20, 30]), "Coordinates unavailable");

    assert.equal(formatConfidence(0.914), "91%");
    assert.equal(formatConfidence(87.6), "88%");
    assert.equal(formatConfidence(null), "Not reported");
    assert.equal(formatConfidence(Number.POSITIVE_INFINITY), "Not reported");

    assert.equal(formatExtractionMethod("TESSERACT_OCR"), "Tesseract OCR");
    assert.equal(formatExtractionMethod("NATIVE_VECTOR"), "Native Vector Text");
    assert.equal(formatExtractionMethod("NONE"), "Unlocated");
    assert.equal(formatExtractionMethod(undefined), "Unknown");
  });

  it("requires both valid positive page_number and valid bounding_box to inspect region", () => {
    assert.equal(canInspectEvidenceRegion(makeEvidence()), true);
    assert.equal(canInspectEvidenceRegion(makeEvidence({ page_number: 0 })), false);
    assert.equal(canInspectEvidenceRegion(makeEvidence({ page_number: null })), false);
    assert.equal(canInspectEvidenceRegion(makeEvidence({ bounding_box: null })), false);
    assert.equal(
      canInspectEvidenceRegion(makeEvidence({ bounding_box: [10, Number.NaN, 30, 40] })),
      false
    );
    assert.equal(canInspectEvidenceRegion(null), false);

    assert.equal(
      getProvenanceUnavailableReason(makeEvidence({ page_number: null, bounding_box: null })),
      "Page location and region coordinates unavailable"
    );
    assert.equal(
      getProvenanceUnavailableReason(makeEvidence({ page_number: 0 })),
      "Page location unavailable"
    );
    assert.equal(
      getProvenanceUnavailableReason(makeEvidence({ bounding_box: null })),
      "Region coordinates unavailable"
    );
  });

  it("clamps evidence indices safely and resolves latest matching human correction", () => {
    assert.equal(clampEvidenceIndex(0, 0), 0);
    assert.equal(clampEvidenceIndex(3, 0), 0);
    assert.equal(clampEvidenceIndex(-2, 3), 0);
    assert.equal(clampEvidenceIndex(5, 3), 2);
    assert.equal(clampEvidenceIndex(1, 3), 1);

    const latest = findMatchingCorrection(
      [
        {
          doc_type: "income_cert",
          field_name: "applicant_name",
          original_ocr_value: "R. K. SHARMA",
          corrected_value: "RAMESH K SHARMA",
          timestamp: "2026-01-01T10:00:00Z"
        },
        {
          doc_type: "INCOME_CERT",
          field_name: "APPLICANT_NAME",
          original_ocr_value: "R. K. SHARMA",
          corrected_value: "RAMESH KUMAR SHARMA",
          timestamp: "2026-01-02T10:00:00Z"
        }
      ],
      "INCOME_CERT",
      "applicant_name"
    );
    assert.equal(latest?.corrected_value, "RAMESH KUMAR SHARMA");
  });
});

describe("EvidenceExplorerPanel rendering states", () => {
  it("renders empty selection state when finding is null", () => {
    const html = renderToStaticMarkup(
      React.createElement(EvidenceExplorerPanel, { finding: null })
    );
    assert.ok(html.includes('data-testid="evidence-explorer-empty-selection"'));
    assert.ok(html.includes("No finding selected"));
  });

  it("shows empty provenance message with zero fake clickable links when finding.evidence is empty", () => {
    const html = renderToStaticMarkup(
      React.createElement(EvidenceExplorerPanel, {
        finding: makeBaseFinding({ evidence: [] }),
        onInspectEvidence: () => {}
      })
    );
    assert.ok(html.includes('data-testid="evidence-empty-provenance"'));
    assert.ok(html.includes("No region provenance recorded for this finding"));
    assert.equal(html.includes("<a "), false);
    assert.equal(html.includes('data-testid="inspect-region-btn"'), false);
    assert.equal(html.includes("Jump to page"), false);
  });

  it("omits Jump to page / Inspect region button when coordinates or page number are invalid", () => {
    const invalidBBoxHtml = renderToStaticMarkup(
      React.createElement(EvidenceExplorerPanel, {
        finding: makeBaseFinding({
          evidence: [makeEvidence({ page_number: 2, bounding_box: null })]
        }),
        onInspectEvidence: () => {}
      })
    );
    assert.equal(invalidBBoxHtml.includes('data-testid="inspect-region-btn"'), false);
    assert.ok(invalidBBoxHtml.includes("Coordinates unavailable"));
    assert.ok(invalidBBoxHtml.includes("Region coordinates unavailable"));

    const invalidPageHtml = renderToStaticMarkup(
      React.createElement(EvidenceExplorerPanel, {
        finding: makeBaseFinding({
          evidence: [makeEvidence({ page_number: 0, bounding_box: [10, 20, 30, 40] })]
        }),
        onInspectEvidence: () => {}
      })
    );
    assert.equal(invalidPageHtml.includes('data-testid="inspect-region-btn"'), false);
    assert.ok(invalidPageHtml.includes("Page unavailable"));
    assert.ok(invalidPageHtml.includes("Page location unavailable"));
  });

  it("renders Jump to page / Inspect region and separates OCR snippet, rule status, and human correction", () => {
    const html = renderToStaticMarkup(
      React.createElement(EvidenceExplorerPanel, {
        finding: makeBaseFinding({
          evidence: [makeEvidence()]
        }),
        corrections: [
          {
            doc_type: "INCOME_CERT",
            field_name: "applicant_name",
            original_ocr_value: "R. K. SHARMA",
            corrected_value: "RAMESH KUMAR SHARMA",
            timestamp: "2026-01-02T10:00:00Z"
          }
        ],
        onInspectEvidence: () => {},
        onCorrectField: () => {}
      })
    );

    assert.ok(html.includes('data-testid="inspect-region-btn"'));
    assert.ok(html.includes("Jump to page 2 · Inspect region"));
    assert.ok(html.includes('data-testid="evidence-ocr-snippet"'));
    assert.ok(html.includes("R. K. SHARMA"));
    assert.ok(html.includes('data-testid="evidence-rule-status"'));
    assert.ok(html.includes("Match: FUZZY"));
    assert.ok(html.includes("Reason: NAME_INITIAL_MISMATCH"));
    assert.ok(html.includes('data-testid="evidence-human-correction"'));
    assert.ok(html.includes("RAMESH KUMAR SHARMA"));
    // Single evidence item must not display "Evidence 1 of 1" pagination
    assert.equal(html.includes('data-testid="evidence-pagination-controls"'), false);
  });

  it("renders Evidence X of Y navigation when > 1 evidence items exist and finding navigation when provided", () => {
    const html = renderToStaticMarkup(
      React.createElement(EvidenceExplorerPanel, {
        finding: makeBaseFinding({
          evidence: [
            makeEvidence({ document_type: "APPLICATION_FORM", page_number: 1 }),
            makeEvidence({ document_type: "INCOME_CERT", page_number: 2 })
          ]
        }),
        onInspectEvidence: () => {},
        onPrevFinding: () => {},
        onNextFinding: () => {},
        findingIndex: 0,
        totalFindings: 3
      })
    );

    assert.ok(html.includes('data-testid="finding-navigation-bar"'));
    assert.ok(html.includes("Finding 1 of 3"));
    assert.ok(html.includes('data-testid="prev-finding-btn"'));
    assert.ok(html.includes('data-testid="next-finding-btn"'));

    assert.ok(html.includes('data-testid="evidence-pagination-controls"'));
    assert.ok(html.includes("Evidence 1 of 2"));
    assert.ok(html.includes('data-testid="prev-evidence-btn"'));
    assert.ok(html.includes('data-testid="next-evidence-btn"'));
    assert.ok(html.includes("APPLICATION_FORM"));
  });
});
