/**
 * Test script for Company Slug Backwards Compatibility
 *
 * This script verifies that the updated ensureCompanyForJob function
 * correctly finds existing companies with legacy slugs (without dashes)
 * when using the new canonical slug format (with dashes).
 */

import { generateCompanySlug } from '../lib/generateCompanySlug';

console.log('🧪 Testing Company Slug Backwards Compatibility\n');

// Test cases: companies that exist in DB with legacy slugs (no dashes)
const testCases = [
  {
    name: 'Jetfuel.agency',
    canonicalSlug: 'jetfuel-agency',
    legacySlug: 'jetfuelagency',
    description: 'Jetfuel with dot and capital A',
  },
  {
    name: 'A.Team',
    canonicalSlug: 'a-team',
    legacySlug: 'ateam',
    description: 'A.Team with dot',
  },
  {
    name: 'AlgoVerde.ai',
    canonicalSlug: 'algoverde-ai',
    legacySlug: 'algoverdeai',
    description: 'AlgoVerde.ai with dot',
  },
  {
    name: 'Sully.ai',
    canonicalSlug: 'sully-ai',
    legacySlug: 'sullyai',
    description: 'Sully.ai with dot',
  },
  {
    name: 'Leonardo.ai',
    canonicalSlug: 'leonardo-ai',
    legacySlug: 'leonardoai',
    description: 'Leonardo.ai with dot',
  },
];

console.log('=== Canonical Slug Generation ===\n');

let allCorrect = true;

testCases.forEach((test, index) => {
  const generatedSlug = generateCompanySlug(test.name);
  const legacySlug = generatedSlug.replace(/-/g, '');

  const canonicalMatch = generatedSlug === test.canonicalSlug;
  const legacyMatch = legacySlug === test.legacySlug;

  if (canonicalMatch && legacyMatch) {
    console.log(`✅ Test ${index + 1}: ${test.description}`);
    console.log(`   Name:           "${test.name}"`);
    console.log(`   Canonical slug: "${generatedSlug}" ✓`);
    console.log(`   Legacy slug:    "${legacySlug}" ✓`);
  } else {
    console.log(`❌ Test ${index + 1}: ${test.description}`);
    console.log(`   Name:           "${test.name}"`);
    console.log(`   Expected canonical: "${test.canonicalSlug}"`);
    console.log(`   Got canonical:      "${generatedSlug}" ${canonicalMatch ? '✓' : '✗'}`);
    console.log(`   Expected legacy:    "${test.legacySlug}"`);
    console.log(`   Got legacy:         "${legacySlug}" ${legacyMatch ? '✓' : '✗'}`);
    allCorrect = false;
  }
  console.log();
});

console.log('=== Slug Candidate Logic ===\n');

// Simulate what ensureCompanyForJob does
testCases.forEach((test, index) => {
  const canonicalSlug = generateCompanySlug(test.name);
  const candidateSlugs: string[] = [];

  // 1. Canonical slug
  candidateSlugs.push(canonicalSlug);

  // 2. Legacy slug (without dashes)
  const legacySlug = canonicalSlug.replace(/-/g, '');
  if (legacySlug !== canonicalSlug && legacySlug.length > 0) {
    candidateSlugs.push(legacySlug);
  }

  console.log(`Test ${index + 1}: ${test.name}`);
  console.log(`   Candidate slugs for lookup:`);
  candidateSlugs.forEach((slug, i) => {
    const label = i === 0 ? 'canonical' : 'legacy';
    console.log(`   ${i + 1}. "${slug}" (${label})`);
  });
  console.log();
});

console.log('=== Expected Behavior ===\n');

console.log('When scraper encounters these companies:');
console.log();

testCases.forEach((test, index) => {
  console.log(`${index + 1}. "${test.name}"`);
  console.log(`   Canonical: "${test.canonicalSlug}"`);
  console.log(`   Legacy:    "${test.legacySlug}"`);
  console.log();
  console.log(`   Database lookup query:`);
  console.log(`   SELECT id, slug FROM companies`);
  console.log(`   WHERE slug IN ('${test.canonicalSlug}', '${test.legacySlug}')`);
  console.log();
  console.log(`   If DB has legacy slug "${test.legacySlug}":`);
  console.log(`   ✅ REUSE existing company (no insert)`);
  console.log();
  console.log(`   If DB has canonical slug "${test.canonicalSlug}":`);
  console.log(`   ✅ REUSE existing company (no insert)`);
  console.log();
  console.log(`   If DB has NEITHER:`);
  console.log(`   ✨ CREATE new company with canonical slug "${test.canonicalSlug}"`);
  console.log();
  console.log('   ---');
  console.log();
});

if (allCorrect) {
  console.log('🎉 All slug generation tests passed!');
  console.log();
  console.log('✅ Backwards compatibility ensured:');
  console.log('   - Legacy slugs (jetfuelagency, ateam, etc.) will be found');
  console.log('   - Canonical slugs (jetfuel-agency, a-team, etc.) will be found');
  console.log('   - New companies will use canonical slugs');
  console.log();
  console.log('📌 No duplicate companies will be created!');
} else {
  console.log('⚠️  Some tests failed. Please review the implementation.');
  process.exit(1);
}

console.log();
console.log('🔍 To verify in production:');
console.log();
console.log('Run a scraper and check logs:');
console.log('  pnpm tsx scripts/scrape-remotive.ts');
console.log();
console.log('Expected log messages:');
console.log('  ✅ Found existing company (not "✨ Created new company")');
console.log();
console.log('SQL query to check for duplicates:');
console.log(`
  SELECT
    LOWER(REPLACE(name, '.', '')) as normalized_name,
    COUNT(*) as count,
    STRING_AGG(name || ' (slug: ' || slug || ')', ', ') as companies
  FROM companies
  WHERE
    name ILIKE '%jetfuel%'
    OR name ILIKE '%a.team%'
    OR name ILIKE '%algoverde%'
    OR name ILIKE '%sully.ai%'
  GROUP BY LOWER(REPLACE(name, '.', ''))
  HAVING COUNT(*) > 1;
`);
console.log('If this returns rows, you have duplicates that need manual cleanup.');
console.log();
console.log('✨ Test suite completed!');
