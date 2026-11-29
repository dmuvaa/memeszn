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
    "Free meme generator with 250+ templates. Add custom text and download instantly — no signup required.",
  url: resolveSiteUrl(),
  twitter: "@captionclub",
} as const

/** Bare host for display, e.g. "memeszn.vercel.app" — used in the watermark and copy. */
export const SITE_DOMAIN = new URL(SITE.url).host.replace(/^www\./, "")

export function absoluteUrl(path: string) {
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`
}

/** Template categories, in display order. Each template has exactly one. */
export const CATEGORIES = [
  {
    name: "Reaction Memes",
    slug: "reaction-memes",
    short: "Reactions",
    intro:
      "One face says it all. Surprised Pikachu, Hide the Pain Harold, Stonks and the rest of the internet's go-to reaction images.",
  },
  {
    name: "Comparison Memes",
    slug: "comparison-memes",
    short: "Comparisons",
    intro:
      "Pick a side. Drake, Two Buttons, Expanding Brain and other formats for choosing, ranking and contrasting options.",
  },
  {
    name: "Labeling Memes",
    slug: "labeling-memes",
    short: "Labeling",
    intro:
      "Put labels on people and things. Distracted Boyfriend, Spider-Man Pointing and other scenes where every character stands for something.",
  },
  {
    name: "Multi-Panel Memes",
    slug: "multi-panel-memes",
    short: "Multi-panel",
    intro:
      "Mini comics with a setup and a punchline. Gru's Plan, Anakin and Padme, the Scroll of Truth and more panel-by-panel formats.",
  },
  {
    name: "Advice Animals",
    slug: "advice-animals",
    short: "Advice Animals",
    intro:
      "The classic image macros: a character, top text, bottom text. Success Kid, Good Guy Greg, Philosoraptor and the rest of the old guard.",
  },
  {
    name: "Fill-in-the-Blank Memes",
    slug: "fill-in-the-blank-memes",
    short: "Fill-in-the-blank",
    intro:
      "The setup is already printed on the image; you write the punchline. Change My Mind, Marked Safe From, Trade Offer and more.",
  },
] as const

export type CategoryName = (typeof CATEGORIES)[number]["name"]

export function getCategoryBySlug(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug)
}

export function categorySlug(category: string) {
  return category.toLowerCase().replace(/\s+/g, "-")
}

export function categoryFromSlug(slug: string) {
  const known = getCategoryBySlug(slug)
  if (known) return known.name
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}
