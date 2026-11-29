import type { TextItem } from "./meme-data"
import { drawWatermark } from "./watermark"

export const MEME_FONT = "Impact, Anton, Haettenschweiler, sans-serif"

/**
 * Font sizes and outline widths are stored relative to an image rendered at this width.
 * A 40 "px" caption is 5% of the image width, on every screen and in every export.
 */
export const REFERENCE_WIDTH = 800

const LINE_HEIGHT = 1.1
/** A single caption never grows taller than this share of the image; it shrinks instead. */
const MAX_HEIGHT_FRACTION = 0.45
const MIN_FONT_SIZE = 8
const SHRINK_STEP = 0.92

export interface TextLayout {
  lines: string[]
  fontSize: number
  lineHeight: number
  outlineWidth: number
  align: CanvasTextAlign
  /** Anchor point in canvas pixels. */
  x: number
  y: number
  /** Bounding box of the drawn text in canvas pixels. */
  box: { left: number; top: number; width: number; height: number }
}

function fontFor(size: number) {
  return `900 ${size}px ${MEME_FONT}`
}

/** Maximum caption width as a percentage of the image width, so text stays inside the image. */
export function maxWidthPercent(item: TextItem) {
  if (item.width) return Math.min(98, Math.max(5, item.width))
  const align = item.textAlign ?? "center"
  const room =
    align === "left" ? 100 - item.x : align === "right" ? item.x : 2 * Math.min(item.x, 100 - item.x)
  return Math.min(94, Math.max(15, room - 4))
}

function wrapWords(ctx: CanvasRenderingContext2D, words: string[], maxWidth: number) {
  const lines: string[] = []
  let current = ""
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (!current || ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      lines.push(current)
      current = word
    }
  }
  lines.push(current)
  return lines
}

export function layoutText(
  ctx: CanvasRenderingContext2D,
  item: TextItem,
  width: number,
  height: number,
): TextLayout {
  const scale = width / REFERENCE_WIDTH
  const display = item.uppercase !== false ? item.text.toUpperCase() : item.text
  const words = display.split(/\s+/).filter(Boolean)
  const maxWidth = (maxWidthPercent(item) / 100) * width
  const maxHeight = height * MAX_HEIGHT_FRACTION
  const requested = item.fontSize * scale
  const minSize = MIN_FONT_SIZE * scale

  let fontSize = requested
  let lines: string[] = [""]
  let widest = 0
  for (;;) {
    ctx.font = fontFor(fontSize)
    lines = words.length ? wrapWords(ctx, words, maxWidth) : [""]
    widest = Math.max(...lines.map((l) => ctx.measureText(l).width))
    const textHeight = lines.length * fontSize * LINE_HEIGHT
    if ((widest <= maxWidth && textHeight <= maxHeight) || fontSize <= minSize) break
    fontSize = Math.max(minSize, fontSize * SHRINK_STEP)
  }

  const lineHeight = fontSize * LINE_HEIGHT
  const boxHeight = lines.length * lineHeight
  const align = item.textAlign ?? "center"
  const x = (item.x / 100) * width
  // Keep multi-line captions inside the image: top text grows down, bottom text grows up.
  const edge = fontSize * 0.25
  const y = Math.min(
    Math.max((item.y / 100) * height, boxHeight / 2 + edge),
    Math.max(boxHeight / 2 + edge, height - boxHeight / 2 - edge),
  )
  const left = align === "left" ? x : align === "right" ? x - widest : x - widest / 2
  const baseOutline = item.outlineWidth ?? Math.max(3, item.fontSize / 10)

  return {
    lines,
    fontSize,
    lineHeight,
    // Shrink the outline together with the text so auto-fit captions keep their look.
    outlineWidth: baseOutline * scale * (fontSize / requested),
    align,
    x,
    y,
    box: { left, top: y - boxHeight / 2, width: Math.max(widest, fontSize * 0.5), height: boxHeight },
  }
}

export function drawMemeTexts(ctx: CanvasRenderingContext2D, texts: TextItem[], width: number, height: number) {
  for (const item of texts) {
    const layout = layoutText(ctx, item, width, height)
    ctx.save()
    ctx.font = fontFor(layout.fontSize)
    ctx.textAlign = layout.align
    ctx.textBaseline = "middle"
    ctx.lineJoin = "round"
    ctx.miterLimit = 2
    ctx.strokeStyle = "#000"
    ctx.lineWidth = layout.outlineWidth
    ctx.fillStyle = item.color
    layout.lines.forEach((line, i) => {
      const lineY = layout.box.top + layout.lineHeight * (i + 0.5)
      if (layout.outlineWidth > 0) ctx.strokeText(line, layout.x, lineY)
      ctx.fillText(line, layout.x, lineY)
    })
    ctx.restore()
  }
}

/** Returns the topmost caption under a point (canvas pixels), with some slack for small text. */
export function hitTestText(
  ctx: CanvasRenderingContext2D,
  texts: TextItem[],
  width: number,
  height: number,
  px: number,
  py: number,
) {
  for (let i = texts.length - 1; i >= 0; i--) {
    const { box } = layoutText(ctx, texts[i], width, height)
    const pad = 8
    if (
      px >= box.left - pad &&
      px <= box.left + box.width + pad &&
      py >= box.top - pad &&
      py <= box.top + box.height + pad
    ) {
      return texts[i]
    }
  }
  return null
}

export function renderMemeExport(
  image: HTMLImageElement,
  texts: TextItem[],
  { withWatermark = true }: { withWatermark?: boolean } = {},
) {
  const canvas = document.createElement("canvas")
  canvas.width = image.naturalWidth || image.width
  canvas.height = image.naturalHeight || image.height

  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas

  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  drawMemeTexts(ctx, texts, canvas.width, canvas.height)

  if (withWatermark) {
    drawWatermark(ctx, canvas.width, canvas.height)
  }

  return canvas
}
