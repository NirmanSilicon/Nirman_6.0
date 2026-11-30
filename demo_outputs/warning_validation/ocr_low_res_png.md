# DocuReady Pre-Flight Audit Report

**Packet ID:** `pkt-ocr_low_res_png`  
**Scheme:** Single Document Check  
**Effective Date:** 2026-11-29  
**Readiness Score:** **60/100**  
**Overall Status:** `NEEDS_CHECKS`  

---

## Findings Summary

| Status | Count |
|---|---|
| **FAIL** | 0 |
| **WARN** | 0 |
| **REVIEW** | 3 |
| **PASS** | 0 |
| **MISSING** | 0 |
| **NOT_APPLICABLE** | 0 |

## Detailed Rule Evaluations

### Mandatory Field Completeness (`RULE-FLD-01`)
- **Status:** `REVIEW` | **Severity:** CRITICAL
- **Field:** `APPLICANT_NAME`
- **Documents Involved:** MARKSHEET
- **Explanation:** Mandatory field '[REDACTED]' is missing or unextracted in MARKSHEET.
- **Remediation:** Ensure that applicant_name is clearly visible and legible on MARKSHEET.

### Mandatory Field Completeness (`RULE-FLD-01`)
- **Status:** `REVIEW` | **Severity:** CRITICAL
- **Field:** `DOB`
- **Documents Involved:** MARKSHEET
- **Explanation:** Mandatory field '[REDACTED]' is missing or unextracted in MARKSHEET.
- **Remediation:** Ensure that dob is clearly visible and legible on MARKSHEET.

### Academic Cutoff Compliance (`RULE-MRK-PASS`)
- **Status:** `REVIEW` | **Severity:** INFO
- **Field:** `MERIT_PERCENTAGE`
- **Documents Involved:** MARKSHEET
- **Explanation:** Aggregate marks (81.0%) satisfies the minimum cutoff (50.0%).
- **Remediation:** No action required.
