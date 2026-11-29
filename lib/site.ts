export const SITE = {
  name: "Caption Club",
  tagline: "Make memes in seconds",
  description:
    "Free meme generator with 100+ templates. Add custom text and download instantly — no signup required.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://captionclub.app",
  twitter: "@captionclub",
} as const

/** Bare host for display, e.g. "captionclub.app" — used in the watermark and copy. */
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
