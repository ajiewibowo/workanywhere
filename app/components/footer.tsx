import Link from "next/link"
import { Github, Twitter } from "lucide-react"

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex flex-col items-center justify-center space-y-3">
          <p className="text-sm text-muted-foreground text-center">
            © 2025 WorkAnywhere • Built by Ajie Wibowo
          </p>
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
