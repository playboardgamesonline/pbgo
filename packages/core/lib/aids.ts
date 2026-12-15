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
  /** Every card played or thrown that the rules let a player look through (`AidInfo.discard`: a row of the ticker that opens the list). */
  "discard-view": {
    label: "Discard pile",
    description: "Every card already played or thrown away, open at any time.",
    labelKey: "aidDiscard",
    helpKey: "aidDiscardHelp",
    option: false,
  },
  /** How many of each card the viewer has not seen yet (`AidInfo.left`: a row of the ticker that opens the list). */
  "cards-left": {
    label: "Cards left",
    description: "How many of each card nobody has seen yet.",
    labelKey: "aidCardsLeft",
    helpKey: "aidCardsLeftHelp",
    option: false,
  },
  /** The chance that the viewer's next draw ends their round (`AidInfo.risk`). */
  "draw-risk": {
    label: "Draw risk",
    description: "The chance that the next card you draw makes you lose your round.",
    labelKey: "aidDrawRisk",
    helpKey: "aidDrawRiskHelp",
    option: false,
  },
  /** What the viewer would score if the round ended now (`AidInfo.score`). */
  "live-score": {
    label: "Live score",
    description: "What you would score if the round ended now.",
    labelKey: "aidLiveScore",
    helpKey: "aidLiveScoreHelp",
    option: false,
  },
  /** Where the viewer stands against what they must reach this round (`AidInfo.goal`). */
  "round-goal": {
    label: "Round goal",
    description: "Where you stand against what you must reach this round.",
    labelKey: "aidRoundGoal",
    helpKey: "aidRoundGoalHelp",
    option: false,
  },
  /** What was shown during the game stays marked on the cards it was shown of, drawn by the board (`useAid`). */
  "reveal-memory": {
    label: "Reveal memory",
    description: "What was shown during the game stays marked on the cards.",
    labelKey: "aidRevealMemory",
    helpKey: "aidRevealMemoryHelp",
    option: false,
  },
} as const satisfies Record<string, { label: string; description: string; labelKey: UiTextKey; helpKey: UiTextKey; option: boolean }>

export type Aid = keyof typeof AIDS

/** Whether an id is an aid of the kit's list (every aid a game declares must be). */
export const isAid = (aid: string): aid is Aid => Object.hasOwn(AIDS, aid)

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

/** Every aid that one of the given games draws, once each, in the order of `AIDS`, as the platform's settings list them: concepts, with no game named (there will be many). */
export function aidRowsOf(games: readonly (readonly string[] | undefined)[]): AidRow[] {
  const all = new Set(games.flatMap((aids) => aids ?? []))
  return (Object.keys(AIDS) as Aid[]).filter((id) => all.has(id)).map((id) => ({ id, label: AIDS[id].label, description: AIDS[id].description }))
}
