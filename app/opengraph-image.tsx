import { ImageResponse } from "next/og"
import { SITE } from "@/lib/site"

export const runtime = "edge"
export const alt = SITE.name
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0a",
          color: "white",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 96,
            height: 96,
            borderRadius: 24,
            background: "#7c3aed",
            fontSize: 48,
            fontWeight: 800,
            marginBottom: 32,
          }}
        >
          CC
        </div>
        <div style={{ fontSize: 72, fontWeight: 800, letterSpacing: 2 }}>{SITE.name}</div>
        <div style={{ fontSize: 28, color: "#a1a1aa", marginTop: 16 }}>{SITE.tagline}</div>
      </div>
    ),
    { ...size },
  )
}
