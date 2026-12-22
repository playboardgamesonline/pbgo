import { cleanAidsOff, isAidOn, withAid, type AidsOff } from "@pbgo/accounts/aids"
import type { UiTextKey } from "@pbgo/studio-kit/constants"

export { cleanAidsOff, isAidOn, withAid, type AidsOff }

/**
 * The aids of the games (their helpers): what the screen of a game shows a player to help them, which each player may switch off for themselves, whatever the others do. A choice is global: an aid switched off is off in every game
 * that has it (docs/engine/02-components/37-aids.md).
 * Every aid is a concept of the kit, worded here once, never after a game: its name and what it does, in English (the platform's settings) and in the game (the game's UI texts, four languages). A game declares the concepts it draws
 * (`aids` of its entry in the registry). Some are also an option of a game's engine (`option: true`, the option keyed by the aid's id), which the table may switch off for everyone: a player who has it on at their table may still switch it
 * off for themselves, never on where the table switched it off.
 */
export const AIDS = {
  /** What a card does, above the hand, while the player looks at it or picked it (`ZoneCard.hint`, `CardHintHost`: docs/engine/02-components/35-card-hints.md). */
  "card-powers": {
    label: "Card powers",
    description: "What a card does, above your hand, when you look at it or pick it.",
    labelKey: "aidCardPowers",
    helpKey: "aidCardPowersHelp",
    option: false,
  },
  /** What the other players told a player about their own cards, which those cards keep on them while they stay in the hand. */
  "clue-notes": {
    label: "Clue memory",
    description: "Your cards keep what the other players told you about them.",
    labelKey: "aidClueNotes",
    helpKey: "aidClueNotesHelp",
    option: true,
  },
  /** When a player names a card, the ones that can no longer be right (every copy is in sight) are greyed out. */
  "guess-hints": {
    label: "Ruled-out choices",
    description: "When you name a card, the ones that can no longer be right are greyed out.",
    labelKey: "aidGuessHints",
    helpKey: "aidGuessHintsHelp",
    option: true,
  },
  /** Every card played or thrown that the rules let a player look through, in a small window over the discard pile while the pointer is on it (`DiscardPeek` of `@pbgo/table`). */
  "discard-view": {
    label: "Discard pile",
    description: "The cards of the discard pile, in a small window over it when you point at it.",
    labelKey: "aidDiscard",
    helpKey: "aidDiscardHelp",
    option: false,
  },
  /** The cards of the hand that the rules forbid now are greyed (`disabled`); switched off, they look like the others and a press on one plays nothing (`useUnplayable` of `@pbgo/table`). */
  "unplayable-cards": {
    label: "Unplayable cards",
    description: "The cards of your hand that cannot be played now are greyed out.",
    labelKey: "aidUnplayable",
    helpKey: "aidUnplayableHelp",
    option: false,
  },
} as const satisfies Record<string, { label: string; description: string; labelKey: UiTextKey; helpKey: UiTextKey; option: boolean }>

export type Aid = keyof typeof AIDS

/** Whether an id is an aid of the kit's list (every aid a game declares must be). */
export const isAid = (aid: string): aid is Aid => Object.hasOwn(AIDS, aid)

/**
 * The aids the kit draws in no game for now, whatever a game declares and a player chose: nothing on the board, no switch in a game's menu nor in the settings. The games keep what they give them, and an id taken out of this list is back
 * everywhere, with the choice each player had made. The owner took the card powers off on 2026-12-23.
 */
export const PAUSED_AIDS: readonly Aid[] = ["card-powers"]

/** Whether the kit draws an aid at all (`PAUSED_AIDS`). */
export const isAidDrawn = (aid: string): boolean => !PAUSED_AIDS.some((paused) => paused === aid)

/** The key under which a device keeps the aids its player switched off, in `localStorage`: the same list as the account's (`pbgo_aids_off`), for a guest, and for a member a copy of their account's. */
export const AIDS_STORAGE_KEY = "pbgo:aids-off"

/** What a device keeps, read from its storage: nothing, or anything that is not the list (a value written by hand), is no aid switched off. */
export function aidsFromStorage(raw: string | null): AidsOff {
  if (!raw) return []
  try {
    return cleanAidsOff(JSON.parse(raw))
  } catch {
    return []
  }
}

/** An aid as the settings list it: its id, what it is called and what it does, in English (the platform's settings), never naming a game. */
export type AidRow = { id: string; label: string; description: string }

/** Every aid that one of the given games draws, once each (never a paused one), in the order of `AIDS`, as the platform's settings list them: concepts, with no game named (there will be many). */
export function aidRowsOf(games: readonly (readonly string[] | undefined)[]): AidRow[] {
  const all = new Set(games.flatMap((aids) => aids ?? []))
  return (Object.keys(AIDS) as Aid[]).filter((id) => all.has(id) && isAidDrawn(id)).map((id) => ({ id, label: AIDS[id].label, description: AIDS[id].description }))
}
