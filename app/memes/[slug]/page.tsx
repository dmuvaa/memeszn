import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader } from "@/components/site-header"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { MemeEditor } from "@/components/meme-editor"
import { MemeSeoContent } from "@/components/meme-seo-content"
import { RelatedMemes } from "@/components/related-memes"
import { MEME_TEMPLATES, getMemeBySlug, getRelatedMemes } from "@/lib/meme-data"
import { SITE, absoluteUrl, categorySlug } from "@/lib/site"
import { notFound } from "next/navigation"

export function generateStaticParams() {
  return MEME_TEMPLATES.map((meme) => ({ slug: meme.id }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const meme = getMemeBySlug(slug)
  if (!meme) return { title: "Template not found" }

  const title = `${meme.name} Meme Generator — Make & Download Free`
  const description = meme.seo?.description ?? `Create a ${meme.name} meme with custom text. Free, instant download.`
  const url = absoluteUrl(`/memes/${slug}`)
  const image = meme.imageData.startsWith("http") ? meme.imageData : absoluteUrl(meme.imageData)

  return {
    title,
    description,
    keywords: meme.keywords,
    alternates: { canonical: `/memes/${slug}` },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: [{ url: image, alt: `${meme.name} meme template` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  }
}

export default async function MemeGeneratorPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ s?: string }>
}) {
  const { slug } = await params
  const { s: sharedState } = await searchParams
  const meme = getMemeBySlug(slug)

  if (!meme) notFound()

  const related = getRelatedMemes(meme)
  const categoryHref = meme.category ? `/memes/category/${categorySlug(meme.category)}` : undefined

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${meme.name} Meme Generator`,
    description: meme.seo?.description,
    url: absoluteUrl(`/memes/${slug}`),
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    image: meme.imageData.startsWith("http") ? meme.imageData : absoluteUrl(meme.imageData),
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <SiteHeader showBack />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-6 md:px-8 lg:py-10">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            ...(meme.category && categoryHref
              ? [{ label: meme.category, href: categoryHref }]
              : [{ label: "Templates", href: "/memes" }]),
            { label: meme.name },
          ]}
        />

        <div className="mb-4 lg:mb-8">
          <h1 className="font-display text-3xl tracking-wide text-foreground md:text-4xl">{meme.name}</h1>
          <p className="mt-2 line-clamp-2 max-w-2xl text-sm text-muted-foreground lg:line-clamp-none lg:text-base">
            {meme.seo?.description ?? `Customize and download your ${meme.name} meme.`}
          </p>
        </div>

        <MemeEditor template={meme} initialSharedState={sharedState} />

        <RelatedMemes memes={related} />
        <MemeSeoContent meme={meme} />
      </main>
    </div>
  )
}
