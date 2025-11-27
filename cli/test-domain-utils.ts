// Unit tests for domain normalization utilities
// Run with: npx tsx scripts/test-domain-utils.ts

import { normalizeHost, inferCompanyHostFromJobUrls, parseHost, isBlockedHost, inferHostFromName, SOCIAL_HOSTS, AGGREGATOR_HOSTS, BLOCKED_HOSTS } from "@/lib/utils/domain";

function test(name: string, fn: () => boolean) {
  try {
    const result = fn();
    if (result) {
      console.log(`✅ ${name}`);
    } else {
      console.error(`❌ ${name}`);
    }
    return result;
  } catch (error) {
    console.error(`❌ ${name} - Error:`, error);
    return false;
  }
}

function runTests() {
  let passed = 0;
  let total = 0;

  // Test 1: Aggregator hosts rejected
  total++;
  if (test("Aggregator hosts rejected - remotive.com", () => {
    return normalizeHost("remotive.com") === null;
  })) passed++;

  total++;
  if (test("Aggregator hosts rejected - weworkremotely.com", () => {
    return normalizeHost("weworkremotely.com") === null;
  })) passed++;

  total++;
  if (test("Aggregator hosts rejected - remoteok.com", () => {
    return normalizeHost("remoteok.com") === null;
  })) passed++;

  total++;
  if (test("Aggregator hosts rejected - jobicy.com", () => {
    return normalizeHost("jobicy.com") === null;
  })) passed++;

  total++;
  if (test("Aggregator hosts rejected - lever.co", () => {
    return normalizeHost("lever.co") === null;
  })) passed++;

  total++;
  if (test("Aggregator hosts rejected - jobs.lever.co", () => {
    return normalizeHost("jobs.lever.co") === null;
  })) passed++;

  total++;
  if (test("Aggregator hosts rejected - boards.greenhouse.io", () => {
    return normalizeHost("boards.greenhouse.io") === null;
  })) passed++;

  total++;
  if (test("Aggregator hosts rejected - greenhouse.io", () => {
    return normalizeHost("greenhouse.io") === null;
  })) passed++;

  total++;
  if (test("Aggregator hosts rejected - ashbyhq.com", () => {
    return normalizeHost("ashbyhq.com") === null;
  })) passed++;

  total++;
  if (test("Aggregator hosts rejected - recruitee.com", () => {
    return normalizeHost("recruitee.com") === null;
  })) passed++;

  total++;
  if (test("Aggregator hosts rejected - workable.com", () => {
    return normalizeHost("workable.com") === null;
  })) passed++;

  // Test 2: www. stripped
  total++;
  if (test("www. stripped - www.example.com", () => {
    return normalizeHost("www.example.com") === "example.com";
  })) passed++;

  total++;
  if (test("www. stripped - WWW.EXAMPLE.COM", () => {
    return normalizeHost("WWW.EXAMPLE.COM") === "example.com";
  })) passed++;

  // Test 3: Protocol stripped
  total++;
  if (test("Protocol stripped - https://example.com", () => {
    return normalizeHost("https://example.com") === "example.com";
  })) passed++;

  total++;
  if (test("Protocol stripped - http://example.com", () => {
    return normalizeHost("http://example.com") === "example.com";
  })) passed++;

  total++;
  if (test("Protocol stripped - HTTPS://EXAMPLE.COM", () => {
    return normalizeHost("HTTPS://EXAMPLE.COM") === "example.com";
  })) passed++;

  total++;
  if (test("Protocol and www stripped - https://www.example.com", () => {
    return normalizeHost("https://www.example.com") === "example.com";
  })) passed++;

  // Test 4: Path stripped
  total++;
  if (test("Path stripped - example.com/path/to/page", () => {
    return normalizeHost("example.com/path/to/page") === "example.com";
  })) passed++;

  total++;
  if (test("Path and query stripped - example.com/path?query=1", () => {
    return normalizeHost("example.com/path?query=1") === "example.com";
  })) passed++;

  // Test 5: Mixed-case inputs
  total++;
  if (test("Mixed-case normalized - ExAmPlE.CoM", () => {
    return normalizeHost("ExAmPlE.CoM") === "example.com";
  })) passed++;

  total++;
  if (test("Mixed-case normalized - EXAMPLE.COM", () => {
    return normalizeHost("EXAMPLE.COM") === "example.com";
  })) passed++;

  // Test 6: Valid domains accepted
  total++;
  if (test("Valid domain accepted - example.com", () => {
    return normalizeHost("example.com") === "example.com";
  })) passed++;

  total++;
  if (test("Valid domain accepted - subdomain.example.com", () => {
    return normalizeHost("subdomain.example.com") === "subdomain.example.com";
  })) passed++;

  // Test 7: Null/empty inputs
  total++;
  if (test("Null input returns null", () => {
    return normalizeHost(null) === null;
  })) passed++;

  total++;
  if (test("Undefined input returns null", () => {
    return normalizeHost(undefined) === null;
  })) passed++;

  total++;
  if (test("Empty string returns null", () => {
    return normalizeHost("") === null;
  })) passed++;

  // Test 8: inferCompanyHostFromJobUrls
  total++;
  if (test("inferCompanyHostFromJobUrls - valid src", () => {
    return inferCompanyHostFromJobUrls("https://example.com/jobs", null) === "example.com";
  })) passed++;

  total++;
  if (test("inferCompanyHostFromJobUrls - valid app", () => {
    return inferCompanyHostFromJobUrls(null, "https://example.com/apply") === "example.com";
  })) passed++;

  total++;
  if (test("inferCompanyHostFromJobUrls - src takes precedence", () => {
    return inferCompanyHostFromJobUrls("https://example.com/jobs", "https://other.com/apply") === "example.com";
  })) passed++;

  total++;
  if (test("inferCompanyHostFromJobUrls - aggregator rejected", () => {
    return inferCompanyHostFromJobUrls("https://lever.co/jobs", null) === null;
  })) passed++;

  total++;
  if (test("inferCompanyHostFromJobUrls - null inputs", () => {
    return inferCompanyHostFromJobUrls(null, null) === null;
  })) passed++;

  // Test 9: Fallback order simulation (linkedin/careers/website)
  total++;
  if (test("Fallback order - linkedin_url blocked, falls back to careers", () => {
    const linkedin = parseHost("https://www.linkedin.com/company/example");
    const careers = parseHost("https://careers.example.com");
    const website = parseHost("https://example.com");
    const result = linkedin || careers || website;
    // linkedin.com is now blocked, so it should fall back to careers
    return result === "example.com"; // careers.example.com -> example.com (eTLD+1)
  })) passed++;

  total++;
  if (test("Fallback order - careers_url as fallback", () => {
    const linkedin = normalizeHost(null);
    const careers = normalizeHost("https://careers.example.com");
    const website = normalizeHost("https://example.com");
    const result = linkedin || careers || website;
    return result === "careers.example.com";
  })) passed++;

  total++;
  if (test("Fallback order - website_url as last resort", () => {
    const linkedin = normalizeHost(null);
    const careers = normalizeHost(null);
    const website = normalizeHost("https://example.com");
    const result = linkedin || careers || website;
    return result === "example.com";
  })) passed++;

  total++;
  if (test("Fallback order - all null returns null", () => {
    const linkedin = normalizeHost(null);
    const careers = normalizeHost(null);
    const website = normalizeHost(null);
    const result = linkedin || careers || website;
    return result === null;
  })) passed++;

  // Test 10: Social hosts blocked
  total++;
  if (test("Social hosts blocked - linkedin.com", () => {
    return parseHost("linkedin.com") === null;
  })) passed++;

  total++;
  if (test("Social hosts blocked - facebook.com", () => {
    return parseHost("facebook.com") === null;
  })) passed++;

  total++;
  if (test("Social hosts blocked - x.com", () => {
    return parseHost("x.com") === null;
  })) passed++;

  total++;
  if (test("Social hosts blocked - twitter.com", () => {
    return parseHost("twitter.com") === null;
  })) passed++;

  total++;
  if (test("Social hosts blocked - medium.com", () => {
    return parseHost("medium.com") === null;
  })) passed++;

  total++;
  if (test("Social hosts blocked - notion.site", () => {
    return parseHost("notion.site") === null;
  })) passed++;

  total++;
  if (test("Social hosts blocked - substack.com", () => {
    return parseHost("substack.com") === null;
  })) passed++;

  total++;
  if (test("Social hosts blocked - angel.co", () => {
    return parseHost("angel.co") === null;
  })) passed++;

  total++;
  if (test("Social hosts blocked - glassdoor.com", () => {
    return parseHost("glassdoor.com") === null;
  })) passed++;

  // Test 11: eTLD+1 parsing
  total++;
  if (test("eTLD+1 parsing - people-voyage-prive.com → people-voyage-prive.com", () => {
    return parseHost("people-voyage-prive.com") === "people-voyage-prive.com";
  })) passed++;

  total++;
  if (test("eTLD+1 parsing - subdomain.company.co.uk → company.co.uk", () => {
    return parseHost("subdomain.company.co.uk") === "company.co.uk";
  })) passed++;

  total++;
  if (test("eTLD+1 parsing - www.example.com → example.com", () => {
    return parseHost("www.example.com") === "example.com";
  })) passed++;

  total++;
  if (test("eTLD+1 parsing - https://subdomain.example.com/path → example.com", () => {
    return parseHost("https://subdomain.example.com/path") === "example.com";
  })) passed++;

  total++;
  if (test("eTLD+1 parsing - blog.company.com → company.com", () => {
    return parseHost("blog.company.com") === "company.com";
  })) passed++;

  // Test 12: isBlockedHost function
  total++;
  if (test("isBlockedHost - linkedin.com", () => {
    return isBlockedHost("linkedin.com") === true;
  })) passed++;

  total++;
  if (test("isBlockedHost - lever.co", () => {
    return isBlockedHost("lever.co") === true;
  })) passed++;

  total++;
  if (test("isBlockedHost - example.com", () => {
    return isBlockedHost("example.com") === false;
  })) passed++;

  // Test 13: parseHost with blocked hosts in URLs
  total++;
  if (test("parseHost - https://www.linkedin.com/company/example → null", () => {
    return parseHost("https://www.linkedin.com/company/example") === null;
  })) passed++;

  total++;
  if (test("parseHost - https://jobs.lever.co/company → null", () => {
    return parseHost("https://jobs.lever.co/company") === null;
  })) passed++;

  total++;
  if (test("parseHost - https://careers.example.com → example.com", () => {
    return parseHost("https://careers.example.com") === "example.com";
  })) passed++;

  // Test 14: inferHostFromName
  total++;
  if (test("inferHostFromName - 'Blockchain.com' → blockchain.com", () => {
    return inferHostFromName("Blockchain.com") === "blockchain.com";
  })) passed++;

  total++;
  if (test("inferHostFromName - 'Monzo' → null (no domain pattern)", () => {
    return inferHostFromName("Monzo") === null;
  })) passed++;

  total++;
  if (test("inferHostFromName - 'people-voyage-prive.com' → people-voyage-prive.com", () => {
    return inferHostFromName("people-voyage-prive.com") === "people-voyage-prive.com";
  })) passed++;

  total++;
  if (test("inferHostFromName - 'Company Name Inc.' → null", () => {
    return inferHostFromName("Company Name Inc.") === null;
  })) passed++;

  total++;
  if (test("inferHostFromName - 'Tech at example.io' → example.io", () => {
    return inferHostFromName("Tech at example.io") === "example.io";
  })) passed++;

  total++;
  if (test("inferHostFromName - null input → null", () => {
    return inferHostFromName(null) === null;
  })) passed++;

  total++;
  if (test("inferHostFromName - 'linkedin.com' (blocked) → null", () => {
    return inferHostFromName("linkedin.com") === null;
  })) passed++;

  // Test 15: Logo provider upgrade/downgrade logic
  console.log("\n--- Logo Provider Tests ---");

  const { shouldUpdateLogo, getLogoSource } = require("@/lib/media/logo");

  // Test: Always update when current is null
  total++;
  if (test("shouldUpdateLogo - null → google (always update)", () => {
    return shouldUpdateLogo(null, "https://www.google.com/s2/favicons?domain=example.com&sz=128") === true;
  })) passed++;

  total++;
  if (test("shouldUpdateLogo - null → duckduckgo (always update)", () => {
    return shouldUpdateLogo(null, "https://icons.duckduckgo.com/ip3/example.com.ico") === true;
  })) passed++;

  total++;
  if (test("shouldUpdateLogo - null → logo.dev (always update)", () => {
    return shouldUpdateLogo(null, "https://logo.dev/example.com") === true;
  })) passed++;

  // Test: Upgrade from google to duckduckgo (allowed)
  total++;
  if (test("shouldUpdateLogo - google → duckduckgo (upgrade allowed)", () => {
    const current = "https://www.google.com/s2/favicons?domain=example.com&sz=128";
    const newUrl = "https://icons.duckduckgo.com/ip3/example.com.ico";
    return shouldUpdateLogo(current, newUrl) === true;
  })) passed++;

  // Test: Upgrade from google to logo.dev (allowed)
  total++;
  if (test("shouldUpdateLogo - google → logo.dev (upgrade allowed)", () => {
    const current = "https://www.google.com/s2/favicons?domain=example.com&sz=128";
    const newUrl = "https://logo.dev/example.com";
    return shouldUpdateLogo(current, newUrl) === true;
  })) passed++;

  // Test: Upgrade from duckduckgo to logo.dev (allowed)
  total++;
  if (test("shouldUpdateLogo - duckduckgo → logo.dev (upgrade allowed)", () => {
    const current = "https://icons.duckduckgo.com/ip3/example.com.ico";
    const newUrl = "https://logo.dev/example.com";
    return shouldUpdateLogo(current, newUrl) === true;
  })) passed++;

  // Test: Downgrade from duckduckgo to google (forbidden)
  total++;
  if (test("shouldUpdateLogo - duckduckgo → google (downgrade forbidden)", () => {
    const current = "https://icons.duckduckgo.com/ip3/example.com.ico";
    const newUrl = "https://www.google.com/s2/favicons?domain=example.com&sz=128";
    return shouldUpdateLogo(current, newUrl) === false;
  })) passed++;

  // Test: Downgrade from logo.dev to google (forbidden)
  total++;
  if (test("shouldUpdateLogo - logo.dev → google (downgrade forbidden)", () => {
    const current = "https://logo.dev/example.com";
    const newUrl = "https://www.google.com/s2/favicons?domain=example.com&sz=128";
    return shouldUpdateLogo(current, newUrl) === false;
  })) passed++;

  // Test: Downgrade from logo.dev to duckduckgo (forbidden)
  total++;
  if (test("shouldUpdateLogo - logo.dev → duckduckgo (downgrade forbidden)", () => {
    const current = "https://logo.dev/example.com";
    const newUrl = "https://icons.duckduckgo.com/ip3/example.com.ico";
    return shouldUpdateLogo(current, newUrl) === false;
  })) passed++;

  // Test: Same source, different URL (should update)
  total++;
  if (test("shouldUpdateLogo - google → google (different URL, should update)", () => {
    const current = "https://www.google.com/s2/favicons?domain=example.com&sz=64";
    const newUrl = "https://www.google.com/s2/favicons?domain=example.com&sz=128";
    return shouldUpdateLogo(current, newUrl) === true;
  })) passed++;

  // Test: Same source, same URL (should not update)
  total++;
  if (test("shouldUpdateLogo - google → google (same URL, should not update)", () => {
    const current = "https://www.google.com/s2/favicons?domain=example.com&sz=128";
    const newUrl = "https://www.google.com/s2/favicons?domain=example.com&sz=128";
    return shouldUpdateLogo(current, newUrl) === false;
  })) passed++;

  // Test: getLogoSource function
  total++;
  if (test("getLogoSource - google URL detected", () => {
    return getLogoSource("https://www.google.com/s2/favicons?domain=example.com&sz=128") === "google";
  })) passed++;

  total++;
  if (test("getLogoSource - duckduckgo URL detected", () => {
    return getLogoSource("https://icons.duckduckgo.com/ip3/example.com.ico") === "duckduckgo";
  })) passed++;

  total++;
  if (test("getLogoSource - logo.dev URL detected", () => {
    return getLogoSource("https://logo.dev/example.com") === "logo.dev";
  })) passed++;

  total++;
  if (test("getLogoSource - img.logo.dev URL detected", () => {
    return getLogoSource("https://img.logo.dev/example.com") === "logo.dev";
  })) passed++;

  total++;
  if (test("getLogoSource - null returns 'none'", () => {
    return getLogoSource(null) === "none";
  })) passed++;

  total++;
  if (test("getLogoSource - unknown URL returns 'none'", () => {
    return getLogoSource("https://example.com/logo.png") === "none";
  })) passed++;

  // Test 16: Generated logo source detection
  console.log("\n--- Generated Logo Tests ---");

  total++;
  if (test("getLogoSource - generated SVG data URL detected", () => {
    return getLogoSource("data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4Ij48L3N2Zz4=") === "generated";
  })) passed++;

  // Test 17: shouldUpdateLogo with 'generated' source
  total++;
  if (test("shouldUpdateLogo - null → generated (always update)", () => {
    return shouldUpdateLogo(null, "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4Ij48L3N2Zz4=") === true;
  })) passed++;

  total++;
  if (test("shouldUpdateLogo - generated → google (upgrade allowed)", () => {
    const current = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4Ij48L3N2Zz4=";
    const newUrl = "https://www.google.com/s2/favicons?domain=example.com&sz=128";
    return shouldUpdateLogo(current, newUrl) === true;
  })) passed++;

  total++;
  if (test("shouldUpdateLogo - generated → duckduckgo (upgrade allowed)", () => {
    const current = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4Ij48L3N2Zz4=";
    const newUrl = "https://icons.duckduckgo.com/ip3/example.com.ico";
    return shouldUpdateLogo(current, newUrl) === true;
  })) passed++;

  total++;
  if (test("shouldUpdateLogo - generated → logo.dev (upgrade allowed)", () => {
    const current = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4Ij48L3N2Zz4=";
    const newUrl = "https://logo.dev/example.com";
    return shouldUpdateLogo(current, newUrl) === true;
  })) passed++;

  total++;
  if (test("shouldUpdateLogo - google → generated (downgrade forbidden)", () => {
    const current = "https://www.google.com/s2/favicons?domain=example.com&sz=128";
    const newUrl = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4Ij48L3N2Zz4=";
    return shouldUpdateLogo(current, newUrl) === false;
  })) passed++;

  total++;
  if (test("shouldUpdateLogo - duckduckgo → generated (downgrade forbidden)", () => {
    const current = "https://icons.duckduckgo.com/ip3/example.com.ico";
    const newUrl = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4Ij48L3N2Zz4=";
    return shouldUpdateLogo(current, newUrl) === false;
  })) passed++;

  total++;
  if (test("shouldUpdateLogo - logo.dev → generated (downgrade forbidden)", () => {
    const current = "https://logo.dev/example.com";
    const newUrl = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4Ij48L3N2Zz4=";
    return shouldUpdateLogo(current, newUrl) === false;
  })) passed++;

  console.log(`\n📊 Test Results: ${passed}/${total} passed`);

  if (passed === total) {
    console.log("✅ All tests passed!");
    process.exit(0);
  } else {
    console.log("❌ Some tests failed");
    process.exit(1);
  }
}

runTests();

