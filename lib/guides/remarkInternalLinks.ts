import { visit } from "unist-util-visit";
import type { Root, Paragraph, Text } from "mdast";

type InternalLinkEntry = {
  phrase: string;
  slug: string;
  variants?: string[];
};

// ✅ 20 mapping soft-match langsung di sini
const INTERNAL_LINK_MAP: InternalLinkEntry[] = [
  {
    phrase: "async work",
    slug: "async-work-best-practices",
    variants: [
      "async communication",
      "asynchronous work",
      "asynchronous communication",
      "async collaboration",
      "async culture",
      "async workflows",
      "work asynchronously",
      "async-first teams",
    ],
  },
  {
    phrase: "remote interviews",
    slug: "ace-remote-interviews",
    variants: [
      "remote interview tips",
      "remote interview preparation",
      "ace your remote interview",
      "video interview tips",
      "zoom interview tips",
      "online interview tips",
    ],
  },
  {
    phrase: "digital nomads",
    slug: "best-countries-digital-nomads",
    variants: [
      "digital nomad destinations",
      "countries for digital nomads",
      "best countries for remote workers",
      "nomad friendly countries",
      "remote worker destinations",
      "digital nomad visas",
    ],
  },
  {
    phrase: "remote work tools",
    slug: "best-tools-remote-work",
    variants: [
      "tools for remote teams",
      "apps for remote work",
      "remote team software",
      "distributed team tools",
      "productivity tools for remote work",
    ],
  },
  {
    phrase: "remote job boards",
    slug: "best-remote-job-boards",
    variants: [
      "sites to find remote jobs",
      "best sites for remote work",
      "remote job websites",
      "remote job platforms",
      "where to find remote jobs",
    ],
  },
  {
    phrase: "remote careers",
    slug: "best-remote-careers",
    variants: [
      "best careers for remote work",
      "popular remote careers",
      "high paying remote careers",
      "remote friendly careers",
    ],
  },
  {
    phrase: "entry level remote jobs",
    slug: "best-entry-level-remote-jobs",
    variants: [
      "junior remote jobs",
      "no experience remote jobs",
      "beginners remote jobs",
      "first remote job",
      "remote jobs for students",
    ],
  },
  {
    phrase: "online courses for remote work",
    slug: "best-online-courses-remote-work",
    variants: [
      "courses for remote workers",
      "online classes for remote skills",
      "learn remote work skills",
      "training for remote work",
      "online learning for remote careers",
    ],
  },
  {
    phrase: "time zone overlap",
    slug: "time-zone-overlap-strategies",
    variants: [
      "working across time zones",
      "time zone challenges",
      "timezone differences",
      "overlapping hours",
      "global team timezone",
      "managing time zones in remote teams",
    ],
  },
  {
    phrase: "remote salary negotiation",
    slug: "remote-salary-negotiation",
    variants: [
      "negotiate remote salary",
      "negotiate pay for remote job",
      "remote compensation negotiation",
      "discussing salary for remote role",
    ],
  },
  {
    phrase: "remote job search",
    slug: "find-remote-jobs-effectively",
    variants: [
      "how to find remote jobs",
      "searching for remote roles",
      "remote job hunting",
      "job search tips for remote work",
    ],
  },
  {
    phrase: "remote productivity",
    slug: "remote-productivity-tips",
    variants: [
      "stay productive while working remotely",
      "productivity tips for remote workers",
      "focus when working from home",
      "manage distractions at home",
    ],
  },
  {
    phrase: "productivity tips",
    slug: "productivity-tips-remote-workers",
    variants: [
      "productivity tips",
      "tips to be more productive",
      "work productivity tips",
      "remote work productivity hacks",
    ],
  },
  {
    phrase: "remote work visas",
    slug: "remote-work-visas",
    variants: [
      "digital nomad visas",
      "visa for remote workers",
      "countries with nomad visa",
      "long stay visa for remote work",
    ],
  },
  {
    phrase: "remote project management",
    slug: "how-to-become-a-remote-project-manager",
    variants: [
      "remote project manager",
      "managing projects remotely",
      "project management in remote teams",
      "remote PM role",
    ],
  },
  {
    phrase: "transition to remote work",
    slug: "how-to-transition-to-remote-work",
    variants: [
      "transition into remote work",
      "move to remote work",
      "switching to remote work",
      "start working remotely",
    ],
  },
  {
    phrase: "remote software engineer",
    slug: "how-to-become-a-remote-software-engineer",
    variants: [
      "remote software engineering",
      "remote developer career",
      "becoming a remote engineer",
      "remote programming jobs",
    ],
  },
  {
    phrase: "remote resume",
    slug: "remote-resume-guide",
    variants: [
      "resume for remote jobs",
      "cv for remote roles",
      "remote-friendly resume",
      "optimize resume for remote work",
    ],
  },
  {
    phrase: "remote cover letter",
    slug: "remote-cover-letter-guide",
    variants: [
      "cover letter for remote jobs",
      "remote job cover letter",
      "writing a remote cover letter",
      "cover letter for remote role",
    ],
  },
  {
    phrase: "upskill for remote tech",
    slug: "upskill-for-remote-tech",
    variants: [
      "upskill for remote jobs",
      "learn new tech skills for remote work",
      "upskilling for remote career",
      "remote tech skills",
    ],
  },
];

const MAX_LINKS_PER_DOCUMENT = 10;

/**
 * Phase 2 – Soft Match Engine (simple & robust)
 */
export function remarkInternalLinks() {
  return (tree: Root) => {
    let totalLinksAdded = 0;

    visit(tree, "paragraph", (node: Paragraph) => {
      if (!node.children || totalLinksAdded >= MAX_LINKS_PER_DOCUMENT) return;

      for (let i = 0; i < node.children.length; i++) {
        if (totalLinksAdded >= MAX_LINKS_PER_DOCUMENT) break;

        const child: any = node.children[i];
        if (child.type !== "text" || typeof child.value !== "string") continue;

        const original = child.value as string;
        const lower = original.toLowerCase();

        for (const entry of INTERNAL_LINK_MAP) {
          if (totalLinksAdded >= MAX_LINKS_PER_DOCUMENT) break;

          const patterns = [
            ...(entry.variants || []).map((v) => v.toLowerCase()),
            entry.phrase.toLowerCase(),
          ];      

          for (const pattern of patterns) {
            if (!pattern) continue;

            const idx = lower.indexOf(pattern);
            if (idx === -1) continue;

            const before = original.slice(0, idx);
            const match = original.slice(idx, idx + pattern.length);
            const after = original.slice(idx + pattern.length);

            const newNodes: any[] = [];
            if (before) newNodes.push({ type: "text", value: before });

            newNodes.push({
              type: "link",
              url: `/guides/${entry.slug}`,
              children: [{ type: "text", value: match }],
            });

            if (after) newNodes.push({ type: "text", value: after });

            node.children.splice(i, 1, ...newNodes);

            totalLinksAdded += 1;

            // Satu link per paragraf cukup, lanjut ke paragraf berikutnya
            return;
          }
        }
      }
    });
  };
}

export default remarkInternalLinks;
