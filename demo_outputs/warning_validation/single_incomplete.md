# DocuReady Pre-Flight Audit Report

**Packet ID:** `pkt-single_incomplete`  
**Scheme:** Single Document Check  
**Effective Date:** 2026-11-29  
**Readiness Score:** **70/100**  
**Overall Status:** `NEEDS_CHECKS`  

---

## Findings Summary

| Status | Count |
|---|---|
| **FAIL** | 0 |
| **WARN** | 0 |
| **REVIEW** | 2 |
| **PASS** | 0 |
| **MISSING** | 0 |
| **NOT_APPLICABLE** | 0 |

## Detailed Rule Evaluations

### Mandatory Field Completeness (Evidence Inconclusive) (`RULE-FLD-01`)
- **Status:** `REVIEW` | **Severity:** REVIEW
- **Field:** `ISSUE_DATE`
- **Documents Involved:** INCOME_CERT
- **Explanation:** [SAFETY INTERCEPT: Statutory FAIL downgraded to REVIEW because supporting evidence is uncertain: INCOME_CERT.annual_income has evidence state '[REDACTED]' (calibrated conf: 75.0%). Direct applicant rejection is legally impermissible on unconfirmed evidence.] Mandatory field '[REDACTED]' is missing or unextracted in INCOME_CERT.
- **Remediation:** Inspect original document scan manually. Ensure that issue_date is clearly visible and legible on INCOME_CERT.

### Income Extraction (`RULE-INC-03`)
- **Status:** `REVIEW` | **Severity:** CRITICAL
- **Field:** `INCOME_VALUE`
- **Documents Involved:** INCOME_CERT
- **Explanation:** Could not parse valid numerical income from Income Certificate ('[REDACTED]').
- **Remediation:** Verify income figure on certificate is not smudged or obscured.
