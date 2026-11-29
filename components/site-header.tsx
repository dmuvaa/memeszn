import Link from "next/link"
import { CATEGORIES, SITE } from "@/lib/site"

const NAV_CATEGORIES = CATEGORIES.slice(0, 4)

export function SiteHeader({ showBack = false }: { showBack?: boolean }) {
  return (
    <header className="relative z-50 border-b lg:sticky lg:top-0 border-border/60 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 md:px-8">
        <div className="flex items-center gap-3">
          {showBack && (
            <Link
              href="/"
              className="hidden rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted md:inline-flex"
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
        {/* Phone menu: no JS needed, <details> toggles itself. */}
        <details className="group relative md:hidden">
          <summary
            className="flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-border px-3 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden"
            aria-label="Menu"
          >
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Close</span>
          </summary>
          <nav
            className="absolute right-0 top-full mt-2 flex w-56 flex-col rounded-xl border border-border bg-card p-2 shadow-lg"
            aria-label="Main"
          >
            <Link href="/memes" className="rounded-lg px-3 py-3 text-sm font-medium text-foreground hover:bg-muted">
              All templates
            </Link>
            {CATEGORIES.map((c) => (
              <Link
                key={c.slug}
                href={`/memes/category/${c.slug}`}
                className="rounded-lg px-3 py-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {c.name}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  )
}
