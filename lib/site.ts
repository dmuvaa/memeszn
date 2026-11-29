/**
 * Public origin used for canonical URLs, sitemap, OG tags and the watermark.
 * Order: explicit NEXT_PUBLIC_SITE_URL → Vercel's production domain (set automatically at
 * build time on Vercel) → localhost for local dev. Never a hardcoded domain we might not own.
 */
function resolveSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit) return explicit.replace(/\/+$/, "")
  const vercel = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (vercel) return `https://${vercel}`
  return "http://localhost:3000"
}

export const SITE = {
  name: "Caption Club",
  tagline: "Make memes in seconds",
  description:
    "Free meme generator with 100+ templates. Add custom text and download instantly — no signup required.",
  url: resolveSiteUrl(),
  twitter: "@captionclub",
} as const

/** Bare host for display, e.g. "memeszn.vercel.app" — used in the watermark and copy. */
export const SITE_DOMAIN = new URL(SITE.url).host.replace(/^www\./, "")

export function absoluteUrl(path: string) {
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`
}

export function categorySlug(category: string) {
  return category.toLowerCase().replace(/\s+/g, "-")
}

export function categoryFromSlug(slug: string) {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}
