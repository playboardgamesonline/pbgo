import { cleanAidsOff, isAidOn, withAid, type AidsOff } from "@pbgo/accounts/aids"
import type { UiTextKey } from "@pbgo/studio-kit/constants"

export { cleanAidsOff, isAidOn, withAid, type AidsOff }

/**
 * The aids of a game (its helpers): what the screen of a game shows a player to help them, which each player may switch off for themselves, in one game, whatever the others do (docs/engine/02-components/37-aids.md).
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

/** The key under which a device keeps the aids its player switched off, in `localStorage`: the same object as the account's (`pbgo_aids_off`), for a guest, and for a member a copy of their account's. */
export const AIDS_STORAGE_KEY = "pbgo:aids-off"

/** What a device keeps, read from its storage: nothing, or anything that is not the object (a value written by hand), is no aid switched off. */
export function aidsFromStorage(raw: string | null): AidsOff {
  if (!raw) return {}
  try {
    return cleanAidsOff(JSON.parse(raw))
  } catch {
    return {}
  }
}

/** An aid of a game as the settings list it: its id, what it is called and what it does, in English (the platform's settings). */
export type AidRow = { id: string; label: string; description: string | null }

/**
 * The aids of a game as the platform's settings list them: the kit's first, in the order the registry names them, then the game's own, each with its helper's title in the Studio, else its key written as words. A game's own aid has
 * no line of its own in the Studio: it says that the table can switch it off too.
 */
export function aidRowsOf(aids: readonly string[] | undefined, helpers: readonly { key: string; title: string }[] = []): AidRow[] {
  const ids = aids ?? []
  const kit = ids.filter(isKitAid).map((id): AidRow => ({ id, label: KIT_AIDS[id].label, description: KIT_AIDS[id].description }))
  const own = ids
    .filter((id) => !isKitAid(id))
    .map((id): AidRow => {
      const title = helpers.find((helper) => helper.key === id)?.title
      return { id, label: title ?? words(id), description: "Only at the tables that have it on: the host of a table can switch it off for everyone." }
    })
  return [...kit, ...own]
}

const words = (id: string) => {
  const text = id.replace(/-/g, " ")
  return text.charAt(0).toUpperCase() + text.slice(1)
}
