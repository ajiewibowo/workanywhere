// lib/programmatic/validator/jsonld-validator.ts
// Validate JSON-LD presence + structure for each role page
// Used by CLI: qa/jsonld-bulk-validator.ts

import fetch from "node-fetch";

export type JsonLdResult = {
  slug: string;
  ok: boolean;
  errors: string[];
};

export async function validateJsonLd(slug: string): Promise<JsonLdResult> {
  const url = `https://workanywhere.pro/roles/${slug}`;
  const errors: string[] = [];

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "WA-Pro-Validator/1.0" }
    });

    if (!res.ok) {
      return { slug, ok: false, errors: [`HTTP ${res.status}`] };
    }

    const html = await res.text();

    // Look for <script type="application/ld+json">
    const ldStart = html.indexOf(`application/ld+json`);

    if (ldStart === -1) {
      errors.push("Missing JSON-LD script tag");
      return { slug, ok: false, errors };
    }

    const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);

    if (!match) {
      errors.push("JSON-LD script tag malformed");
      return { slug, ok: false, errors };
    }

    try {
      JSON.parse(match[1]);
    } catch (e) {
      errors.push("Invalid JSON in JSON-LD block");
    }

    return { slug, ok: errors.length === 0, errors };
  } catch (e) {
    return { slug, ok: false, errors: [String(e)] };
  }
}
