/**
 * Test script for Unified Company Slug Generation
 *
 * This script tests the new generateCompanySlug function to ensure
 * consistent company slug generation across all scrapers.
 */

import { generateCompanySlug } from '../lib/generateCompanySlug';

console.log('🧪 Testing Unified Company Slug Generation\n');

// Test cases matching the real-world examples from the database
const testCases = [
  // Companies with TLD-like extensions (the main issue)
  { name: 'Lemon.io', expected: 'lemon-io', issue: 'Should have dash before .io' },
  { name: 'Skrapp.io', expected: 'skrapp-io', issue: 'Should have dash before .io' },
  { name: 'Nansen.ai', expected: 'nansen-ai', issue: 'Should have dash before .ai' },
  { name: 'Circle.so', expected: 'circle-so', issue: 'Should have dash before .so' },
  { name: 'Leonardo.ai', expected: 'leonardo-ai', issue: 'Should have dash before .ai' },

  // Regular company names (should work as before)
  { name: 'Avalere Health', expected: 'avalere-health', issue: 'Regular company with space' },
  { name: 'Google', expected: 'google', issue: 'Single word company' },
  { name: 'Microsoft Corporation', expected: 'microsoft-corporation', issue: 'Multiple words' },

  // Edge cases
  { name: 'Company.Name.With.Dots', expected: 'company-name-with-dots', issue: 'Multiple dots' },
  { name: 'Test  Multiple   Spaces', expected: 'test-multiple-spaces', issue: 'Multiple spaces collapsed' },
  { name: ' Trimmed Company ', expected: 'trimmed-company', issue: 'Leading/trailing spaces' },

  // Companies with special characters
  { name: 'Company & Co.', expected: 'company-and-co', issue: 'Ampersand converted to "and"' },
  { name: 'Tech-Company.io', expected: 'tech-company-io', issue: 'Hyphen and .io' },
];

console.log('=== Test Results ===\n');

let passed = 0;
let failed = 0;

testCases.forEach((test, index) => {
  try {
    const result = generateCompanySlug(test.name);
    const status = result === test.expected ? '✅ PASS' : '❌ FAIL';

    if (result === test.expected) {
      passed++;
      console.log(`${status} - Test ${index + 1}: "${test.name}"`);
      console.log(`   Result: "${result}"`);
    } else {
      failed++;
      console.log(`${status} - Test ${index + 1}: "${test.name}"`);
      console.log(`   Expected: "${test.expected}"`);
      console.log(`   Got:      "${result}"`);
      console.log(`   Issue: ${test.issue}`);
    }
    console.log();
  } catch (error) {
    failed++;
    console.log(`❌ ERROR - Test ${index + 1}: "${test.name}"`);
    console.log(`   Error: ${error instanceof Error ? error.message : String(error)}`);
    console.log();
  }
});

console.log('=== Summary ===');
console.log(`Total: ${testCases.length} tests`);
console.log(`✅ Passed: ${passed}`);
console.log(`❌ Failed: ${failed}`);

if (failed === 0) {
  console.log('\n🎉 All tests passed! Company slug generation is consistent.');
  console.log('\n✅ Expected behavior:');
  console.log('   - "Lemon.io" → "lemon-io" (NOT "lemonio")');
  console.log('   - "Skrapp.io" → "skrapp-io" (NOT "skrappio")');
  console.log('   - "Nansen.ai" → "nansen-ai" (NOT "nansenai")');
  console.log('   - "Circle.so" → "circle-so" (NOT "circleso")');
  console.log('\n📌 This matches the existing data in your database!');
} else {
  console.log('\n⚠️  Some tests failed. Please review the implementation.');
  process.exit(1);
}

// Test error handling
console.log('\n=== Error Handling Tests ===\n');

const errorTests = [
  { name: '', shouldError: true, desc: 'Empty string' },
  { name: '   ', shouldError: true, desc: 'Whitespace only' },
];

errorTests.forEach((test) => {
  try {
    const result = generateCompanySlug(test.name);
    if (test.shouldError) {
      console.log(`❌ FAIL - Should have thrown error for: "${test.desc}"`);
      console.log(`   Got result: "${result}"`);
    } else {
      console.log(`✅ PASS - "${test.desc}": "${result}"`);
    }
  } catch (error) {
    if (test.shouldError) {
      console.log(`✅ PASS - Correctly threw error for: "${test.desc}"`);
      console.log(`   Error: ${error instanceof Error ? error.message : String(error)}`);
    } else {
      console.log(`❌ FAIL - Should not have thrown error for: "${test.desc}"`);
      console.log(`   Error: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  console.log();
});

console.log('\n✨ Company slug generation test suite completed!');
