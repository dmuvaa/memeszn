import Link from "next/link"
import type { MemeTemplate } from "@/lib/meme-data"

export function MemeCard({ template }: { template: MemeTemplate }) {
  return (
    <Link
      href={`/memes/${template.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg hover:shadow-accent/5"
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={template.imageData}
          alt={`${template.name} meme template`}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-70" />
        <span className="absolute bottom-3 left-3 right-3 rounded-lg bg-black/60 px-3 py-1.5 text-center text-xs font-semibold text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
          Open editor →
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center p-4">
        <h2 className="line-clamp-2 text-center text-sm font-semibold text-card-foreground">{template.name}</h2>
      </div>
    </Link>
  )
}
