import { cleanAidsOff, isAidOn, withAid, type AidsOff } from "@pbgo/accounts/aids"
import type { UiTextKey } from "@pbgo/studio-kit/constants"

export { cleanAidsOff, isAidOn, withAid, type AidsOff }

/**
 * The aids of the games (their helpers): what the screen of a game shows a player to help them, which each player may switch off for themselves, whatever the others do. A choice is global: an aid switched off is off in every game
 * that has it (docs/engine/02-components/37-aids.md).
 * Two kinds. The kit's own, which every game that draws it declares (`aids` of its entry in the registry) and which this file words, in the platform's settings (English) and in the game (the game's UI texts, four languages).
 * And a game's own, named by the key of an option of its engine that is an aid (Hanabi's `clue-notes`, Love Letter's `guess-hints`): the table may switch it off for everyone, and a player who has it on at their table may still
 * switch it off for themselves; its words are the option's (`option.<key>.label`, `.help`) in the game, and its helper's title in the platform's Sanity project on the settings page.
 */
export const KIT_AIDS = {
  /** What a card does, above the hand, while the player looks at it or picked it (`ZoneCard.hint`, `CardHintHost`: docs/engine/02-components/35-card-hints.md). */
  "card-powers": {
    label: "Card powers",
    description: "What a card does, above your hand, when you look at it or pick it.",
    labelKey: "aidCardPowers",
    helpKey: "aidCardPowersHelp",
  },
} as const satisfies Record<string, { label: string; description: string; labelKey: UiTextKey; helpKey: UiTextKey }>

export type KitAid = keyof typeof KIT_AIDS

/** Whether an aid is one of the kit's (else it is a game's own, an option of its engine). */
export const isKitAid = (aid: string): aid is KitAid => Object.hasOwn(KIT_AIDS, aid)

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

/** An aid as the settings list it: its id, what it is called and what it does, in English (the platform's settings). */
export type AidRow = { id: string; label: string; description: string }

/** A game as the settings read its aids: its name, its `aids` in the registry and its helpers in the platform's Sanity project (their titles). */
export type AidSource = { name: string; aids: readonly string[] | undefined; helpers?: readonly { key: string; title: string }[] }

/**
 * Every aid of the games, once each, as the platform's settings list them: the kit's first, in the order of `KIT_AIDS`, then the games' own, in the order of the games, each with its helper's title in the Studio (else its key written as
 * words) and the games that have it, since a game's own aid is useful in that game alone. No game is listed for the kit's: it is in every game that draws it.
 */
export function aidRowsOf(games: readonly AidSource[]): AidRow[] {
  const all = new Set(games.flatMap((game) => game.aids ?? []))
  const kit = (Object.keys(KIT_AIDS) as KitAid[]).filter((id) => all.has(id)).map((id): AidRow => ({ id, label: KIT_AIDS[id].label, description: KIT_AIDS[id].description }))
  const own: AidRow[] = []
  for (const game of games) {
    for (const id of game.aids ?? []) {
      if (isKitAid(id) || own.some((row) => row.id === id)) continue
      const title = games.map((g) => g.helpers?.find((helper) => helper.key === id)?.title).find(Boolean)
      const names = games.filter((g) => g.aids?.includes(id)).map((g) => g.name)
      own.push({ id, label: title ?? words(id), description: `In ${names.join(", ")}, at the tables that have it on.` })
    }
  }
  return [...kit, ...own]
}

const words = (id: string) => {
  const text = id.replace(/-/g, " ")
  return text.charAt(0).toUpperCase() + text.slice(1)
}
