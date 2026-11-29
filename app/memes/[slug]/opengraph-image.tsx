import { ImageResponse } from "next/og"
import { getMemeBySlug } from "@/lib/meme-data"
import { SITE, absoluteUrl } from "@/lib/site"

export const runtime = "edge"
export const alt = "Meme template"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const meme = getMemeBySlug(slug)

  if (!meme) {
    return new ImageResponse(
      (
        <div style={{ fontSize: 48, background: "#0a0a0a", color: "white", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {SITE.name}
        </div>
      ),
      { ...size },
    )
  }

  const imageUrl = meme.imageData.startsWith("http") ? meme.imageData : absoluteUrl(meme.imageData)

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#111",
          color: "white",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", flex: 1 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt="" style={{ width: "50%", objectFit: "cover" }} />
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: 48, flex: 1 }}>
            <div style={{ fontSize: 24, color: "#a78bfa", marginBottom: 12 }}>{SITE.name}</div>
            <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.1 }}>{meme.name}</div>
            <div style={{ fontSize: 24, color: "#a1a1aa", marginTop: 20 }}>Free meme generator</div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  )
}
