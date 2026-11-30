# DocuReady Pre-Flight Audit Report

**Packet ID:** `pkt-welfare_complete`  
**Scheme:** Odisha Post-Matric Scholarship (SC/ST/OBC)  
**Effective Date:** 2026-11-29  
**Readiness Score:** **100/100**  
**Overall Status:** `NO_ISSUES_FOUND`  

---

## Findings Summary

| Status | Count |
|---|---|
| **FAIL** | 0 |
| **WARN** | 0 |
| **REVIEW** | 0 |
| **PASS** | 8 |
| **MISSING** | 0 |
| **NOT_APPLICABLE** | 0 |

## Detailed Rule Evaluations

### Cross-Document Applicant Name Consistency (`RULE-NAME-PASS`)
- **Status:** `PASS` | **Severity:** INFO
- **Field:** `APPLICANT_NAME`
- **Documents Involved:** APPLICATION_FORM, INCOME_CERT, CASTE_CERT, RESIDENCE_CERT, MARKSHEET, BANK_PASSBOOK
- **Explanation:** Applicant name matches consistently across all verified documents.
- **Remediation:** No action required.

### Date of Birth Consistency (`RULE-DOB-PASS`)
- **Status:** `PASS` | **Severity:** INFO
- **Field:** `DATE_OF_BIRTH`
- **Documents Involved:** APPLICATION_FORM, MARKSHEET
- **Explanation:** Date of Birth matches consistently (2004-05-14).
- **Remediation:** No action required.

### Statutory Income Ceiling Compliance (`RULE-INC-CEIL-PASS`)
- **Status:** `PASS` | **Severity:** INFO
- **Field:** `INCOME_CEILING`
- **Documents Involved:** INCOME_CERT
- **Explanation:** Certified annual income ₹[REDACTED] is within statutory ceiling (₹[REDACTED]).
- **Remediation:** No action required.

### Income Consistency (Declared vs Certified) (`RULE-INC-MATCH-PASS`)
- **Status:** `PASS` | **Severity:** INFO
- **Field:** `INCOME_MATCH`
- **Documents Involved:** INCOME_CERT, APPLICATION_FORM
- **Explanation:** Declared income (₹[REDACTED]) matches certified income exactly.
- **Remediation:** No action required.

### Income Certificate Statutory Validity Period (`RULE-EXP-PASS`)
- **Status:** `PASS` | **Severity:** INFO
- **Field:** `CERTIFICATE_VALIDITY`
- **Documents Involved:** INCOME_CERT
- **Explanation:** Income Certificate is valid (issued 2026-09-15, age 0.2 years <= 3 years).
- **Remediation:** No action required.

### Bank IFSC Code Format (`RULE-BNK-IFSC-PASS`)
- **Status:** `PASS` | **Severity:** INFO
- **Field:** `IFSC_FORMAT`
- **Documents Involved:** BANK_PASSBOOK
- **Explanation:** Bank IFSC code '[REDACTED]' is valid per RBI standard.
- **Remediation:** No action required.

### State Domicile Requirement (`RULE-DOM-PASS`)
- **Status:** `PASS` | **Severity:** INFO
- **Field:** `DOMICILE_STATE`
- **Documents Involved:** RESIDENCE_CERT
- **Explanation:** Applicant residence state '[REDACTED]' matches scheme requirements.
- **Remediation:** No action required.

### Academic Cutoff Compliance (`RULE-MRK-PASS`)
- **Status:** `PASS` | **Severity:** INFO
- **Field:** `MERIT_PERCENTAGE`
- **Documents Involved:** MARKSHEET
- **Explanation:** Aggregate marks (81.0%) satisfies the minimum cutoff (50.0%).
- **Remediation:** No action required.
