"use client"

import { useEffect, useSyncExternalStore } from "react"

// The favourite games of the member who is signed in, the ones they starred, as many as they like (`starred_games`): read once a page asks for them (`GET /api/hub/favorites`) and shared by every mark of the page, changed by a mark
// (`POST /api/hub/favorites`). They are not the five games their profile shows, which they pick in the Edit profile window. A visitor who is not signed in has none and sees no mark, and neither does anybody while the favourites cannot be read.

type State = { status: "unknown" | "none" | "member"; slugs: readonly string[] }

let state: State = { status: "unknown", slugs: [] }
let asked = false
const listeners = new Set<() => void>()
const set = (next: State) => {
  state = next
  for (const listener of listeners) listener()
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const SERVER: State = { status: "unknown", slugs: [] }

async function load() {
  if (asked) return
  asked = true
  try {
    const response = await fetch("/api/hub/favorites", { cache: "no-store" })
    if (!response.ok) return set({ status: "none", slugs: [] })
    const body = (await response.json()) as { favorites?: string[] }
    set({ status: "member", slugs: Array.isArray(body.favorites) ? body.favorites : [] })
  } catch {
    asked = false
  }
}

/** The member's favourite games, and whether there are marks to draw at all (a guest's pages have none). */
export function useFavoriteGames(): State {
  useEffect(() => void load(), [])
  return useSyncExternalStore(subscribe, () => state, () => SERVER)
}

const withStar = (slugs: readonly string[], slug: string, on: boolean): string[] => (on ? [slug, ...slugs.filter((one) => one !== slug)] : slugs.filter((one) => one !== slug))

/** Adds a game to the favourites or takes it out: drawn at once, put back when the server refuses it. Whether it was saved. */
export async function toggleFavorite(slug: string): Promise<boolean> {
  const on = !state.slugs.includes(slug)
  set({ ...state, slugs: withStar(state.slugs, slug, on) })
  try {
    const response = await fetch("/api/hub/favorites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ game: slug, on }) })
    if (response.ok) return true
  } catch {
    // Told by the mark, like a refusal
  }
  // Only this game is put back: another mark may have been pressed meanwhile
  set({ ...state, slugs: withStar(state.slugs, slug, !on) })
  return false
}
