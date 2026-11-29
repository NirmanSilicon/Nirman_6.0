const { query, closePool } = require('../database');

async function runMigration() {
  console.log('Beginning database migration for Automatic Standards Update Engine...');
  const client = await (async () => {
    const { Pool } = require('pg');
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL || 'postgresql://postgres:surya123@localhost:5432/nirdeshak_clean_20261126'
    });
    return pool;
  })();

  const db = await client.connect();
  try {
    await db.query('BEGIN');

    // 1. Monitoring Sources
    await db.query(`
      CREATE TABLE IF NOT EXISTS standards_monitoring_sources (
        id SERIAL PRIMARY KEY,
        source_code VARCHAR(100) UNIQUE NOT NULL,
        source_name VARCHAR(255) NOT NULL,
        source_url TEXT NOT NULL,
        access_mechanism VARCHAR(50) NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        last_checked_at TIMESTAMPTZ,
        last_success_at TIMESTAMPTZ,
        last_status VARCHAR(50) DEFAULT 'IDLE',
        last_error TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Monitoring Runs
    await db.query(`
      CREATE TABLE IF NOT EXISTS standards_monitoring_runs (
        id SERIAL PRIMARY KEY,
        run_type VARCHAR(50) NOT NULL,
        source_id INTEGER REFERENCES standards_monitoring_sources(id) ON DELETE SET NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'RUNNING',
        started_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMPTZ,
        items_detected INTEGER DEFAULT 0,
        updates_pending INTEGER DEFAULT 0,
        logs JSONB DEFAULT '[]'::jsonb,
        error_message TEXT
      );
    `);

    // 3. Pending Updates
    await db.query(`
      CREATE TABLE IF NOT EXISTS standards_pending_updates (
        id SERIAL PRIMARY KEY,
        update_type VARCHAR(50) NOT NULL,
        is_number VARCHAR(100) NOT NULL,
        standard_id INTEGER REFERENCES standards(id) ON DELETE SET NULL,
        detected_title TEXT NOT NULL,
        detected_edition VARCHAR(100),
        detected_publication_year INTEGER,
        detected_reaffirmation_year INTEGER,
        detected_status VARCHAR(50) DEFAULT 'active',
        superseded_by_is_number VARCHAR(100),
        supersedes_is_number VARCHAR(100),
        amendment_number INTEGER,
        source_url TEXT,
        document_hash VARCHAR(64),
        document_path TEXT,
        monitoring_run_id INTEGER REFERENCES standards_monitoring_runs(id) ON DELETE SET NULL,
        comparison_id INTEGER,
        impact_analysis_id INTEGER,
        review_status VARCHAR(50) NOT NULL DEFAULT 'PENDING_APPROVAL',
        reviewed_by VARCHAR(100),
        reviewed_at TIMESTAMPTZ,
        admin_notes TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 4. Change Comparisons
    await db.query(`
      CREATE TABLE IF NOT EXISTS standards_change_comparisons (
        id SERIAL PRIMARY KEY,
        pending_update_id INTEGER REFERENCES standards_pending_updates(id) ON DELETE CASCADE,
        standard_id INTEGER REFERENCES standards(id) ON DELETE SET NULL,
        is_number VARCHAR(100) NOT NULL,
        previous_version_text TEXT,
        new_version_text TEXT,
        added_clauses JSONB DEFAULT '[]'::jsonb,
        removed_clauses JSONB DEFAULT '[]'::jsonb,
        modified_clauses JSONB DEFAULT '[]'::jsonb,
        technical_requirement_changes JSONB DEFAULT '[]'::jsonb,
        testing_method_changes JSONB DEFAULT '[]'::jsonb,
        material_specification_changes JSONB DEFAULT '[]'::jsonb,
        safety_requirement_changes JSONB DEFAULT '[]'::jsonb,
        normative_reference_changes JSONB DEFAULT '[]'::jsonb,
        deterministic_diff_summary TEXT,
        ai_diff_explanation TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 5. Impact Analyses
    await db.query(`
      CREATE TABLE IF NOT EXISTS standards_impact_analyses (
        id SERIAL PRIMARY KEY,
        pending_update_id INTEGER REFERENCES standards_pending_updates(id) ON DELETE CASCADE,
        standard_id INTEGER REFERENCES standards(id) ON DELETE SET NULL,
        is_number VARCHAR(100) NOT NULL,
        summary_of_changes TEXT NOT NULL,
        affected_product_families JSONB DEFAULT '[]'::jsonb,
        outdated_recommendations JSONB DEFAULT '[]'::jsonb,
        testing_requirement_impacts JSONB DEFAULT '[]'::jsonb,
        normative_reference_impacts JSONB DEFAULT '[]'::jsonb,
        qco_certification_impacts JSONB DEFAULT '[]'::jsonb,
        confirmed_changes JSONB DEFAULT '[]'::jsonb,
        ai_interpretations JSONB DEFAULT '[]'::jsonb,
        expert_review_flags JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 6. Version History
    await db.query(`
      CREATE TABLE IF NOT EXISTS standards_version_history (
        id SERIAL PRIMARY KEY,
        standard_id INTEGER NOT NULL REFERENCES standards(id) ON DELETE CASCADE,
        is_number VARCHAR(100) NOT NULL,
        version_label VARCHAR(100) NOT NULL,
        publication_year INTEGER,
        reaffirmation_year INTEGER,
        status VARCHAR(50) NOT NULL,
        change_summary TEXT,
        effective_from TIMESTAMPTZ,
        effective_to TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 7. Amendment History
    await db.query(`
      CREATE TABLE IF NOT EXISTS standards_amendment_history (
        id SERIAL PRIMARY KEY,
        standard_id INTEGER NOT NULL REFERENCES standards(id) ON DELETE CASCADE,
        is_number VARCHAR(100) NOT NULL,
        amendment_number INTEGER NOT NULL,
        amendment_date DATE,
        key_changes TEXT,
        affected_clauses JSONB DEFAULT '[]'::jsonb,
        gazette_reference VARCHAR(150),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 8. Document Metadata
    await db.query(`
      CREATE TABLE IF NOT EXISTS standards_document_metadata (
        id SERIAL PRIMARY KEY,
        standard_id INTEGER REFERENCES standards(id) ON DELETE SET NULL,
        is_number VARCHAR(100) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        file_path TEXT NOT NULL,
        file_size_bytes BIGINT,
        sha256_hash VARCHAR(64) NOT NULL,
        mime_type VARCHAR(100) DEFAULT 'application/pdf',
        extraction_status VARCHAR(50) DEFAULT 'EXTRACTED',
        extraction_error TEXT,
        total_pages INTEGER,
        extracted_clauses_count INTEGER DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 9. Notifications
    await db.query(`
      CREATE TABLE IF NOT EXISTS standards_update_notifications (
        id SERIAL PRIMARY KEY,
        pending_update_id INTEGER REFERENCES standards_pending_updates(id) ON DELETE CASCADE,
        notification_type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        severity VARCHAR(20) DEFAULT 'INFO',
        is_read BOOLEAN DEFAULT FALSE,
        read_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 10. Admin Audit Logs
    await db.query(`
      CREATE TABLE IF NOT EXISTS admin_audit_logs (
        id SERIAL PRIMARY KEY,
        action VARCHAR(100) NOT NULL,
        entity_type VARCHAR(50) NOT NULL,
        entity_id INTEGER,
        performed_by VARCHAR(100) DEFAULT 'admin',
        details JSONB DEFAULT '{}'::jsonb,
        ip_address VARCHAR(45),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Add indexes for efficient querying
    await db.query(`
      CREATE INDEX IF NOT EXISTS idx_pending_updates_status ON standards_pending_updates(review_status);
      CREATE INDEX IF NOT EXISTS idx_pending_updates_is_number ON standards_pending_updates(is_number);
      CREATE INDEX IF NOT EXISTS idx_monitoring_runs_status ON standards_monitoring_runs(status);
      CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON standards_update_notifications(is_read);
      CREATE INDEX IF NOT EXISTS idx_version_history_standard ON standards_version_history(standard_id);
      CREATE INDEX IF NOT EXISTS idx_doc_metadata_hash ON standards_document_metadata(sha256_hash);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON admin_audit_logs(action);
    `);

    // Seed default official monitoring sources if not present
    await db.query(`
      INSERT INTO standards_monitoring_sources (source_code, source_name, source_url, access_mechanism)
      VALUES
        ('BIS_OFFICIAL_PORTAL', 'Bureau of Indian Standards Official Portal', 'https://www.bis.gov.in', 'HTTP_SCRAPE'),
        ('BIS_STANDARDS_UPDATE_FEED', 'BIS Standards Gazette and Revisions Feed', 'https://www.services.bis.gov.in/php/BIS_2.0/bis_standards', 'JSON_FEED'),
        ('DPIIT_QCO_ORDERS', 'DPIIT Central Quality Control Orders Registry', 'https://dpiit.gov.in/technical-regulations', 'OFFICIAL_DOCUMENT'),
        ('MORTH_AIS_CMVR', 'ARAI / MoRTH Automotive Industry Standards (AIS/CMVR)', 'https://morth.nic.in', 'OFFICIAL_DOCUMENT')
      ON CONFLICT (source_code) DO NOTHING;
    `);

    // Seed initial version history records for the foundational standards from existing database records
    await db.query(`
      INSERT INTO standards_version_history (standard_id, is_number, version_label, publication_year, reaffirmation_year, status, change_summary, effective_from)
      SELECT
        s.id,
        s.is_number,
        COALESCE(s.version, 'Baseline Version'),
        s.publication_year,
        s.reaffirmation_year,
        s.status,
        'Initial baseline standard catalogued in NIRDESHAK database',
        s.created_at
      FROM standards s
      WHERE NOT EXISTS (
        SELECT 1 FROM standards_version_history vh WHERE vh.standard_id = s.id
      );
    `);

    await db.query('COMMIT');
    console.log('Database migration successfully committed.');
  } catch (err) {
    await db.query('ROLLBACK');
    console.error('Migration failed and rolled back:', err);
    throw err;
  } finally {
    db.release();
    await client.end();
  }
}

runMigration().catch(err => {
  console.error('Fatal error during migration:', err);
  process.exit(1);
});
