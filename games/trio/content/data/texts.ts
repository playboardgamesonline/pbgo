import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/**
 * The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (`core/server/settings.ts`: every character outside letters, digits, `_` and `-` becomes `_`). A seed that wrote another one would add each text a second time to a
 * list the Copy page had already saved, since the merge pairs the items by `_key`.
 */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/**
 * The words the engine names by key instead of carrying them (docs/engine/01-the-game/07-parameters.md, "The words of options and scores"): the label and the help of the one option, the mode of the table (`option.spicy.*`), and the line of the score of
 * each trio won (`scoreLines` of `GAME`: `score.trio`, filled with its `{number}`). `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. The names of the modes are the rulebooks': Simple and Spicy in English, Simple
 * and Picante in French, Mild and Pikant in German (the German booklet's grades), and a trio of a number is the German booklet's "7er-Trio"; Spanish has no rulebook, so its words are PBGO's own. Written for the platform, for the owner to read.
 */
export const ENGINE_TEXTS: (Localized & { key: string })[] = [
  { key: "option.spicy.label", fr: "Mode picante", en: "Spicy mode", es: "Modo picante", de: "Modus Pikant" },
  {
    key: "option.spicy.help",
    fr: "Gagnez avec 2 trios liés plutôt qu’avec 3 trios quelconques. Le trio de 7 gagne toujours aussitôt.",
    en: "Win with 2 connected trios instead of any 3 trios. The trio of 7s still wins at once.",
    es: "Gana con 2 tríos conectados en lugar de 3 tríos cualesquiera. El trío de 7 sigue ganando al instante.",
    de: "Gewinnt mit 2 verbundenen Trios statt mit 3 beliebigen Trios. Das 7er-Trio gewinnt weiterhin sofort.",
  },
  { key: "score.trio", fr: "Trio de {number}", en: "Trio of {number}s", es: "Trío de {number}", de: "{number}er-Trio" },
]

/**
 * The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the places and the hands a card cannot be revealed from, the others being worded by the platform. `parity/engine.test.ts` keeps this list equal to `ERROR_CODES`. A
 * player only meets them through a screen that is out of date, since the board offers no card the engine would refuse. French has the platform's "vous" and the French leaflet's words (le centre de la table, face visible), German the German booklet's
 * (die Tischmitte, offen). Written for the platform, for the owner to read.
 */
export const ERROR_MESSAGES: (Localized & { code: string })[] = [
  {
    code: "EMPTY_PLACE",
    fr: "Il n’y a plus de carte à cet endroit du centre de la table : elle a été gagnée dans un trio.",
    en: "No card lies at that place of the middle any more: it was won in a trio.",
    es: "Ya no hay ninguna carta en ese lugar del centro de la mesa: se ganó en un trío.",
    de: "An dieser Stelle der Tischmitte liegt keine Karte mehr: Sie wurde in einem Trio gewonnen.",
  },
  {
    code: "FACE_UP",
    fr: "Cette carte du centre de la table est déjà face visible.",
    en: "That card of the middle is already face up.",
    es: "Esa carta del centro de la mesa ya está boca arriba.",
    de: "Diese Karte der Tischmitte liegt schon offen.",
  },
  {
    code: "EMPTY_HAND",
    fr: "Cette main n’a plus de carte.",
    en: "That hand holds no card.",
    es: "Esa mano ya no tiene ninguna carta.",
    de: "Diese Hand hat keine Karte mehr.",
  },
]

/** A `localeString` of the four languages from one of the lists above (the key, or the code, left out) */
const words = ({ fr, en, es, de }: Localized): Localized => ({ fr, en, es, de })

/**
 * The part of the shared `texts` document that the seed fills: the engine's words (one keyed item each, the `_key` the Copy page writes) and the messages of the game's own error codes (one keyed item each, keyed by its code), so that the seed adds the
 * ones Sanity lacks and keeps the ones edited in the Studio. Everything else of Copy (the interface labels, the messages of the shared codes, which the platform words, the victory phrases) is set in the Studio and left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    engineTexts: ENGINE_TEXTS.map(({ key, ...text }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: localeText(words(text)) })),
    errorMessages: ERROR_MESSAGES.map(({ code, ...message }) => ({ _key: code, _type: "errorMessage", code, message: localeString(words(message)) })),
  }
}
