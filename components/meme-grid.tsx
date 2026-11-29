import { MemeCard } from "@/components/meme-card"
import type { MemeTemplate } from "@/lib/meme-data"

export function MemeGrid({ memes, emptyMessage }: { memes: MemeTemplate[]; emptyMessage?: string }) {
  if (memes.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-16 text-center">
        <p className="text-lg font-medium text-foreground">Nothing matched that search</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {emptyMessage ?? "Try Drake, Distracted Boyfriend, or Solo Leveling."}
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4 xl:grid-cols-5">
      {memes.map((template) => (
        <MemeCard key={template.id} template={template} />
      ))}
    </div>
  )
}
