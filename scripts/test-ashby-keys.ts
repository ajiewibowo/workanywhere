import axios from "axios";
import slugify from "slugify";

const companies = [
  "Mercor",
  "Strada",
  "Deel",
  "Gallagher",
  "Braintrust",
  "LILT AI",
  "Maximus",
  "AbbVie",
  "Amentum",
  "Flock Safety",
  "Truelogic Software",
  "Dandy",
  "Iron Mountain",
  "Ramp", 
  "Peraton",
  "Machinify",
  "Confluent",
  "Jerry",
  "Scale Army Careers",
  "hims & hers",
  "Mapbox",
  "Vanta",
  "Whatnot",
  "Snowflake",
  "Lemonade",
  "IntusCare",
  "LM Studio",
  "Latent",
  "Lead Bank",
  "LeadSimple",
  "LeanData",
  "Leavitt Group",
  "Knowtex",
  "Levelpath",
  "Lightdash",
  "Lightspark",
  "Lindus Health",
  "LiveFlow",
  "LucidLink",
  "Lumen Energy",
  "Lyric",
  "MOXFIVE",
  "Kilo Code",
  "Madhive",
  "Magic Eden",
  "Jordan Digital Marketing",
  "Joist AI",
  "Invert",
  "LG Ad Solutions"
];

export type AshbyTestResult =
  | { ok: true; jobs: number; url: string; key: string }
  | { ok: false; error: string; statusCode?: number };

export interface CompanyKeyInput {
  company_name: string;
  company_domain?: string | null;
}

export function buildAshbyKeyCandidates(company: CompanyKeyInput): string[] {
  const candidates: string[] = [];
  const name = company.company_name;
  
  // Generate from company name
  const slug = slugify(name, { lower: true });
  candidates.push(slug);
  candidates.push(slug.replace(/[^a-z0-9]/g, ""));
  candidates.push(slug.split("-")[0]);
  if (slug.split("-").length > 1) {
    candidates.push(slug.split("-").slice(0, 2).join(""));
  }
  
  // Generate from domain if available
  if (company.company_domain) {
    try {
      const domain = company.company_domain.toLowerCase();
      // Remove protocol if present
      const cleanDomain = domain.replace(/^https?:\/\//, "");
      // Remove www. if present
      const noWww = cleanDomain.replace(/^www\./, "");
      // Extract domain without TLD
      const domainParts = noWww.split(".");
      if (domainParts.length > 0) {
        const mainDomain = domainParts[0];
        candidates.push(mainDomain);
        // Also try slugified version of main domain
        const domainSlug = slugify(mainDomain, { lower: true });
        if (domainSlug !== mainDomain) {
          candidates.push(domainSlug);
        }
      }
    } catch (e) {
      // Ignore domain parsing errors
    }
  }
  
  // Remove duplicates and empty strings
  return Array.from(new Set(candidates.filter((k) => k.length > 0)));
}

export async function testAshbyKey(
  companyName: string,
  key: string,
  timeoutMs = 6000
): Promise<AshbyTestResult> {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${key}?includeCompensation=true`;
  try {
    const res = await axios.get(url, { timeout: timeoutMs });
    if (res.status === 200 && res.data?.jobs) {
      return {
        ok: true,
        jobs: res.data.jobs.length,
        url,
        key,
      };
    }
    return {
      ok: false,
      error: `Invalid response format`,
      statusCode: res.status,
    };
  } catch (e: any) {
    if (e.response?.status === 404) {
      return {
        ok: false,
        error: "Not found",
        statusCode: 404,
      };
    }
    return {
      ok: false,
      error: e.message || "Request failed",
      statusCode: e.response?.status,
    };
  }
}

// Legacy function for backward compatibility
function generateKeys(name: string) {
  return buildAshbyKeyCandidates({ company_name: name });
}

// Legacy function for backward compatibility
async function testKey(company: string, key: string) {
  const result = await testAshbyKey(company, key);
  if (result.ok) {
    return { ok: true, jobs: result.jobs, key: result.key, url: result.url };
  }
  return null;
}

(async () => {
  console.log("🔍 Testing Ashby ATS keys...\n");

  for (const company of companies) {
    const keys = generateKeys(company);
    let found = null;

    for (const key of keys) {
      const result = await testKey(company, key);
      if (result) {
        found = result;
        break;
      }
    }

    if (found) {
      console.log(`✅ ${company} → KEY: ${found.key} (${found.jobs} jobs)`);
    } else {
      console.log(`❌ ${company} → No valid Ashby key`);
    }
  }
})();
