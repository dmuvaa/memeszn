import type { MetadataRoute } from "next"
import { MEME_TEMPLATES, getAllCategories } from "@/lib/meme-data"
import { absoluteUrl, categorySlug } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/memes"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
  ]

  const categoryPages: MetadataRoute.Sitemap = getAllCategories().map((cat) => ({
    url: absoluteUrl(`/memes/category/${categorySlug(cat)}`),
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }))

  const memePages: MetadataRoute.Sitemap = MEME_TEMPLATES.map((meme) => ({
    url: absoluteUrl(`/memes/${meme.id}`),
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }))

  return [...staticPages, ...categoryPages, ...memePages]
}
