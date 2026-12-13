import { useSyncExternalStore } from "react"

/**
 * What a card does, told beside the hand: the power of a card a player looks at (under the pointer) or picked, in the game's words, so that a player who has
 * not read the rules knows what a noble, a guard or a Skull King does. A board gives it, the platform draws it (`CardHintHost`, mounted by `GameHud`) in the
 * game's look, above the viewer's hand at the bottom left of the screen. The table is a canvas where the context of the page does not reach, so the hint is a
 * plain store, like the prompts: `showCardHint` from anywhere, most often through the `hint` of a card of a `Zone` of `@pbgo/table`, which calls it itself.
 */
export type CardHint = {
  /** The name of the card or of its power: "Assassin", "Skull King" */
  title: string
  /** What it does, in the rulebook's words, from the game's Sanity project */
  text: string
  /** The address of a small picture drawn before the title: the pictogram of the role, the card's own icon */
  icon?: string | null
}

const hints = new Map<string, { hint: CardHint; at: number }>()
let shown: CardHint | null = null
let clock = 0
const listeners = new Set<() => void>()

function update() {
  let last: { hint: CardHint; at: number } | null = null
  for (const entry of hints.values()) if (!last || entry.at > last.at) last = entry
  const next = last?.hint ?? null
  if (next === shown) return
  shown = next
  for (const listener of listeners) listener()
}

/**
 * Says what a card does, for `source` (the zone or the part of the board that tells it), or stops saying it with `null`. When several sources tell one, the
 * last that started wins, and the one before comes back when it stops.
 */
export function showCardHint(source: string, hint: CardHint | null) {
  const current = hints.get(source)
  if (!hint) {
    if (!current) return
    hints.delete(source)
  } else {
    if (current && sameHint(current.hint, hint)) return
    hints.set(source, { hint, at: ++clock })
  }
  update()
}

/** Every source stops at once: a board that unmounts, a game that ends */
export function clearCardHints() {
  hints.clear()
  update()
}

const sameHint = (a: CardHint, b: CardHint) => a.title === b.title && a.text === b.text && (a.icon ?? null) === (b.icon ?? null)

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The hint the host draws now, or null */
export function useCardHint(): CardHint | null {
  return useSyncExternalStore(
    subscribe,
    () => shown,
    () => null,
  )
}
