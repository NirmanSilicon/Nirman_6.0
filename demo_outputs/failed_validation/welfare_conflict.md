# DocuReady Pre-Flight Audit Report

**Packet ID:** `pkt-welfare_conflict`  
**Scheme:** Odisha Post-Matric Scholarship (SC/ST/OBC)  
**Effective Date:** 2026-11-29  
**Readiness Score:** **0/100**  
**Overall Status:** `NOT_READY`  

---

## Findings Summary

| Status | Count |
|---|---|
| **FAIL** | 2 |
| **WARN** | 3 |
| **REVIEW** | 1 |
| **PASS** | 3 |
| **MISSING** | 1 |
| **NOT_APPLICABLE** | 0 |

## Detailed Rule Evaluations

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

### Cross-Document Applicant Name Variation (`RULE-NAME-02`)
- **Status:** `WARN` | **Severity:** REVIEW
- **Field:** `APPLICANT_NAME_VARIATION`
- **Documents Involved:** INCOME_CERT, RESIDENCE_CERT
- **Explanation:** Name variation detected between INCOME_CERT ('[REDACTED]') and RESIDENCE_CERT ('[REDACTED]'): Partial phonetic/lexical variation ('[REDACTED]' vs '[REDACTED]').
- **Remediation:** Verify if this abbreviation/transliteration is acceptable under local portal rules or upload self-declaration.

### Cross-Document Applicant Name Variation (`RULE-NAME-02`)
- **Status:** `WARN` | **Severity:** REVIEW
- **Field:** `APPLICANT_NAME_VARIATION`
- **Documents Involved:** INCOME_CERT, MARKSHEET
- **Explanation:** Name variation detected between INCOME_CERT ('[REDACTED]') and MARKSHEET ('[REDACTED]'): Partial phonetic/lexical variation ('[REDACTED]' vs '[REDACTED]').
- **Remediation:** Verify if this abbreviation/transliteration is acceptable under local portal rules or upload self-declaration.

### Cross-Document Applicant Name Variation (`RULE-NAME-02`)
- **Status:** `WARN` | **Severity:** REVIEW
- **Field:** `APPLICANT_NAME_VARIATION`
- **Documents Involved:** INCOME_CERT, BANK_PASSBOOK
- **Explanation:** Name variation detected between INCOME_CERT ('[REDACTED]') and BANK_PASSBOOK ('[REDACTED]'): Partial phonetic/lexical variation ('[REDACTED]' vs '[REDACTED]').
- **Remediation:** Verify if this abbreviation/transliteration is acceptable under local portal rules or upload self-declaration.

### Statutory Income Ceiling Compliance (`RULE-INC-01`)
- **Status:** `FAIL` | **Severity:** FATAL
- **Field:** `INCOME_CEILING`
- **Documents Involved:** INCOME_CERT
- **Explanation:** Certified annual income ₹[REDACTED] exceeds scheme ceiling ₹[REDACTED].
- **Remediation:** Applicant exceeds statutory economic threshold of ₹[REDACTED] for this scheme.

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

### Academic Cutoff Compliance (`RULE-MRK-01`)
- **Status:** `FAIL` | **Severity:** CRITICAL
- **Field:** `MERIT_PERCENTAGE`
- **Documents Involved:** MARKSHEET
- **Explanation:** Aggregate marks (43.0%) is below minimum scheme cutoff (50.0%).
- **Remediation:** Check scheme reservation categories or alternative scholarship tiers.
