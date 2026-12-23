"use client"

import { useSyncExternalStore } from "react"
import { CREATE_ANCHOR, createTablePath } from "./create-anchor"
import { useSiteLocale } from "./i18n/site-locale"

// Where the panel to play stands beside the open tables (Tailwind's `lg`)
const WIDE = "(min-width: 64rem)"

function subscribe(listener: () => void) {
  const query = window.matchMedia(WIDE)
  query.addEventListener("change", listener)
  return () => query.removeEventListener("change", listener)
}

/** Where a link of a game's page that creates a table leads: to the space beside the open tables where there is one, and on a narrower screen to the page that is that space (`createTablePath`). The server writes the first. */
export function useCreateHref(slug: string): string {
  const locale = useSiteLocale()
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => true)
  return wide ? `#${CREATE_ANCHOR}` : createTablePath(slug, locale)
}
