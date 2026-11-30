# Demo Asset Manifest — NIRMAN 6.0

> **SYNTHETIC DATA CONFIRMATION:** Every document and image listed in this manifest is 100% synthetic, contains fabricated applicant profiles (`Ananya Das`, `Rohan Patra`, `Meera Sahoo`, `Kalyani Mohanty`), uses non-routable `1000...` synthetic test identifiers, contains no government seals, and is clearly watermarked:
> `DEMONSTRATION ONLY — SYNTHETIC DATA — NOT AN OFFICIAL GOVERNMENT DOCUMENT`

---

## 1. Single-Document Assets (`demo_assets/single_document/`)

| Filename | Format | Purpose | Workflow Demonstrated | Expected Result | Status |
|---|---|---|---|---|---|
| `01_identity_information_aadhaar_synthetic.pdf` | PDF | Synthetic identity card with Verhoeff-valid `1000...` test ID | Single Document (`AADHAAR`) | PASS / Verified | Valid |
| `02_address_proof_utility_bill_synthetic.pdf` | PDF | Synthetic utility statement address proof | Single Document (`OTHER` / `RESIDENCE_CERT`) | PASS / Basic file integrity | Valid |
| `03_income_certificate_valid_synthetic.pdf` | PDF | Valid synthetic income certificate (`Rs. 1,45,000`) | Single Document (`INCOME_CERT`) | PASS / Verified | Valid |
| `04_residence_certificate_valid_synthetic.pdf` | PDF | Valid synthetic domicile certificate (`ODISHA`) | Single Document (`RESIDENCE_CERT`) | PASS / Verified | Valid |
| `05_educational_marksheet_valid_synthetic.pdf` | PDF | Valid synthetic marksheet (`81.0%`) with subject table | Single Document (`MARKSHEET`) | PASS / Verified | Valid |
| `06_eligibility_caste_certificate_synthetic.pdf` | PDF | Valid synthetic caste certificate (`OBC`) | Single Document (`CASTE_CERT`) | PASS / Verified | Valid |
| `07_application_form_synthetic.pdf` | PDF | Valid synthetic scholarship application form | Single Document (`APPLICATION_FORM`) | PASS / Verified | Valid |
| `08_welfare_benefit_application_synthetic.pdf` | PDF | Synthetic Subhadra Yojana demo-snapshot application | Single Document (`APPLICATION_FORM`) | PASS / Verified | Valid |
| `09_multipage_supporting_record_synthetic.pdf` | PDF (2 pages) | Multi-page enrollment & fee receipt | Single Document (`STUDENT_ID` / `OTHER`) | PASS (2 pages indexed) | Valid |
| `10_incomplete_income_declaration_synthetic.pdf` | PDF | Income certificate with blank income & missing issue date | Single Document (`INCOME_CERT`) | FAIL / WARN (missing fields) | Intentionally Incomplete |
| `11_inconsistent_marksheet_synthetic.pdf` | PDF | Marksheet with `43.0%` and mismatched DOB | Single Document (`MARKSHEET`) / Welfare | WARN / FAIL on threshold or mismatch | Intentionally Problematic |
| `12_bank_passbook_valid_synthetic.pdf` | PDF | Valid synthetic bank passbook (`SBIN0001234`) | Single Document (`BANK_PASSBOOK`) | PASS / Verified | Valid |
| `13_identity_card_clean_scan.png` | PNG | Clean 200 DPI image upload of identity card | Single Document (`AADHAAR`, PNG OCR) | PASS / OCR text extracted | Valid |

---

## 2. Grouped-Document Bundles (`demo_assets/grouped_documents/`)

| Bundle Folder | Files Included | Workflow Demonstrated | Expected Result | Status |
|---|---|---|---|---|
| `bundle_a_complete_ananya_das/` | `application_form.pdf`, `income_certificate.pdf`, `residence_certificate.pdf`, `caste_certificate.pdf`, `marksheet.pdf`, `bank_passbook.pdf` | Grouped Document (`student_scholarship`) | PASS (all 6 consistent) | Complete & Valid |
| `bundle_b_missing_doc_rohan_patra/` | `application_form.pdf`, `residence_certificate.pdf`, `marksheet.pdf`, `bank_passbook.pdf` | Grouped Document (`student_scholarship`) & Welfare (`odisha_post_matric`) | Grouped: no missing-slot FAIL; Welfare: FAIL/MISSING `INCOME_CERT` & `CASTE_CERT` | Intentionally Incomplete |
| `bundle_c_conflicting_info_meera_sahoo/` | `application_form.pdf`, `income_certificate.pdf`, `residence_certificate.pdf`, `marksheet.pdf`, `bank_passbook.pdf` | Grouped Document (`student_scholarship`) & Welfare (`odisha_post_matric`) | Cross-doc DOB/name/income conflict & `43.0%` / `Rs. 3,10,000` ceiling findings | Intentionally Problematic |

---

## 3. Welfare Scheme Demo Material (`demo_assets/welfare_schemes/`)

| Folder | Scheme / Pack | Workflow Demonstrated | Expected Result | Status |
|---|---|---|---|---|
| `odisha_post_matric_complete/` | `odisha_post_matric` (Desktop `SchemeConfig`) / `generic.demo` (YAML pack) | Welfare Scheme Check | PASS / Ready | Valid |
| `subhadra_demo_snapshot/` | `odisha_subhadra_advisory` (Desktop UI) / `odisha.subhadra` (YAML `demo_snapshot`, `as_of=2024-10-15`) | Welfare Scheme Check (Demo Snapshot) | Advisory / Age 28 verified as of `2024-07-01` | Valid Demo Snapshot |

---

## 4. OCR & Image Samples (`demo_assets/ocr_samples/`)

| Filename | Format | Purpose | Workflow Demonstrated | Expected Result | Status |
|---|---|---|---|---|---|
| `01_scanned_income_certificate.pdf` | PDF (rasterized 180 DPI) | Scanned-style PDF without digital text layer | Single Document (`INCOME_CERT`) OCR | OCR extracts income & name | Valid OCR |
| `02_scanned_income_certificate.png` | PNG (250 DPI) | High-clarity PNG scan | Single Document (`INCOME_CERT`) OCR | OCR extracts income & name | Valid OCR |
| `03_low_res_marksheet.png` | PNG (90 DPI + blur) | Low-resolution scan quality check | Single Document (`MARKSHEET`) OCR | Quality/confidence warning or reduced OCR | Intentionally Low-Res |
| `04_rotated_residence_cert.png` | PNG (12° rotated) | Deskew + OCR test | Single Document (`RESIDENCE_CERT`) OCR | Deskewed & extracted (or quality warning) | Rotated Input |
| `05_difficult_shadow_skew_scan.png` | PNG (-7.5° skew + shadow + blur) | Difficult degraded scan | Single Document (`CASTE_CERT`) OCR | Quality warning / conservative review | Intentionally Difficult |

---

## 5. Invalid / Negative Samples (`demo_assets/invalid_samples/`)

| Filename | Format | Purpose | Expected Result |
|---|---|---|---|
| `empty_zero_byte.pdf` | PDF (0 bytes) | Empty-file rejection QA | Rejected gracefully with clear error |
| `corrupted_header.pdf` | PDF (corrupted bytes) | Invalid PDF header rejection QA | Rejected gracefully at intake |
| `unsupported_format.txt` | TXT | Unsupported file extension rejection QA | Rejected gracefully at intake |
