// lib/programmatic/ui-mapper/markdown-to-json.ts
import { RoleContent, defaultRoleContent } from "./schema";

function normalizeHeader(header: string) {
  return header.toLowerCase().trim();
}

/**
 * Map berbagai variasi heading Phase 26–30
 * ke section id canonical yang dipakai RoleContent.
 */
function mapHeaderToSectionId(raw: string): string | null {
  const h = normalizeHeader(raw);

  if (h.includes("role overview") || h === "overview") {
    return "overview";
  }
  if (h.includes("key responsibilities") || h.includes("responsibilities")) {
    return "responsibilities";
  }
  if (h.includes("required skills") || h.includes("skills")) {
    return "skills";
  }
  if (h.includes("benefits of remote work") || h.startsWith("benefits")) {
    return "benefits";
  }
  if (h.includes("market facts")) {
    return "market facts";
  }
  if (h.includes("market signals")) {
    return "market signals";
  }
  if (h.includes("related roles")) {
    return "related roles";
  }
  if (h.includes("salary")) {
    return "salary";
  }

  return null;
}

function cleanListItem(line: string): string {
  // buang prefix bullet
  let text = line.replace(/^[-*]\s*/, "").trim();

  // kalau format [Label](/slug) → ambil Label saja
  const linkMatch = text.match(/^\[([^\]]+)]\([^)]*\)/);
  if (linkMatch) {
    text = linkMatch[1].trim();
  }

  // buang bold/italic markdown (**text**, *text*, __text__)
  text = text.replace(/\*\*/g, "");
  text = text.replace(/^[_*]+|[_*]+$/g, "");

  // kalau pattern "**Label:** desc" → ambil label + desc rapih
  const labelMatch = text.match(/^(.*?):\s*(.*)$/);
  if (labelMatch) {
    const label = labelMatch[1].trim();
    const desc = labelMatch[2].trim();
    // lo bisa pilih mau label aja, atau label + " – " + desc
    return `${label}: ${desc}`;
  }

  return text;
}

function parseList(block: string): string[] {
  return block
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("-") || line.startsWith("*"))
    .map(cleanListItem)
    .filter((line) => line.length > 0);
}

export function parseMarkdownToJSON(markdown: string): RoleContent {
  try {
    const sections: Record<string, string> = {};
    let current: string | null = null;

    markdown.split("\n").forEach((line) => {
      const headerMatch = line.match(/^##\s+(.*)/);
      if (headerMatch) {
        const sectionId = mapHeaderToSectionId(headerMatch[1]);
        if (sectionId) {
          current = sectionId;
          sections[current] = "";
          return;
        }
      }

      if (current) {
        sections[current] += line + "\n";
      }
    });

    const json: RoleContent = {
      ...defaultRoleContent,
      overview: (sections["overview"] || "").trim(),
      responsibilities: parseList(sections["responsibilities"] || ""),
      skills: parseList(sections["skills"] || ""),
      // marketFacts diisi dari Phase 28 → di-buildRoleContentFromEngine
      marketFacts: defaultRoleContent.marketFacts,
      marketSignals: (sections["market signals"] || "").trim(),
      relatedRoles: parseList(sections["related roles"] || ""),
      salary: defaultRoleContent.salary
    };

    return json;
  } catch (err) {
    console.error("[ui-mapper] failed to parse markdown:", err);
    return defaultRoleContent;
  }
}
