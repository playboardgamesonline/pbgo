"use client"

import { useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { prefersReducedMotion } from "@pbgo/ui/reduced-motion"
import { CREATE_ANCHOR, createTablePath } from "./create-anchor"
import { hrefIn, type SiteLocale } from "./i18n/locales"
import { useSiteLocale } from "./i18n/site-locale"

// Where the panel to play stands beside the open tables (Tailwind's `lg`)
const WIDE = "(min-width: 64rem)"

function subscribe(listener: () => void) {
  const query = window.matchMedia(WIDE)
  query.addEventListener("change", listener)
  return () => query.removeEventListener("change", listener)
}

/** Brings the space beside the open tables into view, the visitor's lobby or the one that opens a table, once the page is the one in view again. */
export const showLobby = () => window.setTimeout(() => document.getElementById(CREATE_ANCHOR)?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" }), 50)

/** Where a link of a game's page that creates a table leads: to the space beside the open tables where there is one, and on a narrower screen to the page that is that space (`createTablePath`). The server writes the first. */
export function useCreateHref(slug: string): string {
  const locale = useSiteLocale()
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => true)
  return wide ? `#${CREATE_ANCHOR}` : createTablePath(slug, locale)
}

/** Takes the visitor of a game's page to where a table of it is created: the page scrolls to the space beside the open tables, which is their lobby when they sit at a table, or, where there is no room for it, the sheet that is that space comes up. */
export function useGoCreate(slug: string): () => void {
  const router = useRouter()
  const locale = useSiteLocale()
  return () => {
    if (window.matchMedia(WIDE).matches) showLobby()
    else router.push(createTablePath(slug, locale))
  }
}

/** Where a table of a game is created, from another page than the game's, read when the visitor goes there: the space beside the open tables of the game's page, or the sheet over that page on a narrower screen. */
export function createHref(slug: string, locale: SiteLocale): string {
  return window.matchMedia(WIDE).matches ? `${hrefIn(`/game/${slug}`, locale)}#${CREATE_ANCHOR}` : createTablePath(slug, locale)
}
