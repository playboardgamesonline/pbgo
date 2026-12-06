import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { COLOR_KEYS, COLORS, ROCKET_VALUES, TASK_TOKEN_KEYS, TASK_TOKENS, titleOf } from "../../apps/studio/schemaTypes/constants.ts"
import { COLOR_CARD_LIST } from "./color-cards.ts"
import { colorId } from "./colors.ts"
import { GAME_ID } from "./game.ts"
import { rocketCardId } from "./rocket-cards.ts"
import { SETTINGS_ID } from "./settings.ts"
import { TASK_CARD_LIST } from "./task-cards.ts"
import { taskTokenId } from "./task-tokens.ts"

// Every image The Crew's content needs, and where it goes. A file that fills a slot is named after the slot (`color-card-pink-7.png`, `card-back.png`, `logo.svg`…), case and underscores aside. The owner's
// material has no file of a card, a token or a pictogram yet (`_ASSETS/catalog/games/the-crew` holds the press kit: the box, its back and its contents): until those files come (the game-assets step), the slots
// answer to their own names and check no proportions. The logo and the favicon are the pictures of the platform's entry (`assets/the-crew/the-crew-the-quest-for-planet-nine/platform`), which fill their slots
// under their own names. The art folder is outside the repo and is passed with an absolute `--art-dir`. See docs/content-pipeline.md.

const colorTitle = (key: string) => titleOf(COLORS, key) ?? key

/** The pictogram of each color: the symbol its cards print (p. 3), a looped arrow for blue, a triangle for green, a square for pink and a cross for yellow. */
const pictogramSlots: ArtSlot[] = COLOR_KEYS.map((color) => ({
  name: `pictogram-${color}`,
  label: `Pictogram of the ${colorTitle(color)} color`,
  maxSize: 512,
  docId: colorId(color),
  place: setField("pictogram"),
}))

/** One slot per color card: 36 faces, each card being the only one of its kind. The slot is named after the card's document. */
const colorCardSlots: ArtSlot[] = COLOR_CARD_LIST.map(({ color, value, id }) => ({
  name: id,
  label: `Face of the ${colorTitle(color)} ${value}`,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

/** One slot per rocket card: the four faces, 1 to 4. */
const rocketCardSlots: ArtSlot[] = ROCKET_VALUES.map((value) => ({
  name: rocketCardId(value),
  label: `Face of the rocket ${value}`,
  maxSize: 1400,
  docId: rocketCardId(value),
  place: setField("image"),
}))

/** One slot per task card: 36 faces, the small versions of the color cards. */
const taskCardSlots: ArtSlot[] = TASK_CARD_LIST.map(({ color, value, id }) => ({
  name: id,
  label: `Face of the task card ${colorTitle(color)} ${value}`,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

/** One slot per task token: the numbers 1 to 5, the Ω and the four arrows. */
const taskTokenSlots: ArtSlot[] = TASK_TOKEN_KEYS.map((key) => ({
  name: taskTokenId(key),
  label: `Task token ${titleOf(TASK_TOKENS, key) ?? key}`,
  maxSize: 512,
  docId: taskTokenId(key),
  place: setField("image"),
}))

/** The pictures of the `game` document, in the order of its tabs. */
const gameSlots: ArtSlot[] = [
  { name: "mat", label: "Table mat (optional)", maxSize: 2400, docId: GAME_ID, place: setField("mat") },
  { name: "card-back", aliases: ["back"], label: "Back of the playing cards", maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  { name: "task-card-back", label: "Back of the task cards", maxSize: 1400, docId: GAME_ID, place: setField("taskCardBack") },
  { name: "reminder-card", label: "Reminder card", maxSize: 1400, docId: GAME_ID, place: setField("reminderCard") },
  { name: "radio-token-green", label: "Radio communication token, green side", maxSize: 512, docId: GAME_ID, place: setField("radioTokenGreen") },
  { name: "radio-token-red", label: "Radio communication token, red side", maxSize: 512, docId: GAME_ID, place: setField("radioTokenRed") },
  { name: "distress-token-active", label: "Distress signal token, active side", maxSize: 512, docId: GAME_ID, place: setField("distressTokenActive") },
  { name: "distress-token-inactive", label: "Distress signal token, inactive side", maxSize: 512, docId: GAME_ID, place: setField("distressTokenInactive") },
  { name: "commander-token", label: "Commander token", maxSize: 512, docId: GAME_ID, place: setField("commanderToken") },
]

/**
 * The logo and the favicon are the shared `settings.logo` and `settings.favicon`: the same fields as every other game. The logo is the white lettering of the rulebook's cover, the SVG of the platform's entry
 * (`game-the-crew-the-quest-for-planet-nine-logo.svg`), which the dark start screen of a table shows as it is; the favicon is the owner's square icon of the entry, an astronaut's helmet
 * (`game-the-crew-the-quest-for-planet-nine-icon.png`, 512 px).
 */
const settingsSlots: ArtSlot[] = [
  { name: "logo", aliases: ["game-the-crew-the-quest-for-planet-nine-logo"], label: "Logo", maxSize: 1024, docId: SETTINGS_ID, place: setField("logo") },
  { name: "favicon", aliases: ["game-the-crew-the-quest-for-planet-nine-icon"], label: "Favicon", ratio: [1, 1], maxSize: 512, docId: SETTINGS_ID, place: setField("favicon") },
]

export const ART_SLOTS: ArtSlot[] = [...pictogramSlots, ...colorCardSlots, ...rocketCardSlots, ...taskCardSlots, ...taskTokenSlots, ...gameSlots, ...settingsSlots]
