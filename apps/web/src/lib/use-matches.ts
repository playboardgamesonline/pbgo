"use client"

import { useSyncExternalStore } from "react"

/** Whether the window matches a media query, as it is now. The server knows of no window: it does not match there. */
export function useMatches(media: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(media)
      query.addEventListener("change", notify)
      return () => query.removeEventListener("change", notify)
    },
    () => window.matchMedia(media).matches,
    () => false,
  )
}
