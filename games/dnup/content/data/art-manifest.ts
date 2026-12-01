import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { ACTION_KEYS, CARD_CHOICES, titleOf } from "../../apps/studio/schemaTypes/constants.ts"
import type { ActionKey } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { SETTINGS_ID } from "./settings.ts"

// Every image the dnup content needs, and where it goes. A file that fills a slot is named after the slot: `card-3-4-d4.svg`, `card-back.svg`, `action-play.svg`… Case and `_` do not matter, so the names of the
// owner's files fill their slots as they are: `CARD_2_4.svg` to `CARD_3_10_D5.svg` and `CARD_BACK.svg` (cards/), `ICON_ACTION_A.svg` to `ICON_ACTION_D.svg` and `ICON_01.svg` (icons/), `LOGO_DNUP_1080.png`
// (brand/). The art folder is outside the repo (`~/Companies/PBGO/assets/dnup`) and is passed with an absolute `--art-dir`. See docs/content-pipeline.md.

/** A face is 192 by 296, the size of a card on the owner's card sheet: each SVG of the owner's folder holds a picture of that size. */
const CARD_RATIO: [number, number] = [192, 296]

/** One slot per different card: 36 faces for the 40 cards, since both copies of 2/4, 2/5, 1/6 and 1/7 share their face. The slot is named after the card's document, as the owner's file is. */
const faceSlots: ArtSlot[] = CARD_LIST.map(({ key, id }) => ({
  name: id,
  label: `Face of the card ${titleOf(CARD_CHOICES, key) ?? key}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

/** The letter the rulebook gives each action (p. 1), which the owner's icons are named after, and the field of `game` that holds its pictogram. */
const ACTIONS: Record<ActionKey, { letter: string; field: string; label: string }> = {
  play: { letter: "a", field: "actionPlay", label: "Pictogram of action A, play a set" },
  add: { letter: "b", field: "actionAdd", label: "Pictogram of action B, add 1 card to a set" },
  take: { letter: "c", field: "actionTake", label: "Pictogram of action C, take a set" },
  rotate: { letter: "d", field: "actionRotate", label: "Pictogram of action D, rotate the hand" },
}

/** The owner's pictograms are 152 by 65, a hand and its cards in a frame of the action's colour. */
const ACTION_RATIO: [number, number] = [152, 65]

const actionSlots: ArtSlot[] = ACTION_KEYS.map((key) => {
  const { letter, field, label } = ACTIONS[key]
  return { name: `action-${key}`, aliases: [`action-${letter}`, `icon-action-${letter}`], label, ratio: ACTION_RATIO, maxSize: 512, docId: GAME_ID, place: setField(field) }
})

const gameSlots: ArtSlot[] = [
  { name: "card-back", aliases: ["back"], label: "Back of the cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  { name: "mat", label: "Table mat (optional)", maxSize: 2400, docId: GAME_ID, place: setField("mat") },
  ...actionSlots,
]

/** The logo and the favicon are the shared `settings.logo` and `settings.favicon`: the same fields as every other game. The owner's favicon (`ICON_01.svg`) is the one of dnup.game, the "d" in green. */
const settingsSlots: ArtSlot[] = [
  { name: "logo", aliases: ["logo-dnup", "logo-dnup-1080"], label: "Logo", maxSize: 1024, docId: SETTINGS_ID, place: setField("logo") },
  { name: "favicon", aliases: ["icon", "icon-01"], label: "Favicon", ratio: [1, 1], maxSize: 512, docId: SETTINGS_ID, place: setField("favicon") },
]

export const ART_SLOTS: ArtSlot[] = [...faceSlots, ...gameSlots, ...settingsSlots]
