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
  Send,
  RotateCcw,
  SlidersHorizontal,
  ImageOff,
} from "lucide-react"
import { toast } from "sonner"
import type { MemeTemplate, TextItem } from "@/lib/meme-data"
import { DEFAULT_MEME_TEXT_STYLE, encodeEditorState, decodeEditorState } from "@/lib/meme-data"
import { SITE } from "@/lib/site"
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
  const [typing, setTyping] = useState(false)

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
      // On phones the canvas stays pinned above the caption list, so keep it short enough to leave room.
      const maxH = window.innerHeight * (window.matchMedia("(max-width: 1023px)").matches ? 0.42 : 0.7)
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

  type Point = { clientX: number; clientY: number }
  const dragMovedRef = useRef(false)

  const getCanvasCoords = (point: Point) => {
    const canvas = canvasRef.current
    if (!canvas || !displaySize) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    // Map from on-screen pixels to the editor's coordinate space, whatever CSS did to the canvas.
    return {
      x: ((point.clientX - rect.left) * displaySize.w) / rect.width,
      y: ((point.clientY - rect.top) * displaySize.h) / rect.height,
    }
  }

  /** Returns true when the press landed on a caption (so touch scrolling should be blocked). */
  const handlePointerDown = (point: Point) => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!ctx || !displaySize) return false
    const { x, y } = getCanvasCoords(point)
    const hit = hitTestText(ctx, texts, displaySize.w, displaySize.h, x, y)
    dragMovedRef.current = false

    if (hit) {
      setSelectedId(hit.id)
      setIsDragging(true)
      setDragOffset({ x: x - (hit.x / 100) * displaySize.w, y: y - (hit.y / 100) * displaySize.h })
      return true
    }
    setSelectedId(null)
    return false
  }

  /** Returns true while a caption is being dragged. */
  const handlePointerMove = (point: Point) => {
    if (!isDragging || !selectedId || !displaySize) return false
    dragMovedRef.current = true
    const { x, y } = getCanvasCoords(point)
    const clamp = (v: number) => Math.min(100, Math.max(0, v))
    const newXPct = clamp(((x - dragOffset.x) / displaySize.w) * 100)
    const newYPct = clamp(((y - dragOffset.y) / displaySize.h) * 100)
    setTexts((prev) => prev.map((t) => (t.id === selectedId ? { ...t, x: newXPct, y: newYPct } : t)))
    return true
  }

  const handlePointerUp = () => {
    if (isDragging) {
      commitCurrent()
      // A tap (no drag) on a caption jumps to its text box.
      if (!dragMovedRef.current && selectedId) {
        document.getElementById(`layer-${selectedId}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" })
      }
    }
    setIsDragging(false)
  }

  // Touch listeners are attached natively (non-passive) so a touch on a caption can block page
  // scrolling, while a touch anywhere else on the image still scrolls the page normally.
  const pointerHandlers = useRef({ down: handlePointerDown, move: handlePointerMove, up: handlePointerUp })
  pointerHandlers.current = { down: handlePointerDown, move: handlePointerMove, up: handlePointerUp }
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onStart = (e: TouchEvent) => {
      if (e.touches.length === 1 && pointerHandlers.current.down(e.touches[0])) e.preventDefault()
    }
    const onMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && pointerHandlers.current.move(e.touches[0])) e.preventDefault()
    }
    const onEnd = () => pointerHandlers.current.up()
    canvas.addEventListener("touchstart", onStart, { passive: false })
    canvas.addEventListener("touchmove", onMove, { passive: false })
    canvas.addEventListener("touchend", onEnd)
    canvas.addEventListener("touchcancel", onEnd)
    return () => {
      canvas.removeEventListener("touchstart", onStart)
      canvas.removeEventListener("touchmove", onMove)
      canvas.removeEventListener("touchend", onEnd)
      canvas.removeEventListener("touchcancel", onEnd)
    }
  }, [])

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

  /** Synchronous PNG export as a File, so navigator.share still runs inside the tap gesture. */
  const exportFile = () => {
    const dataUrl = renderMemeExport(image!, textsRef.current, { withWatermark: !IS_PREMIUM }).toDataURL("image/png")
    const binary = atob(dataUrl.split(",")[1])
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return new File([bytes], `${template.id}.png`, { type: "image/png" })
  }

  /** Opens the phone's share sheet (WhatsApp, Instagram, Save Image…); falls back to Download. */
  const handleNativeShare = async () => {
    if (!image) return
    const data = { files: [exportFile()], title: template.name }
    if (typeof navigator.canShare === "function" && navigator.canShare(data)) {
      try {
        await navigator.share(data)
      } catch (err) {
        if ((err as DOMException)?.name !== "AbortError") toast.error("Couldn't open sharing — try Download instead")
      }
      return
    }
    handleDownload()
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

  const toolButton =
    "flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-40 lg:min-h-9 lg:min-w-0 lg:py-2"

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:gap-8">
      {/* On phones this column dissolves (display: contents) so the canvas can stay pinned while the caption list scrolls. */}
      <div className="contents lg:flex lg:flex-1 lg:flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 lg:mb-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={undo} disabled={!canUndo} className={cn(toolButton, "bg-muted/50")} aria-label="Undo">
              <Undo2 className="h-4 w-4" />
            </button>
            <button type="button" onClick={redo} disabled={!canRedo} className={cn(toolButton, "bg-muted/50")} aria-label="Redo">
              <Redo2 className="h-4 w-4" />
            </button>
            <button type="button" onClick={resetTemplate} className={toolButton} aria-label="Reset captions">
              <RotateCcw className="h-4 w-4 sm:hidden" aria-hidden />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} className={toolButton} aria-label="Upload your own image">
              <Upload className="h-4 w-4" />
              <span className="hidden sm:inline">Upload</span>
            </button>
            <button type="button" onClick={handleCopyLink} className={toolButton} aria-label="Copy link">
              <Link2 className="h-4 w-4" />
              <span className="hidden sm:inline">Copy link</span>
            </button>
            <button type="button" onClick={handleCopyImage} disabled={!image} className={toolButton} aria-label="Copy image">
              <Copy className="h-4 w-4" />
              <span className="hidden sm:inline">Copy image</span>
            </button>
            {customImageUrl && (
              <button type="button" onClick={removeCustomImage} className={toolButton}>
                <ImageOff className="h-4 w-4" />
                Use template image
              </button>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
          </div>

          {/* Desktop share/download; phones get the bottom bar instead. */}
          <div className="hidden gap-2 lg:flex">
            <button type="button" onClick={handleShareTwitter} className={toolButton}>
              <Share2 className="h-4 w-4" />
              Share
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!image}
              className="flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Download
            </button>
          </div>
        </div>

        <div
          ref={containerRef}
          className="relative z-20 flex min-h-[160px] items-center justify-center overflow-hidden rounded-2xl border border-border bg-muted max-lg:sticky max-lg:top-2 max-lg:shadow-md lg:min-h-[480px] lg:bg-muted/30"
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
            onMouseDown={(e) => handlePointerDown(e)}
            onMouseMove={(e) => {
              if (handlePointerMove(e)) e.preventDefault()
            }}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
            className={cn("block", imageLoading || imageError ? "invisible" : "cursor-crosshair")}
            style={displaySize ? { width: displaySize.w, height: displaySize.h } : undefined}
            aria-label="Meme canvas — drag text to reposition"
          />
        </div>

        {image && !imageLoading && (
          <p className="flex items-center justify-center gap-2 text-center text-xs uppercase tracking-wider text-muted-foreground lg:mt-3">
            <Move className="h-3 w-3 shrink-0" aria-hidden />
            <span className="lg:hidden">Tap a caption to edit it · drag to move</span>
            <span className="hidden lg:inline">
              Drag text to move · ⌘Z to undo · Downloads include a small site credit in the corner
            </span>
          </p>
        )}
      </div>

      <aside
        className="w-full lg:w-96"
        onFocusCapture={(e) => isTextEntry(e.target) && setTyping(true)}
        onBlurCapture={(e) => isTextEntry(e.target) && setTyping(false)}
      >
        <div className="flex flex-col rounded-2xl border border-border bg-card shadow-sm lg:max-h-[min(70vh,640px)] lg:overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2 lg:py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Type className="h-4 w-4" aria-hidden />
              Text ({texts.length})
            </h2>
            <button
              type="button"
              onClick={addNewText}
              className="flex min-h-11 items-center gap-1 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 lg:min-h-0 lg:px-3 lg:py-1.5 lg:text-xs"
            >
              <Plus className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
              Add text
            </button>
          </div>

          <div className="flex-1 space-y-2 p-3 lg:space-y-3 lg:overflow-y-auto lg:p-4">
            {texts.map((textItem, index) => {
              const isSelected = selectedId === textItem.id
              return (
                <div
                  key={textItem.id}
                  id={`layer-${textItem.id}`}
                  style={{ scrollMarginTop: displaySize ? displaySize.h + 24 : 0 }}
                  className={cn(
                    "rounded-xl border p-3 transition-colors lg:p-4",
                    isSelected ? "border-accent bg-accent/5" : "border-border bg-muted/20",
                  )}
                  onClick={() => setSelectedId(textItem.id)}
                >
                  <div className="flex items-center gap-2">
                    <label htmlFor={`caption-${textItem.id}`} className="sr-only">
                      Text {index + 1}
                    </label>
                    <input
                      id={`caption-${textItem.id}`}
                      type="text"
                      value={textItem.text}
                      placeholder={`Text ${index + 1}`}
                      onChange={(e) => updateText(textItem.id, { text: e.target.value })}
                      onFocus={() => setSelectedId(textItem.id)}
                      onBlur={commitCurrent}
                      enterKeyHint="done"
                      className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2.5 text-base text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 lg:py-2 lg:text-sm"
                      onClick={(e) => e.stopPropagation()}
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedId(isSelected ? null : textItem.id)
                      }}
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-muted lg:h-9 lg:w-9",
                        isSelected ? "text-accent" : "text-muted-foreground",
                      )}
                      aria-label={`Style text ${index + 1}`}
                      aria-expanded={isSelected}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        removeText(textItem.id)
                      }}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-destructive transition-colors hover:bg-destructive/10 lg:h-9 lg:w-9"
                      aria-label={`Delete text ${index + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {isSelected && (
                    <div className="mt-3 space-y-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-3">
                        <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-2 text-sm text-foreground lg:min-h-0">
                          <input
                            type="checkbox"
                            checked={textItem.uppercase !== false}
                            onChange={(e) => updateTextCommit(textItem.id, { uppercase: e.target.checked })}
                            className="h-5 w-5 rounded border-border accent-accent lg:h-4 lg:w-4"
                          />
                          ALL CAPS
                        </label>
                        <label className="flex items-center gap-2 text-sm text-muted-foreground">
                          Color
                          <input
                            type="color"
                            value={textItem.color}
                            onChange={(e) => updateText(textItem.id, { color: e.target.value })}
                            onBlur={commitCurrent}
                            className="h-10 w-14 cursor-pointer rounded-lg border border-border bg-background lg:h-8 lg:w-12"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <label className="block text-xs text-muted-foreground">
                          Size: {textItem.fontSize}
                          <input
                            type="range"
                            min="12"
                            max="120"
                            value={textItem.fontSize}
                            onChange={(e) => updateText(textItem.id, { fontSize: Number(e.target.value) })}
                            onPointerUp={commitCurrent}
                            onKeyUp={commitCurrent}
                            onBlur={commitCurrent}
                            className="mt-1 h-8 w-full accent-accent lg:h-auto"
                          />
                        </label>
                        <label className="block text-xs text-muted-foreground">
                          Outline
                          <input
                            type="range"
                            min="0"
                            max="20"
                            value={textItem.outlineWidth ?? Math.max(3, textItem.fontSize / 10)}
                            onChange={(e) => updateText(textItem.id, { outlineWidth: Number(e.target.value) })}
                            onPointerUp={commitCurrent}
                            onKeyUp={commitCurrent}
                            onBlur={commitCurrent}
                            className="mt-1 h-8 w-full accent-accent lg:h-auto"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </aside>

      {/* Phone action bar. Hidden while typing so it doesn't sit on top of the keyboard. */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-border bg-background/95 px-4 pt-3 backdrop-blur-md lg:hidden",
          "pb-[max(0.75rem,env(safe-area-inset-bottom))]",
          typing && "hidden",
        )}
      >
        <button
          type="button"
          onClick={handleDownload}
          disabled={!image}
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-border text-sm font-semibold text-foreground disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Download
        </button>
        <button
          type="button"
          onClick={handleNativeShare}
          disabled={!image}
          className="flex min-h-12 flex-[2] items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-accent-foreground disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Share / Save
        </button>
      </div>
    </div>
  )
}
