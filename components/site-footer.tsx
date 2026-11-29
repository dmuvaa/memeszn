import Link from "next/link"
import { SITE, absoluteUrl, categorySlug } from "@/lib/site"
import { getAllCategories, MEME_TEMPLATES } from "@/lib/meme-data"

const popular = MEME_TEMPLATES.slice(0, 6)

export function SiteFooter() {
  const categories = getAllCategories()

  return (
    <footer className="mt-auto border-t border-border bg-muted/30">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-3 md:px-8">
        <div>
          <p className="font-display text-lg text-foreground">{SITE.name}</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{SITE.description}</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Browse</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/memes" className="hover:text-foreground">
                All templates ({MEME_TEMPLATES.length})
              </Link>
            </li>
            {categories.map((cat) => (
              <li key={cat}>
                <Link href={`/memes/category/${categorySlug(cat)}`} className="hover:text-foreground">
                  {cat}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Popular</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {popular.map((m) => (
              <li key={m.id}>
                <Link href={`/memes/${m.id}`} className="hover:text-foreground">
                  {m.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground md:px-8">
        © {new Date().getFullYear()} {SITE.name}. Meme templates are used for parody and commentary.
      </div>
    </footer>
  )
}

export function siteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: absoluteUrl("/"),
    description: SITE.description,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${absoluteUrl("/memes")}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  }
}
