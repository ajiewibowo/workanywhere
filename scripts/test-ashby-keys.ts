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

function generateKeys(name: string) {
  const slug = slugify(name, { lower: true });
  return [
    slug,
    slug.replace(/[^a-z0-9]/g, ""),
    slug.split("-")[0],
    slug.split("-").slice(0, 2).join(""),
  ];
}

async function testKey(company: string, key: string) {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${key}?includeCompensation=true`;
  try {
    const res = await axios.get(url, { timeout: 6000 });
    if (res.status === 200 && res.data?.jobs) {
      return { ok: true, jobs: res.data.jobs.length, key, url };
    }
  } catch (e: any) {
    if (e.response?.status === 404) return null;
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
