import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteHeader } from "@/components/site-header"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { MemeGrid } from "@/components/meme-grid"
import { getAllCategories, getMemesByCategory } from "@/lib/meme-data"
import { SITE, absoluteUrl, categoryFromSlug, categorySlug, getCategoryBySlug } from "@/lib/site"

export function generateStaticParams() {
  return getAllCategories().map((c) => ({ category: categorySlug(c) }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>
}): Promise<Metadata> {
  const { category } = await params
  const categoryName = categoryFromSlug(category)
  const title = `${categoryName} — Meme Templates`
  const description =
    getCategoryBySlug(category)?.intro ??
    `Browse ${categoryName} meme templates. Edit text and download for free on ${SITE.name}.`

  return {
    title,
    description,
    alternates: { canonical: `/memes/category/${category}` },
    openGraph: {
      title: `${title} | ${SITE.name}`,
      description,
      url: absoluteUrl(`/memes/category/${category}`),
    },
  }
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  const categoryName = categoryFromSlug(category)
  const categoryMemes = getMemesByCategory(category)

  if (categoryMemes.length === 0) notFound()

  const intro = getCategoryBySlug(category)?.intro

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader showBack />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 md:px-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Templates", href: "/memes" },
            { label: categoryName },
          ]}
        />

        <h1 className="font-display text-4xl tracking-wide text-foreground md:text-5xl">{categoryName}</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
          {intro ?? `${categoryMemes.length} templates in this collection.`}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">{categoryMemes.length} templates</p>

        <div className="mt-10">
          <MemeGrid memes={categoryMemes} />
        </div>
      </main>
    </div>
  )
}
