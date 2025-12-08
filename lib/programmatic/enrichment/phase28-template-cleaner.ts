// Phase 28 Template Cleaner V2
// Remove ALL residual template/prompt/instructions from enrichment stage.

export function cleanPhase28Templates(markdown: string): string {
    if (!markdown) return markdown;
  
    let text = markdown;
  
    // Remove lines that are 100% template instructions
    const templatePatterns = [
      /enhanced section.*mock/i,
      /generate a concise/i,
      /write a concise/i,
      /^rules:/i,
      /^max\s+\d+\s+words/i,
      /objective[, ]/i,
      /analytical tone/i,
      /focus only on/i,
      /core skills for this role/i,
      /mention:/i,
    ];
  
    text = text
      .split("\n")
      .filter((line) => {
        const lower = line.trim().toLowerCase();
        if (!lower) return true;
  
        // match template lines
        for (const pattern of templatePatterns) {
          if (pattern.test(lower)) return false;
        }
        return true;
      })
      .join("\n");
  
    // Remove fallback "unavailable" messages
    text = text
      .replace(/Remote demand.*unavailable\./gi, "")
      .replace(/Salary range data unavailable\./gi, "")
      .replace(/Hiring velocity data unavailable\./gi, "")
      .replace(/Typical tech stacks unavailable\./gi, "")
      .replace(/Max 120 words\./gi, "")
      .replace(/Max 80 words\./gi, "");

    // Remove empty sections like:
    // ## Skill Insights
    // (then nothing else)
    text = text.replace(/(#+\s*skill insights)\s*$/gim, "");
    text = text.replace(/(#+\s*market signals)\s*$/gim, "");
    text = text.replace(/(#+\s*market facts)\s*$/gim, "");
  
    return text.trim();
  }
  