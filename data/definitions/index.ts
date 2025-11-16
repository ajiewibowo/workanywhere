import fs from "fs";
import path from "path";

export interface DefinitionEntry {
  title: string;
  slug: string;
  excerpt: string;
  sections: {
    heading: string;
    content?: string;
    items?: string[];
  }[];
  related?: string[];
}

const definitionsDir = path.join(process.cwd(), "data/definitions");

export function getAllDefinitions(): DefinitionEntry[] {
  const files = fs.readdirSync(definitionsDir);
  return files
    .filter((f) => f.endsWith(".json"))
    .map((file) => {
      const raw = fs.readFileSync(path.join(definitionsDir, file), "utf8");
      return JSON.parse(raw) as DefinitionEntry;
    });
}

export function getDefinitionBySlug(slug: string): DefinitionEntry | null {
  const file = path.join(definitionsDir, `${slug}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function getDefinitionsBySlugs(slugs: string[]): DefinitionEntry[] {
  const allDefs = getAllDefinitions();
  const bySlug = new Map(allDefs.map((def) => [def.slug, def]));
  return slugs
    .map((slug) => bySlug.get(slug))
    .filter((def): def is DefinitionEntry => Boolean(def));
}
