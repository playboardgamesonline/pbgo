import { BONUS_TILES, type BonusTile, COLORS, type Color, type Face, FACES, RATING_KEYS, type RatingKey } from "@hanabi/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** One value for each of a list of keys */
const byKey = <K extends string, T>(keys: readonly K[], make: (key: K) => T) => Object.fromEntries(keys.map((key) => [key, make(key)])) as Record<K, T>

/** What the board shows of a colour, from its `suit` document: its name, the colour of the numbers printed on its faces (`#RRGGBB`), its pictogram and its firework burst */
export type SuitArt = {
  /** The name of the colour, in the language asked */
  name: string
  /** The hex code of the numbers printed on its faces, `null` while Sanity has none: the board then draws its marks in the light blue of the pictograms */
  color: string | null
  /** The pictogram printed on its faces (a light blue outline), `null` while Sanity has none */
  pictogram: string | null
  /** Its firework burst, `null` while Sanity has none */
  firework: string | null
}

/** A bonus tile of 5 Flamboyants, from its `bonusTile` document: its name, in the language asked, and its picture, `null` while Sanity has none */
export type TileArt = { name: string; icon: string | null }

/** The words of a rating of the score, from the Score ratings tab of `texts`: its name and its sentence */
export type RatingWords = { label: string; line: string }

/**
 * What the board shows from Sanity: no text and no picture comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a stand-in, so what is missing stays in sight instead of
 * being covered by a copy kept here. The game reads the published documents only: until the owner publishes the drafts of the seed, every picture is a stand-in and every word a marker.
 */
export type ClientCatalog = {
  /** The picture of each face, by its key in the engine (`red-3`, `black-5`): the `card` image of the Studio's `card-red-3`, `null` while it has none */
  faces: Record<Face, string | null>
  /** The back of every card: `cardBack` of the `game` document */
  back: string | null
  /** The game mat, the night sky the fireworks are laid on (the burst of each colour lights it as its firework is completed): `mat` of the `game` document */
  mat: string | null
  /** The blue token seen from above: `clueToken` of the `game` document */
  clueToken: string | null
  /** The stand every other player's hand is held up in, a 3D model (GLB): `cardHolderModel` of the `game` document */
  holder: string | null
  /** The three Error tiles in their four states, from 0 to 3 mistakes, stacked from top to bottom: `mistakes` of the `game` document */
  mistakes: string | null
  /** Each colour, the base game's and the expansions', by its key */
  suits: Record<Color, SuitArt>
  /** The six bonus tiles of 5 Flamboyants, by their key */
  tiles: Record<BonusTile, TileArt>
  /** The words of the seven ratings, by their key */
  ratings: Record<RatingKey, RatingWords>
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker and there is no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: byKey(FACES, () => null),
  back: null,
  mat: null,
  clueToken: null,
  holder: null,
  mistakes: null,
  suits: byKey(COLORS, (key) => ({ name: missing(`suits.${key}.name`), color: null, pictogram: null, firework: null })),
  tiles: byKey(BONUS_TILES, (key) => ({ name: missing(`tiles.${key}.name`), icon: null })),
  ratings: byKey(RATING_KEYS, (key) => ({ label: missing(`ratings.${key}.label`), line: missing(`ratings.${key}.line`) })),
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}

/** The name of a card, its colour's name and its value: "Red 3" */
export const cardName = (catalog: Pick<ClientCatalog, "suits">, color: Color, value: number) => `${catalog.suits[color].name} ${value}`
