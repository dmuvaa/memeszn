import { MemeGrid } from "@/components/meme-grid"
import type { MemeTemplate } from "@/lib/meme-data"

export function RelatedMemes({ memes, title = "Related templates" }: { memes: MemeTemplate[]; title?: string }) {
  if (memes.length === 0) return null

  return (
    <section className="mt-16 border-t border-border pt-12">
      <h2 className="mb-6 text-xl font-semibold text-foreground">{title}</h2>
      <MemeGrid memes={memes} />
    </section>
  )
}
