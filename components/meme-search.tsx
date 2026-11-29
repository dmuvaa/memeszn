"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Search } from "lucide-react"
import { useCallback, useEffect, useState, useTransition } from "react"

export function MemeSearch({
  placeholder = "Search templates…",
  basePath = "/memes",
}: {
  placeholder?: string
  basePath?: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [query, setQuery] = useState(searchParams.get("q") ?? "")
  const [, startTransition] = useTransition()

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "")
  }, [searchParams])

  const pushQuery = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value.trim()) params.set("q", value.trim())
      else params.delete("q")
      const qs = params.toString()
      startTransition(() => {
        router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false })
      })
    },
    [basePath, router, searchParams],
  )

  return (
    <div className="relative mx-auto max-w-xl">
      <label htmlFor="meme-search" className="sr-only">
        Search meme templates
      </label>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <input
        id="meme-search"
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          pushQuery(e.target.value)
        }}
        placeholder={placeholder}
        className="w-full rounded-full border border-border bg-background py-3.5 pl-12 pr-5 text-base text-foreground shadow-sm transition-colors placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
        autoComplete="off"
      />
    </div>
  )
}
