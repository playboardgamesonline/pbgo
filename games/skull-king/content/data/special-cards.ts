import type { SeedDoc } from "@pbgo/content-kit"
import { SPECIAL_CARD_KEYS, SPECIAL_COPIES } from "../../apps/studio/schemaTypes/constants.ts"
import type { SpecialCardKey } from "../../apps/studio/schemaTypes/constants.ts"
import { localeName } from "./names.ts"
import type { Name } from "./names.ts"

// The names of the special cards. The five Pirates are named as the booklet names them (p. 18: Rosie D’ Laney, whose banner reads "Rosie de Laney"; Bendt the Bandit; Rascal of Roatan; Juanita Jade; Harry the
// Giant), the two Mermaids as the banners of their faces do (Alyra, Sirena), and the Skull King as he is: the faces print these names in English, so they are the same in every language. The Tigress and the
// Escape are words of the game (p. 10, p. 11), translated (names.ts). What a card beats, the Tigress's choice and the bonus points are the engine's.
const NAMES: Record<SpecialCardKey, Name> = {
  "pirate-rosie": "Rosie D’ Laney",
  "pirate-bendt": "Bendt the Bandit",
  "pirate-rascal": "Rascal of Roatan",
  "pirate-juanita": "Juanita Jade",
  "pirate-harry": "Harry the Giant",
  tigress: { en: "Tigress", fr: "Tigresse", es: "Tigresa", de: "Tigerin" },
  "skull-king": "Skull King",
  "mermaid-alyra": "Alyra",
  "mermaid-sirena": "Sirena",
  escape: { en: "Escape", fr: "Fuite", es: "Huida", de: "Flucht" },
}

// What each special card does, for the hint the board shows above the hand (the kit's card hint), in the booklet's words (pp. 10–11), with French, Spanish and German DRAFTS for the owner to read (the owner's
// material has only the English booklet); the cards of one role say the same.
// The rules themselves are the engine's: these are words for the players.
type Effect = { en: string; fr: string; es: string; de: string }

type Role = "pirate" | "tigress" | "skull-king" | "mermaid" | "escape"

/** The role of a face, read from its key: the five Pirates and the two Mermaids carry it in front of their own names (the engine's `SPECIALS` says the same, `parity/engine.test.ts`). */
const roleOf = (key: SpecialCardKey): Role => (key.startsWith("pirate-") ? "pirate" : key.startsWith("mermaid-") ? "mermaid" : (key as Role))

const EFFECTS: Record<Role, Effect> = {
  pirate: {
    en: "Beats every suited card and the Mermaids, loses to the Skull King. Between Pirates, the first one played wins.",
    fr: "Bat toutes les cartes de couleur et les Sirènes, perd contre le Skull King. Entre Pirates, le premier joué l’emporte.",
    es: "Gana a todas las cartas de palo y a las Sirenas, pierde contra el Skull King. Entre Piratas, gana el primero jugado.",
    de: "Schlägt alle Farbkarten und die Meerjungfrauen, verliert gegen den Skull King. Unter Piraten gewinnt der zuerst gespielte.",
  },
  tigress: {
    en: "Plays as a Pirate or as an Escape: you choose when you play it.",
    fr: "Se joue comme un Pirate ou comme une Fuite : tu choisis en la jouant.",
    es: "Se juega como un Pirata o como una Huida: lo eliges al jugarla.",
    de: "Wird als Pirat oder als Flucht gespielt: Du entscheidest beim Ausspielen.",
  },
  "skull-king": {
    en: "Beats every suited card and every Pirate; only a Mermaid beats him.",
    fr: "Bat toutes les cartes de couleur et tous les Pirates ; seule une Sirène le bat.",
    es: "Gana a todas las cartas de palo y a todos los Piratas; solo una Sirena le gana.",
    de: "Schlägt alle Farbkarten und alle Piraten; nur eine Meerjungfrau schlägt ihn.",
  },
  mermaid: {
    en: "Beats every suited card and the Skull King, loses to the Pirates. Between the two Mermaids, the first one played wins.",
    fr: "Bat toutes les cartes de couleur et le Skull King, perd contre les Pirates. Entre les deux Sirènes, la première jouée l’emporte.",
    es: "Gana a todas las cartas de palo y al Skull King, pierde contra los Piratas. Entre las dos Sirenas, gana la primera jugada.",
    de: "Schlägt alle Farbkarten und den Skull King, verliert gegen die Piraten. Von den beiden Meerjungfrauen gewinnt die zuerst gespielte.",
  },
  escape: {
    en: "Loses to every other card. When every card of a trick is an Escape, the first one played wins.",
    fr: "Perd contre toutes les autres cartes. Si toutes les cartes d’un pli sont des Fuites, la première jouée l’emporte.",
    es: "Pierde contra todas las demás cartas. Si todas las cartas de una baza son Huidas, gana la primera jugada.",
    de: "Verliert gegen alle anderen Karten. Sind alle Karten eines Stichs Fluchten, gewinnt die zuerst gespielte.",
  },
}

/** The effect of a special card, as the seed writes it: the one of its role. */
export const specialEffectOf = (key: SpecialCardKey): Effect => EFFECTS[roleOf(key)]

/** The `_id` of a special card: `special-card-pirate-rosie`, `special-card-escape`. */
export const specialCardId = (key: SpecialCardKey) => `special-card-${key}`

/** The name of a special card, as the seed writes it. */
export const specialNameOf = (key: SpecialCardKey): Name => NAMES[key]

/** The seed documents of the ten faces of the special cards, in the order of the booklet's contents (p. 3), with their copies: the 14 special cards of the deck. */
export function buildSpecialCards(): SeedDoc[] {
  return SPECIAL_CARD_KEYS.map((key) => ({ _id: specialCardId(key), _type: "specialCard", key, name: localeName(NAMES[key]), effect: { _type: "localeText" as const, ...EFFECTS[roleOf(key)] }, quantity: SPECIAL_COPIES[key] }))
}
