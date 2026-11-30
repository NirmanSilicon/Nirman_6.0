# NIRMAN 6.0 (DocuReady) — Live Demonstration Package

All files in `demo_assets/` are **100% synthetic** and marked:
`DEMONSTRATION ONLY — SYNTHETIC DATA — NOT AN OFFICIAL GOVERNMENT DOCUMENT`

---

## 1. Launching NIRMAN 6.0

- **Packaged Desktop App:** Run `apps\desktop\out\DocuReady-win32-x64\DocuReady.exe`
- **Development Mode:** From `apps\desktop`, run `npm start`

Wait for the Engine Health indicator in the header to show **Ready** (Tesseract OCR + PDF backend initialized).

---

## 2. Guided 6-Minute Demonstration Sequence

### Step 1 — Launch & Home Overview (~30s)
1. Open **DocuReady** and click **Start a document check**.
2. Point out the three check modes on **New document check**:
   - **Single Document Check**
   - **Grouped Document Check**
   - **Welfare Scheme Check**

### Step 2 — Single-Document Check (~60s)
1. Select **Single Document Check**.
2. In **Step 2 · Select document type**, choose `[Income] Income Certificate`.
3. Drop or browse `demo_assets/single_document/03_income_certificate_valid_synthetic.pdf`.
4. Click **Check my documents**, then click **View results**.
5. **Expected Result:** `100/100 READY FOR REVIEW` — annual income extracted with provenance.

### Step 3 — Intentionally Incomplete Document (~60s)
1. Click **Check another packet**, click **Remove** on the previous file, and stay in **Single Document Check** (`Income Certificate`).
2. Upload `demo_assets/single_document/10_incomplete_income_declaration_synthetic.pdf`.
3. Click **Check my documents** -> **View results**.
4. **Expected Result:** Engine flags missing income amount / issue date (`NEEDS_CHECKS`, `70/100`) rather than fabricating a pass.

### Step 4 — Grouped-Document Check with Conflicting Information (~90s)
1. Click **Check another packet**, remove the previous file, and select **Grouped Document Check**.
2. In **Step 2 · Choose document group**, select **Student Scholarship Packet** (`student_scholarship`).
3. Upload all 5 files from `demo_assets/grouped_documents/bundle_c_conflicting_info_meera_sahoo/`.
4. Click **Check my documents** -> **View results**.
5. **Expected Result:** `50/100 NEEDS ATTENTION` — cross-document discrepancies flagged (DOB `14-05-2004` vs `14-05-2002`, name spelling `Meera Sahoo` vs `Meera Sahu`).

### Step 5 — Welfare Scheme Check & Missing Document Detection (~90s)
1. Click **Check another packet**, remove previous files, and select **Welfare Scheme Check**.
2. Choose **Odisha Post-Matric Scholarship (SC/ST/OBC)** (`odisha_post_matric`).
3. First upload `demo_assets/grouped_documents/bundle_b_missing_doc_rohan_patra/` (4 files) -> **Expected Result:** Missing mandatory `Income Certificate` and `Caste Certificate` flagged (`NOT_READY`, `20/100`).
4. Next, start a new check with `demo_assets/welfare_schemes/odisha_post_matric_complete/` (6 files) -> **Expected Result:** Complete packet passes all mandatory slots and thresholds (`100/100 READY FOR REVIEW`).

### Step 6 — Export Generated Reports (~45s)
1. On the Results screen, click **Save summary report** (saves `.md`) and **Export JSON** (saves `.json`).
2. Show the redacted, citation-backed audit report.

### Step 7 — OCR Demonstration (~45s)
1. Start a **Single Document Check** (`Income Certificate`).
2. Upload `demo_assets/ocr_samples/02_scanned_income_certificate.png` (or `01_scanned_income_certificate.pdf`).
3. **Expected Result:** Tesseract OCR extracts text and income value from the image/scanned PDF without a digital text layer (`OCR / Legibility Quality 94%`).

### Step 8 — Wrap-Up (~30s)
Summarize local-first execution (zero cloud upload), fail-closed scheme governance (`*_advisory` schemes never fabricate statutory FAILs), and human-in-the-loop correction auditability.
