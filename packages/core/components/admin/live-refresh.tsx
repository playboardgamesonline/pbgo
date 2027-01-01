"use client"

import { useRouter } from "next/navigation"
import { useEffect, useTransition } from "react"
import { Badge } from "@pbgo/ui/platform/badge"

/** How often the Live page asks the server for its figures again while it is in view, in milliseconds. */
export const LIVE_EVERY_MS = 10_000

const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Paris" })

/**
 * Draws a page of the gamemaster again `everyMs` after it was drawn while its tab is in view, and as soon as the tab comes back (`router.refresh`: the server reads the figures again, nothing on the screen loses its
 * state). Shows when the figures were read, `at`, with a dot that says the page follows the site live. A tab in the background asks for nothing.
 */
export function LiveRefresh({ at, everyMs = LIVE_EVERY_MS }: { at: string; everyMs?: number }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  useEffect(() => {
    // One drawing at a time: the next is counted from the end of this one
    if (pending) return
    const refresh = () => {
      if (document.visibilityState === "visible") start(() => router.refresh())
    }
    const timer = setInterval(refresh, everyMs)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [router, everyMs, pending])
  return (
    <Badge variant="outline" className="gap-2 tabular-nums" aria-live="off">
      <span className={pending ? "size-2 rounded-full bg-muted-foreground" : "size-2 rounded-full motion-safe:animate-pulse bg-presence-online"} aria-hidden />
      Live · {TIME.format(new Date(at))}
    </Badge>
  )
}
