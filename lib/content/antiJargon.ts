const REPLACEMENTS: Array<[RegExp, string]> = [
  [/utilize/gi, "use"],
  [/leverag(e|ing|ed)/gi, "use"],
  [/facilitat(e|es|ed|ing)/gi, "help"],
  [/enable/gi, "allow"],
  [/capabilit(y|ies)/gi, "ability"],
  [/synergy/gi, "teamwork"],
  [/ecosystem/gi, "tools"],
  [/align(ment)?/gi, "match"],
  [/granular/gi, "detailed"],
  [/holistic/gi, "complete"],
  [/robust/gi, "strong"],
  [/streamlin(e|ed|ing)/gi, "simplify"],
  [/scalabl(e|ility)/gi, "scalable"],
  [/paradigm/gi, "model"],
  [/best[-\s]?in[-\s]?class/gi, "excellent"],
  [/mission[-\s]?critical/gi, "critical"],
  [/state[-\s]?of[-\s]?the[-\s]?art/gi, "advanced"],
  [/world[-\s]?class/gi, "great"],
  [/stakeholder(s)?/gi, "people"],
];

export function antiJargonSimplify(md: string): string {
  let out = md ?? "";
  for (const [pattern, rep] of REPLACEMENTS) {
    out = out.replace(pattern, rep);
  }
  return out;
}

