const { discoverStandards } = require('../productDiscovery');

async function testRecommendation() {
  console.log('Testing discoverStandards("High Strength Deformed Steel Bars (TMT Rebars)")...');
  const res = await discoverStandards('High Strength Deformed Steel Bars (TMT Rebars)');

  console.log('Success:', res.success);
  console.log('Recommendations count:', res.recommendations ? res.recommendations.length : 0);
  (res.recommendations || []).forEach(r => {
    console.log(`- IS Number: ${r.is_number} | Year: ${r.publication_year} | Title: ${r.title}`);
    console.log(`  Supersedes: ${JSON.stringify(r.supersedes)}`);
    console.log(`  Mandatory QCO: ${r.regulatoryCompliance ? r.regulatoryCompliance.isMandatoryQco : false}`);
    console.log(`  Relevance: ${r.relevanceExplanation}`);
  });

  const tmt = (res.recommendations || []).find(r => r.is_number && r.is_number.includes('1786'));
  if (tmt && tmt.is_number === 'IS 1786:2026') {
    console.log('\n[TEST PASSED]: Recommendation reflects approved update IS 1786:2026 with 2026 publication year!');
  } else {
    console.log('\n[TEST RESULT]: TMT standard was:', tmt ? tmt.is_number : 'Not found');
  }
}

testRecommendation().catch(err => {
  console.error('Test recommendation failed:', err);
  process.exit(1);
});
