const { query } = require('../database');

async function inspect() {
  const res = await query(
    "SELECT column_name, data_type, udt_name FROM information_schema.columns WHERE table_name = 'standards'"
  );
  console.log('Columns in standards:');
  res.rows.forEach(r => {
    if (['supersedes', 'superseded_by', 'amendments', 'technical_requirements'].includes(r.column_name)) {
      console.log(`${r.column_name}: ${r.data_type} (${r.udt_name})`);
    }
  });

  const sample = await query("SELECT id, is_number, supersedes, superseded_by, amendments FROM standards WHERE supersedes IS NOT NULL OR superseded_by IS NOT NULL LIMIT 5");
  console.log('Sample data:', sample.rows);
}

inspect().catch(console.error);
