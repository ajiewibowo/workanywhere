// lib/programmatic/enrichment/phase28-cleaner.ts
// Remove leftover MOCK templates / instructions from Phase 28

export function cleanPhase28Templates(markdown: string): string {
    if (!markdown) return markdown;
  
    const LINES = markdown.split("\n");
  
    const cleaned = LINES.filter((line) => {
      const lower = line.toLowerCase();
  
      if (lower.includes("enhanced section (mock)")) return false;
      if (lower.includes("generate a concise")) return false;
      if (lower.startsWith("rules:")) return false;
      if (lower.startsWith("max ")) return false;
      if (lower.includes("objective")) return false;
      if (lower.includes("focus only")) return false;
      if (lower.includes("core skills for this role")) return false;
      if (lower.includes("write a concise")) return false;
  
      return true;
    });
  
    return cleaned.join("\n").trim();
  }
  