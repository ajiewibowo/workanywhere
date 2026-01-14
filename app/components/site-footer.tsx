import Link from "next/link";
import { Rss, Twitter } from "lucide-react";
import { SKILL_PAGES } from "@/lib/config/skill-pages";
import { FOOTER_SKILL_CONFIG } from "@/lib/skillFooterConfig";
import { getTopSkillsForFooter } from "@/lib/skills";
import { FooterAd } from "@/app/_components/ads/FooterAd";
import { getSkillPath } from "@/lib/programmatic/data/skill-map";

const categoryPages = SKILL_PAGES.filter((p) => p.kind === "category");

export async function SiteFooter() {
  const currentYear = new Date().getFullYear();
  
  // Fetch top skills dynamically based on job counts
  const skills = await getTopSkillsForFooter(FOOTER_SKILL_CONFIG, 20);

  return (
    <footer className="border-t border-border bg-background text-muted-foreground">
      {/* AdSense footer ad - only shows on public pages */}
      <FooterAd className="py-4" />
      
      <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        {/* Main Grid - 4 columns on desktop, 1 column on mobile */}
        <div className="grid gap-10 md:grid-cols-4">
          {/* Column 1 - Top Categories, Guides, Tools */}
          <div>
            {/* Top remote job categories */}
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground">
                Top remote job categories
              </h3>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li>
                  <Link
                    href="/remote-jobs/product-manager"
                    className="hover:text-foreground transition-colors duration-150"
                  >
                    Remote Product Manager Jobs
                  </Link>
                </li>
                <li>
                  <Link
                    href="/remote-jobs/customer-support"
                    className="hover:text-foreground transition-colors duration-150"
                  >
                    Remote Customer Support Jobs
                  </Link>
                </li>
                <li>
                  <Link
                    href="/remote-jobs/sales"
                    className="hover:text-foreground transition-colors duration-150"
                  >
                    Remote Sales Jobs
                  </Link>
                </li>
                <li>
                  <Link
                    href="/remote-jobs/marketing"
                    className="hover:text-foreground transition-colors duration-150"
                  >
                    Remote Marketing Jobs
                  </Link>
                </li>
              </ul>
            </div>

            {/* Guides and Tools */}
            <div className="mt-6 space-y-4 text-sm">
              <div>
                <h3 className="mb-1 font-semibold text-foreground">About</h3>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>
                    <Link href="/about" className="hover:text-foreground transition-colors duration-150">
                      What is WorkAnywhere.pro?
                    </Link>
                  </li>
                  <li>
                    <Link href="/how-it-works" className="hover:text-foreground transition-colors duration-150">
                      How it works
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="mb-1 font-semibold text-foreground">Guides</h3>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>
                    <Link href="/guides" className="hover:text-foreground transition-colors duration-150">
                      All guides
                    </Link>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <Link href="/guides/best-remote-job-boards" className="hover:text-foreground transition-colors duration-150">
                      Best Remote Job Boards in 2025
                    </Link>
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                      New
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <Link href="/guides/how-to-find-remote-jobs" className="hover:text-foreground transition-colors duration-150">
                      How to Find Remote Jobs Effectively
                    </Link>
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                      New
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <Link
                      href="/guides/remote-software-engineer-jobs"
                      className="hover:text-foreground transition-colors duration-150"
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
                    <Link href="/tools/job-title-normalizer" className="hover:text-foreground transition-colors duration-150">
                      Remote Job Title Normalizer
                    </Link>
                  </li>
                  <li>
                    <Link href="/tools/resume-keyword-extractor" className="hover:text-foreground transition-colors duration-150">
                      AI Resume Keyword Extractor
                    </Link>
                  </li>
                  <li>
                    <Link href="/tools/remote-savings-calculator" className="hover:text-foreground transition-colors duration-150">
                      Remote Savings Calculator
                    </Link>
                  </li>
                  <li>
                    <Link href="/tools/time-zone-overlap" className="hover:text-foreground transition-colors duration-150">
                      Time Zone Overlap Calculator
                    </Link>
                  </li>
                  <li>
                    <Link href="/tools/remote-after-tax-income-calculator" className="hover:text-foreground transition-colors duration-150">
                      Remote After-Tax Income Calculator
                    </Link>
                  </li>
                  <li>
                    <Link href="/tools/remote-job-offer-comparison" className="hover:text-foreground transition-colors duration-150">
                      Remote Job Offer Comparison Tool
                    </Link>
                  </li>
                  <li>
                    <Link href="/tools/remote-hourly-to-salary-calculator" className="hover:text-foreground transition-colors duration-150">
                      Remote Hourly to Salary Calculator
                    </Link>
                  </li>
                  <li>
                    <Link href="/tools/remote-salary-to-hourly-calculator" className="hover:text-foreground transition-colors duration-150">
                      Remote Salary to Hourly Calculator
                    </Link>
                  </li>
                  <li>
                    <Link href="/tools/1099-generator" className="hover:text-foreground transition-colors duration-150">
                      1099 Generator
                    </Link>
                  </li>
                  <li className="pt-1">
                    <Link href="/tools" className="hover:text-foreground transition-colors duration-150 text-xs">
                      All tools →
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
                    href={getSkillPath(skill.slug)}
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
            {/* Discord Invite */}
            <div className="mt-4">
              <Link
                href="https://discord.gg/g6S2DtA2KK"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center text-sm hover:text-foreground transition-colors duration-150"
              >
                {/* Discord Icon */}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-4 h-4 mr-2"
                >
                  <path d="M20.317 4.369a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.249a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037 19.736 19.736 0 00-4.885 1.515.07.07 0 00-.032.027C.533 9.045-.32 13.58.099 18.057a.082.082 0 00.031.055 19.9 19.9 0 005.993 3.03.076.076 0 00.084-.027c.461-.63.874-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.142 13.142 0 01-1.872-.892.077.077 0 01-.008-.128c.126-.095.252-.194.372-.295a.074.074 0 01.077-.01c3.927 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.009c.12.102.246.201.373.296a.077.077 0 01-.007.127c-.6.35-1.219.644-1.874.893a.076.076 0 00-.04.105c.36.699.773 1.365 1.225 1.995a.076.076 0 00.084.028 19.876 19.876 0 005.995-3.03.077.077 0 00.03-.054c.5-5.177-.838-9.673-3.548-13.66a.061.061 0 00-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.418 2.157-2.418 1.21 0 2.176 1.094 2.157 2.418 0 1.334-.955 2.419-2.157 2.419zm7.974 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.418 2.157-2.418 1.21 0 2.176 1.094 2.157 2.418 0 1.334-.947 2.419-2.157 2.419z" />
                </svg>

                Join our Discord — real-time job alerts

                {/* HOT badge */}
                <span
                  className="ml-2 inline-flex items-center rounded-full bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-400"
                >
                  🔥 HOT
                </span>
              </Link>
            </div>

            {/* Brand / Tagline */}
            <div className="mt-8 space-y-3">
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
            <Link href="/how-it-works" className="hover:text-foreground transition-colors duration-150">
              How it works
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
            <a
              href="mailto:ajie@ajiewibowo.com"
              className="hover:text-foreground hover:underline transition-colors duration-150"
            >
              Need help debugging a Next.js or Supabase app?
            </a>
          </p>
          {/* Right: Twitter icon only */}
          <div className="flex justify-center md:justify-end">
            <a
              href="https://x.com/WorkAnywherePro"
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

