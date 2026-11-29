"use client"

import type React from "react"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
  Download,
  Plus,
  Trash2,
  Move,
  Type,
  Undo2,
  Redo2,
  Link2,
  Copy,
  Upload,
  Loader2,
  Share2,
  ImageOff,
} from "lucide-react"
import { toast } from "sonner"
import type { MemeTemplate, TextItem } from "@/lib/meme-data"
import { DEFAULT_MEME_TEXT_STYLE, encodeEditorState, decodeEditorState } from "@/lib/meme-data"
import { SITE, SITE_DOMAIN } from "@/lib/site"
import { drawMemeTexts, hitTestText, layoutText, renderMemeExport } from "@/lib/meme-canvas"
import { cn } from "@/lib/utils"

const MAX_HISTORY = 50
const IS_PREMIUM = false

function cloneTexts(texts: TextItem[]) {
  return texts.map((t) => ({ ...t }))
}

function sameTexts(a: TextItem[], b: TextItem[]) {
  return JSON.stringify(a) === JSON.stringify(b)
}

/** Rebuilds the caption list from a share link: shared layers win, added layers are kept. */
function buildInitialTexts(template: MemeTemplate, shared?: string): TextItem[] {
  const base = cloneTexts(template.defaultTexts)
  const decoded = shared ? decodeEditorState(shared) : null
  if (!decoded) return base
  return decoded.map((item, i) => {
    const fallback: TextItem = base[i] ?? { id: `shared-${i}`, text: "", x: 50, y: 50, ...DEFAULT_MEME_TEXT_STYLE }
    return { ...fallback, ...item, id: fallback.id }
  })
}

function isTextEntry(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable || target.tagName === "TEXTAREA") return true
  return target.tagName === "INPUT" && ["text", "search", ""].includes((target as HTMLInputElement).type)
}

export function MemeEditor({
  template,
  initialSharedState,
}: {
  template: MemeTemplate
  initialSharedState?: string
}) {
  const router = useRouter()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [imageLoading, setImageLoading] = useState(true)
  const [imageError, setImageError] = useState(false)
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null)
  /** Size the canvas is shown at, in CSS pixels. All editor coordinates use this space. */
  const [displaySize, setDisplaySize] = useState<{ w: number; h: number } | null>(null)

  const [initialTexts] = useState(() => buildInitialTexts(template, initialSharedState))
  const [texts, setTexts] = useState<TextItem[]>(initialTexts)
  const [history, setHistory] = useState(() => ({ stack: [cloneTexts(initialTexts)], index: 0 }))
  const textsRef = useRef(texts)
  textsRef.current = texts
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })

  const commitTexts = useCallback((next: TextItem[]) => {
    setTexts(next)
    setHistory((h) => {
      if (sameTexts(h.stack[h.index], next)) return h
      const stack = [...h.stack.slice(0, h.index + 1), cloneTexts(next)].slice(-MAX_HISTORY)
      return { stack, index: stack.length - 1 }
    })
  }, [])

  /** Saves whatever is on screen as one undo step (after typing, sliding, picking a color). */
  const commitCurrent = useCallback(() => commitTexts(textsRef.current), [commitTexts])

  const canUndo = history.index > 0
  const canRedo = history.index < history.stack.length - 1

  const undo = () => {
    if (!canUndo) return
    const index = history.index - 1
    setHistory({ ...history, index })
    setTexts(cloneTexts(history.stack[index]))
  }

  const redo = () => {
    if (!canRedo) return
    const index = history.index + 1
    setHistory({ ...history, index })
    setTexts(cloneTexts(history.stack[index]))
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return
      // Let text fields keep their own native undo.
      if (isTextEntry(e.target)) return
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  })

  useEffect(() => {
    setImageLoading(true)
    setImageError(false)
    const src = customImageUrl ?? template.imageData
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      setImage(img)
      setImageLoading(false)
    }
    img.onerror = () => {
      setImageError(true)
      setImageLoading(false)
    }
    img.src = src
  }, [template, customImageUrl])

  // Fit the image to the container width, capped at 70% of the viewport height.
  useEffect(() => {
    const container = containerRef.current
    if (!image || !container) return
    const compute = () => {
      const iw = image.naturalWidth || image.width
      const ih = image.naturalHeight || image.height
      let w = container.clientWidth
      let h = (w * ih) / iw
      const maxH = window.innerHeight * 0.7
      if (h > maxH) {
        h = maxH
        w = (h * iw) / ih
      }
      const next = { w: Math.round(w), h: Math.round(h) }
      setDisplaySize((prev) => (prev && prev.w === next.w && prev.h === next.h ? prev : next))
    }
    compute()
    const observer = new ResizeObserver(compute)
    observer.observe(container)
    window.addEventListener("resize", compute)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", compute)
    }
  }, [image])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !image || !displaySize) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const { w, h } = displaySize
    const dpr = window.devicePixelRatio || 1
    const pw = Math.round(w * dpr)
    const ph = Math.round(h * dpr)
    if (canvas.width !== pw) canvas.width = pw
    if (canvas.height !== ph) canvas.height = ph

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(image, 0, 0, w, h)
    drawMemeTexts(ctx, texts, w, h)

    const selected = texts.find((t) => t.id === selectedId)
    if (selected) {
      const { box } = layoutText(ctx, selected, w, h)
      const padding = 6
      ctx.save()
      ctx.strokeStyle = "#7c3aed"
      ctx.lineWidth = 2
      ctx.setLineDash([5, 5])
      ctx.strokeRect(box.left - padding, box.top - padding, box.width + padding * 2, box.height + padding * 2)
      ctx.restore()
    }
  }, [image, displaySize, texts, selectedId])

  const getCanvasCoords = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current
    if (!canvas || !displaySize) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const point = "touches" in e ? e.touches[0] : e
    // Map from on-screen pixels to the editor's coordinate space, whatever CSS did to the canvas.
    return {
      x: ((point.clientX - rect.left) * displaySize.w) / rect.width,
      y: ((point.clientY - rect.top) * displaySize.h) / rect.height,
    }
  }

  const handlePointerDown = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!ctx || !displaySize) return
    const { x, y } = getCanvasCoords(e)
    const hit = hitTestText(ctx, texts, displaySize.w, displaySize.h, x, y)

    if (hit) {
      setSelectedId(hit.id)
      setIsDragging(true)
      setDragOffset({ x: x - (hit.x / 100) * displaySize.w, y: y - (hit.y / 100) * displaySize.h })
    } else {
      setSelectedId(null)
    }
  }

  const handlePointerMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging || !selectedId || !displaySize) return
    e.preventDefault()
    const { x, y } = getCanvasCoords(e)
    const clamp = (v: number) => Math.min(100, Math.max(0, v))
    const newXPct = clamp(((x - dragOffset.x) / displaySize.w) * 100)
    const newYPct = clamp(((y - dragOffset.y) / displaySize.h) * 100)
    setTexts((prev) => prev.map((t) => (t.id === selectedId ? { ...t, x: newXPct, y: newYPct } : t)))
  }

  const handlePointerUp = () => {
    if (isDragging) commitCurrent()
    setIsDragging(false)
  }

  const shareUrl = () => {
    const encoded = encodeEditorState(textsRef.current)
    return `${window.location.origin}/memes/${template.id}?s=${encoded}`
  }

  const warnIfCustomImage = () => {
    if (customImageUrl) toast.info("Links share your captions only — your uploaded image isn't included.")
  }

  const handleDownload = () => {
    if (!image) return
    const exportCanvas = renderMemeExport(image, textsRef.current, { withWatermark: !IS_PREMIUM })
    const link = document.createElement("a")
    link.download = `${template.id}.png`
    link.href = exportCanvas.toDataURL("image/png")
    link.click()
    toast.success("Meme downloaded")
  }

  const handleCopyImage = async () => {
    if (!image) return
    try {
      const exportCanvas = renderMemeExport(image, textsRef.current, { withWatermark: !IS_PREMIUM })
      // Passing a promise keeps Safari's user-gesture requirement satisfied.
      const blob = new Promise<Blob>((resolve, reject) =>
        exportCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Export failed"))), "image/png"),
      )
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
      toast.success("Copied to clipboard")
    } catch {
      toast.error("Copying images isn't supported in this browser — try Download instead")
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl())
      toast.success("Share link copied")
      warnIfCustomImage()
    } catch {
      toast.error("Couldn't copy the link")
    }
  }

  const handleShareTwitter = () => {
    const text = encodeURIComponent(`Made with ${SITE.name}`)
    window.open(
      `https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(shareUrl())}`,
      "_blank",
      "noopener,noreferrer",
    )
    warnIfCustomImage()
  }

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Clear the input so choosing the same file again still fires onChange.
    e.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file")
      return
    }
    if (customImageUrl) URL.revokeObjectURL(customImageUrl)
    setCustomImageUrl(URL.createObjectURL(file))
    toast.success("Custom image loaded")
  }

  const removeCustomImage = () => {
    if (customImageUrl) URL.revokeObjectURL(customImageUrl)
    setCustomImageUrl(null)
  }

  const addNewText = () => {
    const newId = `text-${Date.now()}`
    commitTexts([...textsRef.current, { id: newId, text: "NEW TEXT", x: 50, y: 50, ...DEFAULT_MEME_TEXT_STYLE }])
    setSelectedId(newId)
  }

  const removeText = (id: string) => {
    commitTexts(textsRef.current.filter((t) => t.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  /** Live update without an undo step; pair with commitCurrent when the gesture ends. */
  const updateText = (id: string, updates: Partial<TextItem>) => {
    setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)))
  }

  const updateTextCommit = (id: string, updates: Partial<TextItem>) => {
    commitTexts(textsRef.current.map((t) => (t.id === id ? { ...t, ...updates } : t)))
  }

  /** Resets captions only; an uploaded image stays until removed explicitly. */
  const resetTemplate = () => {
    commitTexts(cloneTexts(template.defaultTexts))
    setSelectedId(null)
    if (initialSharedState) router.replace(`/memes/${template.id}`, { scroll: false })
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
      <div className="flex flex-1 flex-col">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-40"
              aria-label="Undo"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-40"
              aria-label="Redo"
            >
              <Redo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={resetTemplate}
              className="rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
            >
              <Upload className="h-4 w-4" />
              Upload
            </button>
            {customImageUrl && (
              <button
                type="button"
                onClick={removeCustomImage}
                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
              >
                <ImageOff className="h-4 w-4" />
                Use template image
              </button>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
            >
              <Link2 className="h-4 w-4" />
              Copy link
            </button>
            <button
              type="button"
              onClick={handleCopyImage}
              disabled={!image}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-40"
            >
              <Copy className="h-4 w-4" />
              Copy image
            </button>
            <button
              type="button"
              onClick={handleShareTwitter}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!image}
              className={cn(
                "flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold transition-all",
                image
                  ? "bg-accent text-accent-foreground hover:opacity-90"
                  : "cursor-not-allowed bg-muted text-muted-foreground",
              )}
            >
              <Download className="h-4 w-4" />
              Download
            </button>
          </div>
        </div>

        <div
          ref={containerRef}
          className="relative flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl border border-border bg-muted/30 lg:min-h-[480px]"
        >
          {imageLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-muted/50">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Loading template…</p>
            </div>
          )}
          {imageError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
              <p className="font-medium text-foreground">Couldn&apos;t load this image</p>
              <p className="text-sm text-muted-foreground">Try uploading your own or pick another template.</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground"
              >
                Upload image
              </button>
            </div>
          )}
          <canvas
            ref={canvasRef}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
            onTouchStart={handlePointerDown}
            onTouchMove={handlePointerMove}
            onTouchEnd={handlePointerUp}
            className={cn(
              "block touch-none",
              imageLoading || imageError ? "invisible" : "cursor-crosshair",
            )}
            style={displaySize ? { width: displaySize.w, height: displaySize.h } : undefined}
            aria-label="Meme canvas — drag text to reposition"
          />
        </div>

        {image && !imageLoading && (
          <p className="mt-3 flex items-center justify-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
            <Move className="h-3 w-3" aria-hidden />
            Drag text to move · ⌘Z to undo · Downloads include a small {SITE_DOMAIN} credit in the corner
          </p>
        )}
      </div>

      <aside className="w-full lg:w-96">
        <div className="flex max-h-[min(70vh,640px)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Type className="h-4 w-4" aria-hidden />
              Text ({texts.length})
            </h2>
            <button
              type="button"
              onClick={addNewText}
              className="flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {texts.map((textItem, index) => (
              <div
                key={textItem.id}
                className={cn(
                  "rounded-xl border p-4 transition-colors",
                  selectedId === textItem.id ? "border-accent bg-accent/5" : "border-border bg-muted/20",
                )}
                onClick={() => setSelectedId(textItem.id)}
                onKeyDown={(e) => e.key === "Enter" && setSelectedId(textItem.id)}
                role="button"
                tabIndex={0}
              >
                <div className="mb-3 flex items-start justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Layer {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      removeText(textItem.id)
                    }}
                    className="rounded p-1 text-destructive transition-colors hover:bg-destructive/10"
                    aria-label={`Delete layer ${index + 1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs text-muted-foreground">Caption</label>
                    <input
                      type="text"
                      value={textItem.text}
                      onChange={(e) => updateText(textItem.id, { text: e.target.value })}
                      onFocus={() => setSelectedId(textItem.id)}
                      onBlur={commitCurrent}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={textItem.uppercase !== false}
                      onChange={(e) => updateTextCommit(textItem.id, { uppercase: e.target.checked })}
                      className="rounded border-border accent-accent"
                      onClick={(e) => e.stopPropagation()}
                    />
                    ALL CAPS
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-muted-foreground">Size: {textItem.fontSize}</label>
                      <input
                        type="range"
                        min="12"
                        max="120"
                        value={textItem.fontSize}
                        onChange={(e) => updateText(textItem.id, { fontSize: Number(e.target.value) })}
                        onPointerUp={commitCurrent}
                        onKeyUp={commitCurrent}
                        onBlur={commitCurrent}
                        className="w-full accent-accent"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-muted-foreground">Outline</label>
                      <input
                        type="range"
                        min="0"
                        max="20"
                        value={textItem.outlineWidth ?? Math.max(3, textItem.fontSize / 10)}
                        onChange={(e) => updateText(textItem.id, { outlineWidth: Number(e.target.value) })}
                        onPointerUp={commitCurrent}
                        onKeyUp={commitCurrent}
                        onBlur={commitCurrent}
                        className="w-full accent-accent"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-muted-foreground">Fill color</label>
                    <input
                      type="color"
                      value={textItem.color}
                      onChange={(e) => updateText(textItem.id, { color: e.target.value })}
                      onBlur={commitCurrent}
                      className="h-9 w-full cursor-pointer rounded-lg border border-border bg-background"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  )
}
