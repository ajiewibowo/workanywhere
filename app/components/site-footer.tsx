import Link from "next/link";
import { Rss } from "lucide-react";
import { SKILL_PAGES } from "@/lib/config/skill-pages";

const categoryPages = SKILL_PAGES.filter((p) => p.kind === "category");
const skillPages = SKILL_PAGES.filter((p) => p.kind === "skill");

export function SiteFooter() {
  const currentYear = new Date().getFullYear();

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

            <h4 className="mt-5 text-xs font-semibold uppercase tracking-wide text-foreground">
              Tools
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/tools/remote-savings-calculator"
                  className="hover:text-foreground transition-colors duration-150"
                >
                  Remote Savings Calculator
                </Link>
              </li>
              <li>
                <Link
                  href="/tools/time-zone-overlap"
                  className="hover:text-foreground transition-colors duration-150"
                >
                  Time Zone Overlap Calculator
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
              {skillPages.map((page) => (
                <li key={page.slug}>
                  <Link
                    href={`/remote-jobs/${page.slug}`}
                    className="hover:text-foreground transition-colors duration-150"
                  >
                    {page.label}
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
        <div className="mt-10 flex flex-col gap-4 border-t border-border pt-6 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>
            © {currentYear} WorkAnywhere.pro ·{" "}
            <Link href="/privacy" className="hover:text-foreground hover:underline transition-colors duration-150">
              Privacy
            </Link>{" "}
            ·{" "}
            <Link href="/terms" className="hover:text-foreground hover:underline transition-colors duration-150">
              Terms
            </Link>{" "}
            ·{" "}
            <Link href="/disclaimer" className="hover:text-foreground hover:underline transition-colors duration-150">
              Disclaimer
            </Link>
          </p>
          <p>
            🌍 Remote-first • Indie-built • Made with ❤️ in Indonesia.
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="https://twitter.com/ajiewibowo"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors duration-150"
            >
              Twitter
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

