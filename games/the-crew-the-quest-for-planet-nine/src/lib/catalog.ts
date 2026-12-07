import { CATALOGUE, type CardKey, type Color, COLORS, TASK_KEYS, type TaskKey, type Token, TOKENS } from "@the-crew-the-quest-for-planet-nine/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** One value for each of the 40 playing cards, by their key in the engine's catalogue */
export const byCard = <T>(make: (key: CardKey) => T) => Object.fromEntries(CATALOGUE.map((key) => [key, make(key)])) as Record<CardKey, T>

/** One value for each of the 36 task cards, by their key */
export const byTask = <T>(make: (key: TaskKey) => T) => Object.fromEntries(TASK_KEYS.map((key) => [key, make(key)])) as Record<TaskKey, T>

/** One value for each of the ten task tokens, by their key */
export const byToken = <T>(make: (key: Token) => T) => Object.fromEntries(TOKENS.map((key) => [key, make(key)])) as Record<Token, T>

/** One value for each of the four colors, by their key */
export const byColor = <T>(make: (key: Color) => T) => Object.fromEntries(COLORS.map((key) => [key, make(key)])) as Record<Color, T>

/**
 * What the board shows from Sanity: no text, no picture and no colour comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a stand-in; a colour it does not have is `null` and the
 * stand-in is the kit's paper. What is missing stays in sight instead of being covered by a copy kept here.
 */
export type ClientCatalog = {
  /** The face of each playing card, by its key in the engine's catalogue (`pink-7`, `rocket-4`): the `image` of its `colorCard` or `rocketCard` document, `null` while it has none */
  faces: Record<CardKey, string | null>
  /** The colour of each playing card, `#RRGGBB`: the `color` of its color's document, or of its `rocketCard` document; `null` while Sanity has none. A stand-in is painted with it */
  inks: Record<CardKey, string | null>
  /** The back of the 40 playing cards: `cardBack` of the `game` document */
  backUrl: string | null
  /** The face of each task card, by its key (the color card it names): the `image` of its `taskCard` document */
  tasks: Record<TaskKey, string | null>
  /** The back of the task cards: `taskCardBack` of the `game` document */
  taskBackUrl: string | null
  /** The picture of each task token, by its key: the `image` of its `taskToken` document */
  tokens: Record<Token, string | null>
  /** The two sides of the radio communication token: `radioTokenGreen` and `radioTokenRed` of the `game` document */
  radio: { green: string | null; red: string | null }
  /** Each color: its name in the language asked (the `name` of its `color` document) and its pictogram */
  colors: Record<Color, { name: string; pictogram: string | null }>
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker, and there is no picture and no colour. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: byCard(() => null),
  inks: byCard(() => null),
  backUrl: null,
  tasks: byTask(() => null),
  taskBackUrl: null,
  tokens: byToken(() => null),
  radio: { green: null, red: null },
  colors: byColor((key) => ({ name: missing(`colors.${key}.name`), pictogram: null })),
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}
