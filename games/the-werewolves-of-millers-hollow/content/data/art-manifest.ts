import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { BUILDINGS, ROLES, titleOf } from "../../apps/studio/schemaTypes/constants.ts"
import { buildingId, roleId } from "./names.ts"

// Every official picture the content needs, and where it goes. A file that fills a slot is named after the slot (`seer.png`) or after its official file (`card-seer.png`, the names of the art folder of the pipeline,
// mostly The Pact's files). The art folder is outside the repo and is passed with an absolute `--art-dir`. Never a picture made for the platform: only the publisher's.

export const GAME_ID = "game"

/** The shared `settings` singleton, which holds the logo of every game */
export const SETTINGS_ID = "settings"

/** The file of each character where its official name is not its key: the Pact's names (the Raven is its Scandalmonger, the Stuttering Judge its Wandering Judge). */
const ROLE_FILES: Record<string, string> = {
  villager: "card-simple-villager",
  littleGirl: "card-little-girl",
  villageIdiot: "card-village-idiot",
  trustedVillager: "card-trusted-villager",
  sister: "card-two-sisters",
  brother: "card-three-brothers",
  judge: "card-wandering-judge",
  knight: "card-knight-with-the-rusty-sword",
  servant: "card-devoted-servant",
  bearTamer: "card-bear-tamer",
  manipulator: "card-prejudiced-manipulator",
  wildChild: "card-wild-child",
  wolfHound: "card-wolf-hound",
  whiteWerewolf: "card-white-werewolf",
  bigBadWolf: "card-big-bad-wolf",
  cursedWolfFather: "card-cursed-wolf-father",
  raven: "card-scandalmonger",
}

const BUILDING_FILES: Record<string, string> = {
  farm: "building-farms",
  barber: "building-barber-shop",
  tavern: "building-pub",
  bailiff: "building-bailiffs-house",
}

/** The character cards are round, printed on a square: a square picture. */
const SQUARE: [number, number] = [1, 1]

const roleSlots: ArtSlot[] = ROLES.map(({ value }) => ({
  name: value,
  aliases: [ROLE_FILES[value] ?? `card-${value}`],
  label: `Card of the ${titleOf(ROLES, value)}`,
  ratio: SQUARE,
  maxSize: 1024,
  docId: roleId(value),
  place: setField("image"),
}))

const buildingSlots: ArtSlot[] = BUILDINGS.map(({ value }) => ({
  name: value,
  aliases: [BUILDING_FILES[value] ?? `building-${value}`],
  label: `${titleOf(BUILDINGS, value)}`,
  maxSize: 1024,
  docId: buildingId(value),
  place: setField("image"),
}))

const gameSlots: ArtSlot[] = [
  { name: "card-back", aliases: ["back"], label: "Back of the cards", ratio: SQUARE, maxSize: 1024, docId: GAME_ID, place: setField("cardBack") },
  { name: "token-sheriff", label: "Sheriff", maxSize: 1024, docId: GAME_ID, place: setField("sheriff") },
  { name: "token-anonymous-accusation-poster", label: "Raven's poster", maxSize: 1024, docId: GAME_ID, place: setField("poster") },
  { name: "token-fire", label: "Fire", maxSize: 1024, docId: GAME_ID, place: setField("fire") },
  { name: "token-vagabond-bindle", label: "Vagabond's bindle", maxSize: 1024, docId: GAME_ID, place: setField("bindle") },
  // One square of one colour, transparent, that repeats with no seam: the streets of the village (the official buildings of The Village) with the Werewolf of the cards over the roofs
  { name: "table-motif", label: "Table motif", ratio: SQUARE, maxSize: 2048, docId: GAME_ID, place: setField("tableMotif") },
]

/** The official French logo of the 2020 edition, "Loups-Garous de Thiercelieux" (Lui-Même / Asmodee): the logo the board shows in its corner */
const settingsSlots: ArtSlot[] = [{ name: "logo", label: "Logo", maxSize: 1500, docId: SETTINGS_ID, place: setField("logo") }]

export const ART_SLOTS: ArtSlot[] = [...roleSlots, ...buildingSlots, ...gameSlots, ...settingsSlots]
