import Link from "next/link"
import { SiteHeader } from "@/components/site-header"
import { MemeGrid } from "@/components/meme-grid"
import { MEME_TEMPLATES } from "@/lib/meme-data"

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-16 md:px-8">
        <p className="font-display text-6xl text-accent md:text-8xl">404</p>
        <h1 className="mt-4 font-display text-3xl tracking-wide text-foreground md:text-4xl">
          That meme doesn&apos;t exist
        </h1>
        <p className="mt-3 max-w-md text-muted-foreground">
          Maybe the template got lost in the group chat. Try one of these instead.
        </p>
        <div className="mt-10">
          <MemeGrid memes={MEME_TEMPLATES.slice(0, 5)} />
        </div>
        <Link
          href="/"
          className="mt-10 inline-flex w-fit rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:opacity-90"
        >
          Back to home
        </Link>
      </main>
    </div>
  )
}
