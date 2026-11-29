import { SITE_DOMAIN } from "./site"

/**
 * Small domain credit in the bottom-right corner, sized relative to the image so it reads the
 * same on a 400px and a 2000px template. White text with a soft dark outline stays legible on
 * both light and dark backgrounds without covering the meme.
 */
export function drawWatermark(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const fontSize = Math.round(Math.min(28, Math.max(11, Math.min(width, height) * 0.028)))
  const margin = Math.round(fontSize * 0.7)

  ctx.save()
  ctx.font = `600 ${fontSize}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`
  ctx.textAlign = "right"
  ctx.textBaseline = "bottom"
  ctx.globalAlpha = 0.85
  ctx.lineJoin = "round"
  ctx.lineWidth = Math.max(2, fontSize * 0.18)
  ctx.strokeStyle = "rgba(0, 0, 0, 0.6)"
  ctx.strokeText(SITE_DOMAIN, width - margin, height - margin)
  ctx.fillStyle = "#ffffff"
  ctx.fillText(SITE_DOMAIN, width - margin, height - margin)
  ctx.restore()
}
