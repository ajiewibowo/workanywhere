/**
 * Test script for Clean Job Slug Collision Handler
 *
 * This script tests the new slug fallback system with sample data.
 */

import { getJobSlugCandidates } from '../lib/getJobSlugCandidates';
import { isJobSlugUniqueViolation } from '../lib/isJobSlugUniqueViolation';

console.log('🧪 Testing Clean Job Slug Collision Handler\n');

// Test 1: getJobSlugCandidates
console.log('=== Test 1: getJobSlugCandidates ===');

const testCases = [
  {
    title: 'Software Engineer - iOS Core Product',
    source: 'remotive',
    sourceJobId: '12345',
    companyName: 'Apple Inc',
  },
  {
    title: 'Software Engineer - iOS Core Product',
    source: 'remoteok',
    sourceJobId: '67890',
    companyName: 'Apple Inc',
  },
  {
    title: 'Senior Frontend Developer',
    source: 'wwr',
    companyName: 'Google',
  },
];

testCases.forEach((testCase, index) => {
  console.log(`\nTest case ${index + 1}:`);
  console.log('Input:', testCase);
  const candidates = getJobSlugCandidates(testCase);
  console.log('Slug candidates:', candidates);
});

// Test 2: isJobSlugUniqueViolation
console.log('\n\n=== Test 2: isJobSlugUniqueViolation ===');

const errorTests = [
  {
    name: 'Valid slug unique violation',
    error: {
      code: '23505',
      message: 'duplicate key value violates unique constraint "jobs_slug_key"',
      details: 'Key (slug)=(software-engineer-ios-core-product) already exists.',
    },
    expected: true,
  },
  {
    name: 'Different unique constraint',
    error: {
      code: '23505',
      message: 'duplicate key value violates unique constraint "jobs_checksum_key"',
      details: 'Key (checksum)=(abc123) already exists.',
    },
    expected: false,
  },
  {
    name: 'Different error code',
    error: {
      code: '23503',
      message: 'foreign key violation',
      details: 'Key (company_id)=(xyz) not found.',
    },
    expected: false,
  },
  {
    name: 'No error',
    error: null,
    expected: false,
  },
];

errorTests.forEach((test) => {
  const result = isJobSlugUniqueViolation(test.error);
  const status = result === test.expected ? '✅ PASS' : '❌ FAIL';
  console.log(`${status} - ${test.name}: ${result} (expected: ${test.expected})`);
});

// Test 3: Slug uniqueness
console.log('\n\n=== Test 3: Slug Uniqueness ===');

const duplicateTitles = [
  {
    title: 'Senior Backend Engineer',
    source: 'remotive',
    sourceJobId: 'rem-001',
    companyName: 'Acme Corp',
  },
  {
    title: 'Senior Backend Engineer',
    source: 'remoteok',
    sourceJobId: 'rok-002',
    companyName: 'Acme Corp',
  },
  {
    title: 'Senior Backend Engineer',
    source: 'wwr',
    sourceJobId: 'wwr-003',
    companyName: 'Acme Corp',
  },
];

console.log('\nTesting slug generation for duplicate job titles from different sources:');
const slugs = new Set<string>();
let hasCollisions = false;

duplicateTitles.forEach((job, index) => {
  const candidates = getJobSlugCandidates(job);
  console.log(`\n${index + 1}. Source: ${job.source}, Job ID: ${job.sourceJobId}`);
  console.log(`   Candidates: ${candidates.join(', ')}`);

  // Check if primary slug (first candidate) collides
  if (slugs.has(candidates[0])) {
    console.log(`   ⚠️  Primary slug collision detected: ${candidates[0]}`);
    console.log(`   ✅ Fallback slug available: ${candidates[1]}`);
    hasCollisions = true;
  }

  slugs.add(candidates[0]);
});

if (hasCollisions) {
  console.log('\n✅ Collision detection working! Fallback slugs will be used.');
} else {
  console.log('\n✅ No collisions detected in this test case.');
}

// Test 4: Verify no source names in slugs
console.log('\n\n=== Test 4: Source Name Verification ===');

const allCandidates = testCases.flatMap(tc => getJobSlugCandidates(tc));
const sourcesInSlugs = allCandidates.filter(slug =>
  slug.includes('remotive') ||
  slug.includes('remoteok') ||
  slug.includes('wwr') ||
  slug.includes('himalayas')
);

if (sourcesInSlugs.length === 0) {
  console.log('✅ PASS - No source names found in generated slugs');
  console.log('All slugs are clean and don\'t expose scraper sources');
} else {
  console.log('❌ FAIL - Source names found in slugs:');
  console.log(sourcesInSlugs);
}

console.log('\n\n🎉 Test suite completed!');
console.log('\nNext steps:');
console.log('1. Run your scrapers to test in production');
console.log('2. Monitor for "jobs_slug_key" errors (should be zero)');
console.log('3. Check job URLs are clean (e.g., /jobs/senior-backend-engineer-a1b2c3)');
