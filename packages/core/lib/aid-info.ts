import { useEffect, useSyncExternalStore } from "react"

/**
 * What a board tells the aids of the ticker (docs/engine/02-components/37-aids.md): figures and lists that the rules let any player work out by watching the table, which the screen works out for them. A board gives what it knows
 * (`useAidInfo`), the platform draws each one that its player has on, as a row of the ticker in the game's look (`AidInfoRows`): the discard and the cards left open a window with the list. The table is a canvas where the context of the
 * page does not reach, so it is a plain store, like the card hints.
 */
export type AidCards = readonly {
  /** The card's name, in the game's words */
  label: string
  /** How many of it */
  count: number
  /** How many the game has in all, when the list says what is left of each */
  of?: number
  /** A colour that says its suit or its family, drawn as a dot */
  color?: string | null
}[]

export type AidInfo = {
  /** `discard-view`: every card played or thrown that the rules let a player look through, by name, with how many */
  discard?: AidCards
  /** `cards-left`: how many of each card no player has seen yet (in the draw pile or in hands the viewer does not see) */
  left?: AidCards
  /** `draw-risk`: the chance, from 0 to 1, that the next card the viewer draws ends their round */
  risk?: number
  /** `live-score`: what the viewer would score if the round ended now */
  score?: number
  /** `round-goal`: where the viewer stands against what they must reach this round (the tricks they bid, the cards of a goal) */
  goal?: { done: number; goal: number }
}

/** Which aid each figure is (`AIDS` of `lib/aids`) */
export const AID_OF_INFO = { discard: "discard-view", left: "cards-left", risk: "draw-risk", score: "live-score", goal: "round-goal" } as const satisfies Record<keyof AidInfo, string>

let shown: AidInfo = {}
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Says what the board knows now; `{}` says nothing */
export function setAidInfo(info: AidInfo) {
  if (sameInfo(info, shown)) return
  shown = info
  for (const listener of listeners) listener()
}

/** What the board knows now, for the ticker */
export function useAidInfoShown(): AidInfo {
  return useSyncExternalStore(
    subscribe,
    () => shown,
    () => EMPTY,
  )
}

const EMPTY: AidInfo = {}

/** A board tells the aids what it knows, each time it draws, and nothing once it is gone. Give it only what the rules let the viewer know */
export function useAidInfo(info: AidInfo) {
  const key = JSON.stringify(info)
  useEffect(() => setAidInfo(JSON.parse(key) as AidInfo), [key])
  useEffect(() => () => setAidInfo({}), [])
}

const sameInfo = (a: AidInfo, b: AidInfo) => JSON.stringify(a) === JSON.stringify(b)

/** The cards of a list, counted by name in the order they first come: `["Guard", "Guard", "Priest"]` is Guard 2, Priest 1 */
export function countCards(cards: readonly { label: string; color?: string | null }[]): { label: string; count: number; color?: string | null }[] {
  const out: { label: string; count: number; color?: string | null }[] = []
  for (const card of cards) {
    const row = out.find((r) => r.label === card.label)
    if (row) row.count++
    else out.push({ label: card.label, count: 1, ...(card.color ? { color: card.color } : {}) })
  }
  return out
}

/** The chance that one card drawn from a pile is one of `bad`, out of a pile of `size` cards: 0 for an empty pile */
export const drawChance = (bad: number, size: number) => (size > 0 ? Math.min(1, Math.max(0, bad / size)) : 0)
