import type { SeedDoc } from "@pbgo/content-kit"
import type { Word } from "./names.ts"

export const TEXTS_ID = "texts"

/**
 * The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (`core/server/settings.ts`: every character outside letters, digits, `_` and `-` becomes `_`). A seed that wrote another
 * one would add each text a second time to a list the Copy page had already saved, since the merge pairs the items by `_key`.
 */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/**
 * The words the engine names by key instead of carrying them (docs/engine/01-the-game/07-parameters.md, "The words of options and scores"): the game has no option, so only the three lines of the score of a
 * player on the end screen, listed in `scoreLines` of `GAME` (`score.<line>`, the engine's reading 12). `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. English is the
 * booklet's, French a DRAFT for the owner to read (the owner's material has no French rulebook); Spanish and German have no source and stay empty, as for the names of the cards.
 * - `score.bids`, the bid points over the game: the column of the score sheet, "Bid Points" (p. 14).
 * - `score.bonus`, the bonus points scored over the game: the booklet's heading, "Bonus Points" (p. 13).
 * - `score.made`, the rounds whose bid was made exactly: put together from the booklet's words (p. 12: "Points are earned only if a player bids correctly"; p. 13: "if the player gets their bid").
 */
export const ENGINE_TEXTS: (Word & { key: string })[] = [
  { key: "score.bids", en: "Bid points", fr: "Points de pari" },
  { key: "score.bonus", en: "Bonus points", fr: "Points bonus" },
  { key: "score.made", en: "Bids made", fr: "Paris réussis" },
]

/**
 * The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the refusals only Skull King can explain, the others being worded by the platform. `parity/engine.test.ts` keeps this list equal to `ERROR_CODES` and to the
 * engine's own codes. The English is the sentence of the booklet that states the rule broken (p. 7, "Playing"), the French a DRAFT for the owner to read. A player only meets one through a screen
 * that is out of date, since the board offers only the cards the engine lets them play (`me.playable`).
 */
export const ERROR_MESSAGES: (Word & { code: string })[] = [
  {
    code: "MUST_FOLLOW_SUIT",
    en: "If a suited card (numbered) is led, and players want to play a suited card, they must play the same suit, if they have it.",
    fr: "Si une carte de couleur (numérotée) mène le pli et que vous voulez jouer une carte de couleur, vous devez jouer la même couleur si vous en avez une.",
  },
]

/**
 * The Copy document of the game (the shared `texts` of @pbgo/studio-kit): the words of the engine and the messages of its own codes, and nothing else yet (the words of the board and the victory phrases come
 * with the board and go-live). The content kit's builders refuse an empty language, so a text is written by hand, without its Spanish and German.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    errorMessages: ERROR_MESSAGES.map(({ code, en, fr }) => ({ _key: code, _type: "errorMessage", code, message: { _type: "localeString", en, fr } })),
    engineTexts: ENGINE_TEXTS.map(({ key, en, fr }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: { _type: "localeText", en, fr } })),
  }
}
