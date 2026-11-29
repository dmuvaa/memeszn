import memesData from "./data/memes.json"
import { CATEGORIES, categorySlug } from "./site"

export interface TextItem {
  id: string
  text: string
  x: number
  y: number
  fontSize: number
  color: string
  uppercase?: boolean
  outlineWidth?: number
  textAlign?: "left" | "center" | "right"
  /** Max caption width as % of image width (text wraps inside it). Defaults to the room around x. */
  width?: number
}

export const DEFAULT_MEME_TEXT_STYLE = {
  fontSize: 40,
  color: "#ffffff",
  uppercase: true,
} as const

export interface MemeSeo {
  description: string
  origin: string | null
  examples: string[]
  faqs: { q: string; a: string }[]
  relatedSlugs: string[]
}

export interface MemeTemplate {
  id: string
  name: string
  imageData: string
  isBase64?: boolean
  width?: number
  height?: number
  boxCount?: number
  category?: string
  keywords?: string[]
  defaultTexts: TextItem[]
  seo?: MemeSeo
}

export const MEME_TEMPLATES: MemeTemplate[] = memesData as MemeTemplate[]

export function getMemeBySlug(slug: string) {
  return MEME_TEMPLATES.find((m) => m.id === slug)
}

export function getMemesByCategory(categorySlugParam: string) {
  const normalized = categorySlugParam.replace(/-/g, " ").toLowerCase()
  return MEME_TEMPLATES.filter(
    (m) =>
      m.category?.toLowerCase().replace(/\s+/g, " ") === normalized ||
      categorySlug(m.category ?? "") === categorySlugParam,
  )
}

/** Categories that have at least one template, in the order defined in CATEGORIES. */
export function getAllCategories(): string[] {
  const used = new Set(MEME_TEMPLATES.map((m) => m.category))
  return CATEGORIES.map((c) => c.name).filter((name) => used.has(name))
}

export function getRelatedMemes(meme: MemeTemplate, limit = 4) {
  const slugs = meme.seo?.relatedSlugs ?? []
  const related = slugs
    .map((id) => getMemeBySlug(id))
    .filter((m): m is MemeTemplate => Boolean(m))
    .slice(0, limit)

  if (related.length >= limit) return related

  const sameCategory = MEME_TEMPLATES.filter(
    (m) => m.id !== meme.id && m.category === meme.category && !related.some((r) => r.id === m.id),
  )

  const combined = [...related, ...sameCategory]
  if (combined.length >= limit) return combined.slice(0, limit)

  const fillers = MEME_TEMPLATES.filter(
    (m) => m.id !== meme.id && !combined.some((r) => r.id === m.id),
  )
  return [...combined, ...fillers].slice(0, limit)
}

export function filterMemes(query: string) {
  const q = query.toLowerCase().trim()
  if (!q) return MEME_TEMPLATES
  return MEME_TEMPLATES.filter(
    (meme) =>
      meme.name.toLowerCase().includes(q) ||
      meme.keywords?.some((k) => k.toLowerCase().includes(q)) ||
      meme.category?.toLowerCase().includes(q),
  )
}

export function encodeEditorState(texts: TextItem[]) {
  const minimal = texts.map(({ text, x, y, fontSize, color, uppercase, outlineWidth, textAlign, width }) => ({
    text,
    x: Math.round(x * 100) / 100,
    y: Math.round(y * 100) / 100,
    fontSize,
    color,
    uppercase,
    outlineWidth,
    textAlign,
    width,
  }))
  // base64url: safe in a query string without escaping ("+" would otherwise turn into a space).
  return btoa(unescape(encodeURIComponent(JSON.stringify(minimal))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined)

export function decodeEditorState(encoded: string): Partial<TextItem>[] | null {
  try {
    // Accept base64url, plain base64, and old links where "+" arrived as a space.
    let b64 = encoded.trim().replace(/ /g, "+").replace(/-/g, "+").replace(/_/g, "/")
    b64 += "=".repeat((4 - (b64.length % 4)) % 4)
    const parsed: unknown = JSON.parse(decodeURIComponent(escape(atob(b64))))
    if (!Array.isArray(parsed)) return null
    return parsed.slice(0, 50).map((raw) => {
      const r = (raw ?? {}) as Record<string, unknown>
      const item: Partial<TextItem> = {}
      if (typeof r.text === "string") item.text = r.text.slice(0, 500)
      if (num(r.x) !== undefined) item.x = num(r.x)
      if (num(r.y) !== undefined) item.y = num(r.y)
      if (num(r.fontSize) !== undefined) item.fontSize = num(r.fontSize)
      if (num(r.outlineWidth) !== undefined) item.outlineWidth = num(r.outlineWidth)
      if (num(r.width) !== undefined) item.width = num(r.width)
      if (typeof r.color === "string" && /^#[0-9a-f]{3,8}$/i.test(r.color)) item.color = r.color
      if (typeof r.uppercase === "boolean") item.uppercase = r.uppercase
      if (r.textAlign === "left" || r.textAlign === "center" || r.textAlign === "right") item.textAlign = r.textAlign
      return item
    })
  } catch {
    return null
  }
}
