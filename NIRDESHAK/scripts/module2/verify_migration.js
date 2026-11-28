const { query } = require('../../database');

async function verify() {
  const m2Tables = await query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'post_tender_%' ORDER BY table_name"
  );
  console.log(`Module 2 tables created (${m2Tables.rows.length}):`, m2Tables.rows.map(r => r.table_name));

  const m1 = await query(`
    SELECT
      (SELECT COUNT(*) FROM product_families) as products,
      (SELECT COUNT(*) FROM standards) as standards,
      (SELECT COUNT(*) FROM product_standard_mappings) as mappings
  `);
  console.log('Module 1 records preserved:', m1.rows[0]);
}

verify().catch(console.error);
