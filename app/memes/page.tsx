import type { Metadata } from "next"
import { Suspense } from "react"
import { SiteHeader } from "@/components/site-header"
import { MemeSearch } from "@/components/meme-search"
import { MemeGrid } from "@/components/meme-grid"
import Link from "next/link"
import { MEME_TEMPLATES, filterMemes, getAllCategories } from "@/lib/meme-data"
import { SITE, absoluteUrl, categorySlug } from "@/lib/site"

export const metadata: Metadata = {
  title: "All Meme Templates",
  description: `Browse ${MEME_TEMPLATES.length}+ free meme templates. Classic, anime, reaction images — edit and download instantly.`,
  alternates: { canonical: "/memes" },
  openGraph: {
    title: `All Meme Templates | ${SITE.name}`,
    description: `Browse ${MEME_TEMPLATES.length}+ free meme templates.`,
    url: absoluteUrl("/memes"),
  },
}

export default async function MemesIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams
  const memes = filterMemes(q ?? "")

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader showBack />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 md:px-8">
        <h1 className="font-display text-4xl tracking-wide text-foreground md:text-5xl">All templates</h1>
        <p className="mt-2 text-muted-foreground">
          {MEME_TEMPLATES.length} meme formats ready to edit — search or scroll.
        </p>

        <div className="mt-8">
          <Suspense fallback={<div className="h-12 max-w-xl animate-pulse rounded-full bg-muted" />}>
            <MemeSearch basePath="/memes" />
          </Suspense>
        </div>

        <nav className="mt-6 flex flex-wrap gap-2" aria-label="Categories">
          {getAllCategories().map((cat) => (
            <Link
              key={cat}
              href={`/memes/category/${categorySlug(cat)}`}
              className="rounded-full border border-border bg-muted/50 px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-accent/30 hover:text-foreground"
            >
              {cat}
            </Link>
          ))}
        </nav>

        <p className="mb-6 mt-6 text-sm text-muted-foreground">
          {q ? `${memes.length} results` : `${memes.length} templates`}
        </p>

        <MemeGrid memes={memes} />
      </main>
    </div>
  )
}
