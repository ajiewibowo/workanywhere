import Link from "next/link"
import { Github, Twitter } from "lucide-react"

const featuredCategories = [
  { name: "React Jobs", slug: "react" },
  { name: "TypeScript Jobs", slug: "typescript" },
  { name: "Product Manager Jobs", slug: "product-manager" },
  { name: "Marketing Jobs", slug: "marketing" },
  { name: "Customer Support Jobs", slug: "customer-support" },
];

const tools = [
  { label: "Remote Job Title Normalizer", href: "/tools/job-title-normalizer" },
  { label: "AI Resume Keyword Extractor", href: "/tools/resume-keyword-extractor" },
  { label: "Remote Savings Calculator", href: "/tools/remote-savings-calculator" },
  { label: "Time Zone Overlap Calculator", href: "/tools/time-zone-overlap" },
  { label: "Remote After-Tax Income Calculator", href: "/tools/remote-after-tax-income-calculator" },
  { label: "1099 Generator", href: "/tools/1099-generator" },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex flex-col items-center justify-center space-y-3">
          <p className="text-sm text-muted-foreground text-center">
            © 2025 WorkAnywhere • Built by Ajie Wibowo
          </p>
          <div className="mt-6 w-full max-w-2xl">
            <h3 className="font-medium mb-2 text-center">Top Categories</h3>
            <div className="flex flex-wrap gap-3 text-sm text-muted-foreground justify-center">
              {featuredCategories.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/remote-jobs/${cat.slug}`}
                  className="hover:text-foreground transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
          <div className="mt-6 w-full max-w-2xl">
            <h3 className="font-medium mb-2 text-center">Tools</h3>
            <div className="flex flex-wrap gap-3 text-sm text-muted-foreground justify-center">
              {tools.map((tool) => (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="hover:text-foreground transition-colors"
                >
                  {tool.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Link
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
              title="GitHub"
            >
              <Github className="h-4 w-4" />
              <span className="sr-only">GitHub</span>
            </Link>
            <Link
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
              title="X/Twitter"
            >
              <Twitter className="h-4 w-4" />
              <span className="sr-only">X/Twitter</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
