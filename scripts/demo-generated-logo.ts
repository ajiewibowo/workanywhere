// Demo script to show what generated SVG logos look like
// Run with: npx tsx scripts/demo-generated-logo.ts

import { getCompanyLogoUrl } from "@/lib/media/logo";
import { writeFileSync } from "fs";

async function demoGeneratedLogo() {
  console.log("🎨 Generating Demo SVG Logos\n");

  const companies = [
    "Ashby",
    "Proxify AB",
    "inBeat Agency",
    "Upward Pathway",
    "WorkAnywhere",
  ];

  console.log("Generated logos for the following companies:\n");

  for (const name of companies) {
    const result = await getCompanyLogoUrl("invalid-domain", null, name);

    if (result.url?.startsWith("data:image/svg+xml;base64,")) {
      const base64 = result.url.split("base64,")[1];
      const svg = Buffer.from(base64, "base64").toString("utf8");

      // Extract metadata
      const initialsMatch = svg.match(/<text[^>]*>([^<]+)<\/text>/);
      const colorMatch = svg.match(/stop-color="([^"]+)"/);

      console.log(`📌 ${name}`);
      console.log(`   Initials: ${initialsMatch?.[1]}`);
      console.log(`   Color: ${colorMatch?.[1]}`);
      console.log(`   Data URL length: ${result.url.length} bytes`);
      console.log();

      // Save first SVG as example
      if (name === "Ashby") {
        const filename = "demo-ashby-logo.svg";
        writeFileSync(filename, svg);
        console.log(`   ✅ Saved example SVG to: ${filename}\n`);
      }
    }
  }

  console.log("Example SVG structure (Ashby):");
  const ashbyResult = await getCompanyLogoUrl("invalid", null, "Ashby");
  if (ashbyResult.url?.startsWith("data:image/svg+xml;base64,")) {
    const base64 = ashbyResult.url.split("base64,")[1];
    const svg = Buffer.from(base64, "base64").toString("utf8");
    console.log(svg);
  }

  console.log("\n✅ Demo complete!");
  console.log("\n💡 Usage in database:");
  console.log("   The full data:image/svg+xml;base64,... URL is stored directly in companies.logo_url");
  console.log("   Browsers can render this natively without any additional requests");
}

demoGeneratedLogo().catch(console.error);
