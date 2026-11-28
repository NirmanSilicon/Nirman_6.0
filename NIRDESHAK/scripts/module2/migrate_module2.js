// =========================================================
// NIRDESHAK Module 2: Post-Tender Advisory Database Migration
// Creates 12 relational tables for Contractor Eligibility & Evaluation
// =========================================================

const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

function getPool() {
  return new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:surya123@localhost:5432/nirdeshak_clean_20261126'
  });
}

async function runMigration() {
  const pool = getPool();
  const client = await pool.connect();

  console.log('Starting NIRDESHAK Module 2 Database Migration...');

  try {
    await client.query('BEGIN');

    // 1. Tenders Workspace Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_tenders (
        id SERIAL PRIMARY KEY,
        tender_ref_no VARCHAR(100) UNIQUE NOT NULL,
        tender_title TEXT NOT NULL,
        issuing_authority TEXT,
        issuing_department TEXT,
        project_description TEXT,
        scope_of_work TEXT,
        estimated_value NUMERIC(15,2),
        location TEXT,
        submission_deadline TIMESTAMPTZ,
        tender_status VARCHAR(50) DEFAULT 'ACTIVE',
        criteria_approved BOOLEAN DEFAULT FALSE,
        criteria_approved_by VARCHAR(100),
        criteria_approved_at TIMESTAMPTZ,
        raw_extracted_data JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Tender Documents Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_documents (
        id SERIAL PRIMARY KEY,
        tender_id INTEGER REFERENCES post_tender_tenders(id) ON DELETE CASCADE,
        file_name VARCHAR(255) NOT NULL,
        file_path TEXT NOT NULL,
        file_size_bytes BIGINT,
        sha256_hash VARCHAR(64) NOT NULL,
        mime_type VARCHAR(100) DEFAULT 'application/pdf',
        document_type VARCHAR(50) DEFAULT 'TENDER_NOTICE',
        extraction_status VARCHAR(50) DEFAULT 'EXTRACTED',
        extracted_text TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 3. Structured Tender Criteria Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_criteria (
        id SERIAL PRIMARY KEY,
        tender_id INTEGER NOT NULL REFERENCES post_tender_tenders(id) ON DELETE CASCADE,
        criterion_code VARCHAR(50),
        criterion_category VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        is_mandatory BOOLEAN DEFAULT TRUE,
        minimum_threshold NUMERIC(15,2),
        threshold_unit VARCHAR(50),
        required_evidence TEXT,
        clause_reference VARCHAR(100),
        page_reference INTEGER,
        extracted_text TEXT,
        verification_status VARCHAR(50) DEFAULT 'APPROVED',
        admin_notes TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 4. Contractors Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_contractors (
        id SERIAL PRIMARY KEY,
        tender_id INTEGER NOT NULL REFERENCES post_tender_tenders(id) ON DELETE CASCADE,
        company_name VARCHAR(255) NOT NULL,
        company_registration_no VARCHAR(100),
        registration_date DATE,
        registered_address TEXT,
        pan_number VARCHAR(20),
        gstin VARCHAR(30),
        contact_person VARCHAR(100),
        contact_email VARCHAR(100),
        contact_phone VARCHAR(50),
        overall_eligibility_status VARCHAR(50) DEFAULT 'PENDING_VERIFICATION',
        technical_compliance_status VARCHAR(50) DEFAULT 'PENDING_VERIFICATION',
        financial_eligibility_status VARCHAR(50) DEFAULT 'PENDING_VERIFICATION',
        experience_eligibility_status VARCHAR(50) DEFAULT 'PENDING_VERIFICATION',
        overall_risk_level VARCHAR(50) DEFAULT 'LOW_RISK',
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_contractor_per_tender UNIQUE (tender_id, company_name)
      );
    `);

    // 5. Contractor Qualification Documents Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_contractor_documents (
        id SERIAL PRIMARY KEY,
        contractor_id INTEGER NOT NULL REFERENCES post_tender_contractors(id) ON DELETE CASCADE,
        document_category VARCHAR(50) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        file_path TEXT NOT NULL,
        file_size_bytes BIGINT,
        sha256_hash VARCHAR(64) NOT NULL,
        mime_type VARCHAR(100) DEFAULT 'application/pdf',
        issue_date DATE,
        expiry_date DATE,
        issuing_authority VARCHAR(255),
        extracted_metadata JSONB DEFAULT '{}'::jsonb,
        extraction_status VARCHAR(50) DEFAULT 'EXTRACTED',
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 6. Contractor Experience Records Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_contractor_experience (
        id SERIAL PRIMARY KEY,
        contractor_id INTEGER NOT NULL REFERENCES post_tender_contractors(id) ON DELETE CASCADE,
        document_id INTEGER REFERENCES post_tender_contractor_documents(id) ON DELETE SET NULL,
        project_name TEXT NOT NULL,
        client_name TEXT,
        client_type VARCHAR(50),
        project_value NUMERIC(15,2),
        completion_date DATE,
        start_date DATE,
        scope_description TEXT,
        similarity_tag VARCHAR(50) DEFAULT 'SIMILAR',
        completion_certificate_attached BOOLEAN DEFAULT FALSE,
        certificate_ref VARCHAR(100),
        evidence_excerpt TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 7. Contractor Financial Capacity Records Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_contractor_financials (
        id SERIAL PRIMARY KEY,
        contractor_id INTEGER NOT NULL REFERENCES post_tender_contractors(id) ON DELETE CASCADE,
        document_id INTEGER REFERENCES post_tender_contractor_documents(id) ON DELETE SET NULL,
        financial_year VARCHAR(20) NOT NULL,
        annual_turnover NUMERIC(15,2),
        net_worth NUMERIC(15,2),
        solvency_amount NUMERIC(15,2),
        profit_after_tax NUMERIC(15,2),
        is_audited BOOLEAN DEFAULT TRUE,
        auditor_udstr VARCHAR(50),
        source_clause_ref VARCHAR(100),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_financial_year_contractor UNIQUE (contractor_id, financial_year)
      );
    `);

    // 8. Contractor Personnel and Equipment Schedule
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_contractor_personnel_equipment (
        id SERIAL PRIMARY KEY,
        contractor_id INTEGER NOT NULL REFERENCES post_tender_contractors(id) ON DELETE CASCADE,
        item_type VARCHAR(50) NOT NULL,
        item_name VARCHAR(255) NOT NULL,
        qualification_or_capacity TEXT,
        years_experience_or_vintage VARCHAR(50),
        is_verified BOOLEAN DEFAULT FALSE,
        document_ref VARCHAR(100),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 9. Evaluation Results Matrix Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_evaluation_results (
        id SERIAL PRIMARY KEY,
        tender_id INTEGER NOT NULL REFERENCES post_tender_tenders(id) ON DELETE CASCADE,
        contractor_id INTEGER NOT NULL REFERENCES post_tender_contractors(id) ON DELETE CASCADE,
        criterion_id INTEGER NOT NULL REFERENCES post_tender_criteria(id) ON DELETE CASCADE,
        compliance_status VARCHAR(50) NOT NULL,
        deterministic_score NUMERIC(5,2) DEFAULT 0,
        contractor_value_extracted TEXT,
        tender_requirement_value TEXT,
        evidence_text TEXT,
        document_reference VARCHAR(255),
        page_reference INTEGER,
        compliance_explanation TEXT NOT NULL,
        ai_analysis_notes TEXT,
        discrepancy_flag BOOLEAN DEFAULT FALSE,
        risk_level VARCHAR(50) DEFAULT 'LOW_RISK',
        manual_override_status VARCHAR(50),
        manual_override_by VARCHAR(100),
        manual_override_reason TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_eval_contractor_criterion UNIQUE (contractor_id, criterion_id)
      );
    `);

    // 10. Discrepancies and Risks Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_discrepancies_risks (
        id SERIAL PRIMARY KEY,
        tender_id INTEGER NOT NULL REFERENCES post_tender_tenders(id) ON DELETE CASCADE,
        contractor_id INTEGER NOT NULL REFERENCES post_tender_contractors(id) ON DELETE CASCADE,
        criterion_id INTEGER REFERENCES post_tender_criteria(id) ON DELETE SET NULL,
        risk_type VARCHAR(50) NOT NULL,
        severity VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        impact_on_eligibility TEXT,
        recommended_action TEXT,
        status VARCHAR(50) DEFAULT 'OPEN',
        reviewed_by VARCHAR(100),
        resolution_remarks TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 11. Module 2 Administrative Audit Logs Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_audit_logs (
        id SERIAL PRIMARY KEY,
        tender_id INTEGER REFERENCES post_tender_tenders(id) ON DELETE CASCADE,
        contractor_id INTEGER REFERENCES post_tender_contractors(id) ON DELETE SET NULL,
        action VARCHAR(100) NOT NULL,
        entity_type VARCHAR(50) NOT NULL,
        entity_id INTEGER,
        performed_by VARCHAR(100) DEFAULT 'Evaluation Officer',
        role VARCHAR(50) DEFAULT 'PROCUREMENT_OFFICER',
        details JSONB DEFAULT '{}'::jsonb,
        ip_address VARCHAR(45) DEFAULT '127.0.0.1',
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 12. Generated Advisory Reports Register
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_tender_reports (
        id SERIAL PRIMARY KEY,
        tender_id INTEGER NOT NULL REFERENCES post_tender_tenders(id) ON DELETE CASCADE,
        contractor_id INTEGER REFERENCES post_tender_contractors(id) ON DELETE SET NULL,
        report_type VARCHAR(50) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        file_path TEXT NOT NULL,
        generated_by VARCHAR(100) DEFAULT 'System',
        summary_metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Performance Indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_pt_tenders_ref ON post_tender_tenders(tender_ref_no);
      CREATE INDEX IF NOT EXISTS idx_pt_criteria_tender ON post_tender_criteria(tender_id);
      CREATE INDEX IF NOT EXISTS idx_pt_criteria_cat ON post_tender_criteria(criterion_category);
      CREATE INDEX IF NOT EXISTS idx_pt_contractors_tender ON post_tender_contractors(tender_id);
      CREATE INDEX IF NOT EXISTS idx_pt_docs_contractor ON post_tender_contractor_documents(contractor_id);
      CREATE INDEX IF NOT EXISTS idx_pt_eval_tender ON post_tender_evaluation_results(tender_id);
      CREATE INDEX IF NOT EXISTS idx_pt_eval_contractor ON post_tender_evaluation_results(contractor_id);
      CREATE INDEX IF NOT EXISTS idx_pt_eval_status ON post_tender_evaluation_results(compliance_status);
      CREATE INDEX IF NOT EXISTS idx_pt_risks_contractor ON post_tender_discrepancies_risks(contractor_id);
      CREATE INDEX IF NOT EXISTS idx_pt_audit_tender ON post_tender_audit_logs(tender_id);
    `);

    await client.query('COMMIT');
    console.log('NIRDESHAK Module 2 Database Migration successfully committed.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed and rolled back:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration().catch(err => {
  console.error('Fatal error during Module 2 migration:', err);
  process.exit(1);
});
