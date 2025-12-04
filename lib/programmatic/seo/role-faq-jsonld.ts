// lib/programmatic/seo/role-faq-jsonld.ts

export interface RoleFaqInput {
  title: string;
  /**
   * Skills utama role (boleh mix dari semantic + config).
   * Akan dipakai untuk menjawab "What skills are required..."
   */
  skills?: string[];
  /**
   * Apakah role ini secara natural cocok untuk remote?
   * Default: true (karena WA.pro fokus remote).
   */
  isRemoteNative?: boolean;
}

/**
 * Utility: normalisasi list skills
 * - buang null/empty
 * - trim
 * - deduplicate (case-insensitive sederhana)
 * - batasi max N skill
 */
function normalizeSkills(
  skills: string[] | undefined,
  max = 8
): string[] | undefined {
  if (!skills || skills.length === 0) return undefined;

  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of skills) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;

    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    result.push(trimmed);

    if (result.length >= max) break;
  }

  return result.length > 0 ? result : undefined;
}

/**
 * Utility: build Question + Answer block.
 */
function buildQuestion(name: string, answer: string) {
  return {
    "@type": "Question",
    name,
    acceptedAnswer: {
      "@type": "Answer",
      text: answer,
    },
  };
}

/**
 * Membangun object JSON-LD FAQPage untuk role page.
 *
 * Q&A template v1 (natural-language, generic tapi relevan):
 * 1) What does a {Role} do?
 * 2) Is {Role} suitable for remote work?
 * 3) What skills are required for a {Role}?
 */
export function buildRoleFaqJsonLd(
  input: RoleFaqInput
): Record<string, unknown> {
  const rawTitle = input.title.trim();
  const title = rawTitle.length > 0 ? rawTitle : "this role";

  const normalizedSkills = normalizeSkills(input.skills, 8);
  const skillsSnippet = normalizedSkills
    ? normalizedSkills.slice(0, 5).join(", ")
    : null;

  // Q1: What does a {Role} do?
  const q1 = `What does a ${title} do?`;
  const a1 = `A ${title} focuses on delivering value as part of a product or engineering team. Day-to-day work typically involves collaborating with teammates, contributing to features and improvements, and solving practical problems for users or customers. The exact responsibilities depend on the company, seniority, and tech stack.`;

  // Q2: Is {Role} suitable for remote work?
  const q2 = `Is ${title} suitable for remote work?`;
  const isRemoteNative = input.isRemoteNative ?? true;
  const a2 = isRemoteNative
    ? `${title} is highly suitable for remote work. Many companies now operate with distributed teams, async collaboration, and cloud-based tooling, which makes it easy for ${title.toLowerCase()} roles to work from anywhere as long as they have a stable internet connection and good communication habits.`
    : `${title} can sometimes be done remotely depending on the company and specific responsibilities. Some employers still prefer on-site or hybrid setups, while others support fully remote work with distributed teams.`;

  // Q3: What skills are required for a {Role}?
  const q3 = `What skills are required for a ${title}?`;
  const a3 = skillsSnippet
    ? `Core skills for a ${title} usually include ${skillsSnippet}, combined with strong problem-solving, communication, and collaboration abilities. Specific tools and frameworks may vary across companies, but the fundamentals remain valuable across most remote-friendly teams.`
    : `Core skills for a ${title} usually include solid technical or domain knowledge, strong problem-solving, communication, and collaboration abilities. Specific tools and frameworks may vary across companies, but the fundamentals remain valuable across most remote-friendly teams.`;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [buildQuestion(q1, a1), buildQuestion(q2, a2), buildQuestion(q3, a3)],
  };

  return schema;
}

/**
 * Helper untuk mengubah FAQPage object menjadi string JSON
 * yang siap di-inject ke:
 *
 * <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
 */
export function stringifyRoleFaqJsonLd(input: RoleFaqInput): string {
  const schema = buildRoleFaqJsonLd(input);
  return JSON.stringify(schema);
}
