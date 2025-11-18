import Link from "next/link";
import { Rss, Twitter } from "lucide-react";
import { SKILL_PAGES } from "@/lib/config/skill-pages";
import { FOOTER_SKILL_CONFIG } from "@/lib/skillFooterConfig";
import { getTopSkillsForFooter } from "@/lib/skills";

const categoryPages = SKILL_PAGES.filter((p) => p.kind === "category");

export async function SiteFooter() {
  const currentYear = new Date().getFullYear();
  
  // Fetch top skills dynamically based on job counts
  const skills = await getTopSkillsForFooter(FOOTER_SKILL_CONFIG, 20);

  return (
    <footer className="border-t border-border bg-background text-muted-foreground">
      <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        {/* Main Grid - 4 columns on desktop, 1 column on mobile */}
        <div className="grid gap-10 md:grid-cols-4">
          {/* Column 1 - Brand / Tagline */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-foreground">
                WorkAnywhere.pro
              </span>
            </div>
            <p className="text-sm">
              Remote jobs for people who work without borders. <br />
              Build your career — from anywhere.
            </p>
            <p className="text-xs italic text-muted-foreground">
              &ldquo;Work isn&apos;t a place anymore — it&apos;s freedom.&rdquo;
              <br />
              <span className="not-italic">— Ajie Wibowo, founder</span>
            </p>

            <div className="mt-4 space-y-3 text-sm">
              <div>
                <h3 className="mb-1 font-semibold text-foreground">Guides</h3>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>
                    <Link href="/guides" className="hover:underline">
                      All guides
                    </Link>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <Link href="/guides/best-remote-job-boards" className="hover:underline">
                      Best Remote Job Boards in 2025
                    </Link>
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                      New
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <Link href="/guides/how-to-find-remote-jobs" className="hover:underline">
                      How to Find Remote Jobs Effectively
                    </Link>
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                      New
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <Link
                      href="/guides/remote-software-engineer-jobs"
                      className="hover:underline"
                    >
                      Remote Software Engineer Jobs: A Practical Guide
                    </Link>
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                      New
                    </span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="mb-1 font-semibold text-foreground">Tools</h3>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>
                    <Link href="/tools/remote-savings-calculator" className="hover:underline">
                      Remote Savings Calculator
                    </Link>
                  </li>
                  <li>
                    <Link href="/tools/time-zone-overlap" className="hover:underline">
                      Time Zone Overlap Calculator
                    </Link>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <Link href="/knowledge-graph" className="hover:underline">
                      Remote Work Knowledge Graph
                    </Link>
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                      New
                    </span>
                  </li>
                  <li>
                    <Link href="/knowledge-graph/api" className="hover:underline">
                      Knowledge Graph API
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Column 2 - Browse */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Browse
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {categoryPages.map((page) => (
                <li key={page.slug}>
                  <Link
                    href={`/remote-jobs/${page.slug}`}
                    className="hover:text-foreground transition-colors duration-150"
                  >
                    {page.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/"
                  className="hover:text-foreground transition-colors duration-150"
                >
                  See all remote jobs
                </Link>
              </li>
            </ul>

            <h4 className="mt-5 text-xs font-semibold uppercase tracking-wide text-foreground">
              Companies
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/companies"
                  className="hover:text-foreground transition-colors duration-150"
                >
                  Remote-first companies
                </Link>
              </li>
              <li>
                <Link
                  href="/companies"
                  className="hover:text-foreground transition-colors duration-150"
                >
                  US companies hiring globally
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3 - Browse by Skills */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Browse by skills
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {skills.map((skill) => (
                <li key={skill.slug}>
                  <Link
                    href={`/remote-jobs/${skill.slug}`}
                    className="hover:text-foreground transition-colors duration-150"
                  >
                    {skill.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4 - Newsletter / CTA */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Stay in the loop
            </h3>
            <p className="text-sm">
              Get the latest curated remote jobs in your inbox every week.
            </p>
            <Link
              href="/newsletter"
              className="inline-flex items-center justify-center rounded-md border border-border bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity duration-150"
            >
              Subscribe to the newsletter
            </Link>
            <div className="mt-4 space-y-2">
              <p className="text-sm text-muted-foreground">
                Prefer using an RSS reader?
              </p>
              <Link
                href="/rss"
                className="group inline-flex items-center text-sm font-medium text-primary hover:underline cursor-pointer transition-colors duration-150"
              >
                <Rss className="w-4 h-4 mr-2 text-primary group-hover:scale-110 transition-transform duration-150" />
                Explore our RSS Feeds
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Row - Copyright + Social */}
        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
          {/* Left: copyright + links */}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>© {currentYear} WorkAnywhere.pro</span>
            <span>·</span>
            <Link href="/about" className="hover:text-foreground transition-colors duration-150">
              About
            </Link>
            <span>·</span>
            <Link href="/contact" className="hover:text-foreground transition-colors duration-150">
              Contact
            </Link>
            <span>·</span>
            <Link href="/privacy" className="hover:text-foreground transition-colors duration-150">
              Privacy
            </Link>
            <span>·</span>
            <Link href="/terms" className="hover:text-foreground transition-colors duration-150">
              Terms
            </Link>
            <span>·</span>
            <Link href="/disclaimer" className="hover:text-foreground transition-colors duration-150">
              Disclaimer
            </Link>
            <span>·</span>
            <Link href="/definitions" className="hover:text-foreground transition-colors duration-150">
              Glossary
            </Link>
            <span>·</span>
            <Link href="/knowledge-graph" className="hover:text-foreground transition-colors duration-150">
              Knowledge Graph
            </Link>
          </p>
          {/* Middle: keep existing tagline text */}
          <p className="text-center md:text-left">
            🌍 Remote-first • Indie-built • Made with ❤️ in Indonesia.
          </p>
          {/* Right: Twitter icon only */}
          <div className="flex justify-center md:justify-end">
            <a
              href="https://twitter.com/ajiewibowo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow WorkAnywhere.pro on Twitter"
              className="inline-flex items-center justify-center rounded-full border border-border p-2 hover:bg-muted transition-colors duration-150"
            >
              <Twitter className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

