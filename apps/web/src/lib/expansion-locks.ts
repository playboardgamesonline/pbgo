import type { AgeRefusal } from "@pbgo/accounts"
import type { Expansion } from "./game-activity"

// The expansions of the catalog that a game's engine does not play yet. The catalog lists every expansion of a game, and a lobby offers each as a card to tick, but a table plays an expansion only when its slug is the key of an option of the
// game's engine (`engineOptionsOf`): one that is no key would be ticked for nothing, and the table would play the game without it. Such a card is locked, like an expansion for adults that the visitor may not choose (`lockedExpansions`), and says why.

/** What the card of an expansion that the game's engine does not play says, in place of letting its box be ticked. */
export const NOT_PLAYED_YET = { reason: "Coming soon", kind: "not-played" } as const

/**
 * The expansions of a game with a lock on the ones its engine does not play: `played` is the keys of the options of the engine, null for a game that has no engine yet (its whole page says "Coming soon", and its expansions are left as
 * they are). The lock takes the place of any other: an expansion that cannot be played asks no age.
 */
export function lockUnplayed(expansions: readonly Expansion[], played: readonly string[] | null): Expansion[] {
  if (played === null) return [...expansions]
  return expansions.map((expansion) => (played.includes(expansion.id) ? expansion : { ...expansion, locked: { ...NOT_PLAYED_YET } }))
}

/** What a press on a locked expansion asks of the visitor (`demand` of `useAgeGate`): the refusal of a lock for its age, and nothing for an expansion that the game's engine does not play. */
export function ageRefusalOf(kind: string | undefined): AgeRefusal | null {
  return kind === "sign-in" || kind === "date" || kind === "too-young" ? kind : null
}
