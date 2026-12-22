"use client"

import { useEffect, useSyncExternalStore } from "react"
import { FAVORITES_MAX } from "@pbgo/accounts"

// The favourite games of the member who is signed in, the ones their profile shows (`favorite_games`, five at most): read once a page asks for them (`GET /api/hub/profile`) and shared by every star of the page,
// changed by a star with the profile's own route (`POST /api/hub/profile`). A visitor who is not signed in has none and sees no star.

type State = { status: "unknown" | "guest" | "member"; slugs: readonly string[] }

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
    const response = await fetch("/api/hub/profile", { cache: "no-store" })
    if (!response.ok) return set({ status: "guest", slugs: [] })
    const body = (await response.json()) as { favoriteGames?: string[] }
    set({ status: "member", slugs: Array.isArray(body.favoriteGames) ? body.favoriteGames : [] })
  } catch {
    asked = false
  }
}

/** The member's favourite games, and whether the visitor is a member at all (a guest's cards have no star). */
export function useFavoriteGames(): State {
  useEffect(() => void load(), [])
  return useSyncExternalStore(subscribe, () => state, () => SERVER)
}

/** What the change of a favourite came to: done, refused because the favourites are full, or not saved. */
export type FavoriteChange = "ok" | "full" | "failed"

/** Adds a game to the favourites, at their end, or takes it out: drawn at once, put back when the server refuses it. */
export async function toggleFavorite(slug: string): Promise<FavoriteChange> {
  const before = state.slugs
  const on = before.includes(slug)
  if (!on && before.length >= FAVORITES_MAX) return "full"
  const slugs = on ? before.filter((one) => one !== slug) : [...before, slug]
  set({ ...state, slugs })
  try {
    const response = await fetch("/api/hub/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ favoriteGames: slugs }) })
    if (response.ok) return "ok"
  } catch {
    // Told below, like a refusal
  }
  set({ ...state, slugs: before })
  return "failed"
}

/** The favourites as the profile's editor saved them, so that the stars of the page follow it. */
export const setFavoriteGames = (slugs: readonly string[]) => set({ status: "member", slugs })
