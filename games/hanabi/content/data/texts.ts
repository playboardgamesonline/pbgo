import { localeString } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"
import { RATING_KEYS, ratingField } from "../../apps/studio/schemaTypes/constants.ts"
import type { RatingKey } from "../../apps/studio/schemaTypes/constants.ts"

export const TEXTS_ID = "texts"

type RatingWords = { label: Localized; line: Localized }

/**
 * The words of the score ratings, the "Score ratings" tab of `texts`: the six of the 2019 booklet (pp. 6–7) and Divine, which Avalanche of Colors adds (Grands Feux rulebook, p. 9). The French labels are
 * the rulebooks' names of the ratings; the English, Spanish and German labels and every sentence are PBGO's own words, written by an agent and never copied from a rulebook: for the owner to read.
 * Which rating a score gets is the engine's (the points are in `RATINGS` of the Studio's constants, for the titles of the form).
 */
export const RATING_WORDS: Record<RatingKey, RatingWords> = {
  risible: {
    label: { fr: "Risible", en: "Laughable", es: "Risible", de: "Lächerlich" },
    line: {
      fr: "Le public se moque, et vous aussi, un peu.",
      en: "The crowd is laughing, and not with you.",
      es: "Risas entre el público, y no precisamente de admiración.",
      de: "Das Publikum lacht – und nicht mit euch.",
    },
  },
  mediocre: {
    label: { fr: "Médiocre", en: "Mediocre", es: "Mediocre", de: "Mittelmäßig" },
    line: {
      fr: "Des bravos tièdes, et déjà on parle d’autre chose.",
      en: "A few lukewarm cheers, then everyone heads home.",
      es: "Aplausos tibios y todos a casa.",
      de: "Lauer Applaus, dann geht jeder nach Hause.",
    },
  },
  honorable: {
    label: { fr: "Honorable", en: "Honorable", es: "Honorable", de: "Respektabel" },
    line: {
      fr: "Un spectacle correct : on a bien regardé en l’air.",
      en: "A decent show: people did look up.",
      es: "Un espectáculo digno: la gente levantó la vista.",
      de: "Eine ordentliche Show: Man hat immerhin nach oben geschaut.",
    },
  },
  excellent: {
    label: { fr: "Excellente", en: "Excellent", es: "Excelente", de: "Ausgezeichnet" },
    line: {
      fr: "Le ciel s’embrase et la foule en redemande.",
      en: "The sky lights up and the crowd wants more.",
      es: "El cielo se ilumina y el público pide más.",
      de: "Der Himmel leuchtet, das Publikum will mehr.",
    },
  },
  extraordinary: {
    label: { fr: "Extraordinaire", en: "Extraordinary", es: "Extraordinario", de: "Außergewöhnlich" },
    line: {
      fr: "Un feu d’artifice dont on parlera pendant des années.",
      en: "A show people will be talking about for years.",
      es: "Un espectáculo del que se hablará durante años.",
      de: "Eine Show, über die man noch Jahre sprechen wird.",
    },
  },
  legendary: {
    label: { fr: "Légendaire", en: "Legendary", es: "Legendario", de: "Legendär" },
    line: {
      fr: "Silence total, puis l’ovation : on a vu l’impossible.",
      en: "Total silence, then a standing ovation: you pulled off the impossible.",
      es: "Silencio absoluto y, después, una ovación: lo imposible existe.",
      de: "Atemlose Stille, dann tosender Applaus: Das Unmögliche ist gelungen.",
    },
  },
  divine: {
    label: { fr: "Divine", en: "Divine", es: "Divino", de: "Göttlich" },
    line: {
      fr: "Même les étoiles ont applaudi.",
      en: "Even the stars applauded.",
      es: "Hasta las estrellas aplaudieron.",
      de: "Sogar die Sterne haben applaudiert.",
    },
  },
}

/**
 * The part of the shared `texts` document that the seed fills: the words of the seven ratings, one field each (`ratingRisible`…), so that the seed adds the ones Sanity lacks and keeps the ones edited in the
 * Studio. Everything else of Copy (the interface labels, the messages, the words of the engine and of the board) is set elsewhere and left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    ...Object.fromEntries(RATING_KEYS.map((key) => [ratingField(key), { label: localeString(RATING_WORDS[key].label), line: localeString(RATING_WORDS[key].line) }])),
  }
}
