import type { SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/** A text in the languages that have a source: Spanish and German are left out, gaps for the Studio, and never a translation the seed cannot source (the board shows the English meanwhile). */
type Said = { fr: string; en: string }

/**
 * The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (`core/server/settings.ts`: every character outside letters, digits, `_` and `-` becomes `_`). A seed that wrote another one would add each text a second time to a
 * list the Copy page had already saved, since the merge pairs the items by `_key`.
 */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/**
 * The words the engine names by key instead of carrying them (docs/engine/01-the-game/07-parameters.md, "The words of options and scores"): the game has no option, so only the lines of the score of a player, listed in `scoreLines` of `GAME`: the
 * hands played and the hands the player finished first, by playing their last card (`score.<line>`). `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. English follows the English rulebook's words (a hand,
 * "be the first to discard all the cards from your hand"), French the French rulebook's (une manche, « soyez le premier ou la première à vous défausser de toutes les cartes de votre main »): both are written for the platform, for the owner to read.
 * Spanish and German have no source and stay empty.
 */
export const ENGINE_TEXTS: (Said & { key: string })[] = [
  { key: "score.hands", fr: "Manches jouées", en: "Hands played" },
  { key: "score.ended", fr: "Manches terminées en premier", en: "Hands finished first" },
]

/** A `localeText` of the shared Studio schema with the languages that have a text. The content kit's builders refuse an empty language; here Spanish and German stay empty on purpose, as in the colours. */
const localeTextOf = ({ fr, en }: Said) => ({ _type: "localeText" as const, fr, en })

/**
 * The part of the shared `texts` document that the seed fills: the engine's words, one keyed item each (the `_key` the Copy page writes), so that the seed adds the ones Sanity lacks and keeps the ones edited in the Studio. Everything else of
 * Copy (the interface labels, the messages of the error codes, the victory phrases, the words of the board) is set in the Studio or comes with the board, and is left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    engineTexts: ENGINE_TEXTS.map(({ key, ...words }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: localeTextOf(words) })),
  }
}
