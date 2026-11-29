import Link from "next/link"
import { CATEGORIES, SITE } from "@/lib/site"

const NAV_CATEGORIES = CATEGORIES.slice(0, 4)

export function SiteHeader({ showBack = false }: { showBack?: boolean }) {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 md:px-8">
        <div className="flex items-center gap-3">
          {showBack && (
            <Link
              href="/"
              className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              aria-label="Back to home"
            >
              ← Home
            </Link>
          )}
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm transition-transform group-hover:scale-105">
              <span className="font-display text-lg leading-none">CC</span>
            </div>
            <div>
              <p className="font-display text-xl leading-none tracking-wide text-foreground">{SITE.name}</p>
              <p className="text-xs text-muted-foreground">{SITE.tagline}</p>
            </div>
          </Link>
        </div>
        <nav className="hidden items-center gap-6 text-sm font-medium md:flex" aria-label="Main">
          <Link href="/memes" className="text-muted-foreground transition-colors hover:text-foreground">
            All templates
          </Link>
          {NAV_CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              href={`/memes/category/${c.slug}`}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {c.short}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
