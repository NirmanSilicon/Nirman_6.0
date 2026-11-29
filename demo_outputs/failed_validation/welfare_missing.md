# DocuReady Pre-Flight Audit Report

**Packet ID:** `pkt-welfare_missing`  
**Scheme:** Odisha Post-Matric Scholarship (SC/ST/OBC)  
**Effective Date:** 2026-11-29  
**Readiness Score:** **20/100**  
**Overall Status:** `NOT_READY`  

---

## Findings Summary

| Status | Count |
|---|---|
| **FAIL** | 0 |
| **WARN** | 0 |
| **REVIEW** | 1 |
| **PASS** | 4 |
| **MISSING** | 2 |
| **NOT_APPLICABLE** | 0 |

## Detailed Rule Evaluations

### Mandatory Document Completeness (`RULE-DOC-01`)
- **Status:** `MISSING` | **Severity:** FATAL
- **Field:** `MANDATORY_DOCUMENT`
- **Documents Involved:** INCOME_CERT
- **Explanation:** Mandatory document 'INCOME_CERT' is missing from the application packet.
- **Remediation:** Obtain and upload a valid INCOME_CERT before portal submission.

### Mandatory Document Completeness (`RULE-DOC-01`)
- **Status:** `MISSING` | **Severity:** FATAL
- **Field:** `MANDATORY_DOCUMENT`
- **Documents Involved:** CASTE_CERT
- **Explanation:** Mandatory document 'CASTE_CERT' is missing from the application packet.
- **Remediation:** Obtain and upload a valid CASTE_CERT before portal submission.

### Document Slot Verification (`RULE-SLOT-01`)
- **Status:** `REVIEW` | **Severity:** REVIEW
- **Field:** `DOCUMENT_SLOT`
- **Documents Involved:** APPLICATION_FORM
- **Explanation:** Slot verification uncertain: Document in slot 'APPLICATION_FORM' cannot be verified as Scheme Application Form: Corroborating terms (4) present but authoritative primary title anchors are missing; supporting terms alone cannot establish document identity (supporting terms found: ['[REDACTED]', '[REDACTED]', '[REDACTED]']).
- **Remediation:** Ensure an authoritative, legible Scheme Application Form with clear title headers is uploaded.

### Cross-Document Applicant Name Consistency (`RULE-NAME-PASS`)
- **Status:** `PASS` | **Severity:** INFO
- **Field:** `APPLICANT_NAME`
- **Documents Involved:** RESIDENCE_CERT, MARKSHEET, BANK_PASSBOOK
- **Explanation:** Applicant name matches consistently across all verified documents.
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
- **Explanation:** Aggregate marks (74.5%) satisfies the minimum cutoff (50.0%).
- **Remediation:** No action required.
