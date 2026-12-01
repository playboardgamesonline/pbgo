import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { TEAMS, WIRES, titleOf } from "../../apps/studio/schemaTypes/constants.ts"
import type { WireKey } from "../../apps/studio/schemaTypes/constants.ts"
import { GAME_ID } from "./game.ts"
import { ROLE_CARD_LIST } from "./role-cards.ts"
import { SETTINGS_ID } from "./settings.ts"
import { WIRE_CARD_LIST } from "./wire-cards.ts"

// Every image the TimeBomb content needs, and where it goes. A file that fills a slot is named after the slot: `sherlock-1.png`, `wire-safe.png`, `role-card-back.png`… Case and `_` do not matter, and the owner's files
// (`~/Companies/PBGO/_ASSETS/catalog/games/timebomb/`) fill their slots under the names they have: `CARD_SHERLOCK_1.png` to `CARD_SHERLOCK_5.png`, `CARD_MORIARTY_1.png` to `CARD_MORIARTY_3.png`, `CARD_ROLE_BACK.png`,
// `CARD_WIRE_DEFUSE.png`, `CARD_BOMB.png`, `TOKEN_PLIERS.png` and `LOGO_TIME_BOMB.png`. Two of them do not, on purpose: the rulebook shows the back of the wire cards as a brown card crossed by a green wire and the safe wire as
// the bomb's clock in grey (pp. 3 and 6), while the owner's `CARD_WIRE_BACK.png` is the clock in grey and `CARD_WIRE_SAFE.png` the green wire. Which picture is which is the owner's to say, so neither name fills a slot: the
// art step gives the two files the names of their slots, `wire-card-back` and `wire-safe`, once it is settled. The art folder is outside the repo and is passed with an absolute `--art-dir`. See docs/content-pipeline.md.

/** The owner's faces and backs are 330 by 600 (11:20). */
const CARD_RATIO: [number, number] = [330, 600]

/** One slot per role card: eight faces, one card each. The slot is named after the team and the face. */
const roleSlots: ArtSlot[] = ROLE_CARD_LIST.map(({ team, face, id }) => ({
  name: `${team}-${face}`,
  aliases: [`card-${team}-${face}`],
  label: `Face ${face} of the ${titleOf(TEAMS, team) ?? team}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

/** The names of the owner's files that fill a wire face as they are: none for the safe wire (see above). */
const OWNER_WIRE_FILES: Record<WireKey, string[]> = { safe: [], defusing: ["card-wire-defuse"], bomb: ["card-bomb"] }

/** One slot per kind of wire card: three faces for the 40 cards, since every copy of a kind shares its picture. */
const wireSlots: ArtSlot[] = WIRE_CARD_LIST.map(({ key, id }) => ({
  name: `wire-${key}`,
  aliases: OWNER_WIRE_FILES[key],
  label: `Face of the ${(titleOf(WIRES, key) ?? key).toLowerCase()}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

const gameSlots: ArtSlot[] = [
  { name: "role-card-back", aliases: ["card-role-back"], label: "Back of the role cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("roleCardBack") },
  { name: "wire-card-back", label: "Back of the wire cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("wireCardBack") },
  { name: "wire-cutters", aliases: ["token-pliers"], label: "Wire cutters token", maxSize: 1024, docId: GAME_ID, place: setField("wireCutters") },
  { name: "mat", label: "Table mat (optional)", maxSize: 2400, docId: GAME_ID, place: setField("mat") },
]

/** The logo is the shared `settings.logo`: the same field as every other game. */
const settingsSlots: ArtSlot[] = [{ name: "logo", aliases: ["logo-time-bomb"], label: "Logo", maxSize: 1024, docId: SETTINGS_ID, place: setField("logo") }]

export const ART_SLOTS: ArtSlot[] = [...roleSlots, ...wireSlots, ...gameSlots, ...settingsSlots]
