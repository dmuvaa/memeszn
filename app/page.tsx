import { Suspense } from "react"
import Link from "next/link"
import { SiteHeader } from "@/components/site-header"
import { MemeSearch } from "@/components/meme-search"
import { MemeGrid } from "@/components/meme-grid"
import { MEME_TEMPLATES, filterMemes } from "@/lib/meme-data"
import { getAllCategories } from "@/lib/meme-data"
import { categorySlug } from "@/lib/site"

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams
  const memes = q ? filterMemes(q) : MEME_TEMPLATES.slice(0, 20)
  const categories = getAllCategories()

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 md:px-8 md:py-16">
        <section className="text-center">
          <p className="mb-3 text-sm font-medium uppercase tracking-widest text-accent">{Math.floor(MEME_TEMPLATES.length / 50) * 50}+ templates · Free to use</p>
          <h1 className="font-display text-5xl leading-none tracking-wide text-foreground md:text-7xl">
            Memes, made fast
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
            Pick a template, type your punchline, download the PNG. No account required — free downloads include a small watermark.
          </p>
          <div className="mt-10">
            <Suspense fallback={<div className="mx-auto h-12 max-w-xl animate-pulse rounded-full bg-muted" />}>
              <MemeSearch placeholder="Search templates… (Drake, SpongeBob, anime)" basePath="/" />
            </Suspense>
          </div>
        </section>

        <section className="mt-14">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">
                {q ? `Results for “${q}”` : "Start here"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {q ? `${memes.length} template${memes.length === 1 ? "" : "s"} found` : "Popular picks — or browse everything"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat}
                  href={`/memes/category/${categorySlug(cat)}`}
                  className="rounded-full border border-border bg-muted/50 px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-accent/30 hover:text-foreground"
                >
                  {cat}
                </Link>
              ))}
              <Link
                href="/memes"
                className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
              >
                View all {MEME_TEMPLATES.length} →
              </Link>
            </div>
          </div>

          <MemeGrid memes={memes} />

          {!q && (
            <p className="mt-8 text-center text-sm text-muted-foreground">
              Showing 20 of {MEME_TEMPLATES.length}.{" "}
              <Link href="/memes" className="font-medium text-accent hover:underline">
                Browse the full library
              </Link>
            </p>
          )}
        </section>
      </main>
    </div>
  )
}
