import { localeString } from "@pbgo/content-kit"
import type { SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/**
 * The words of the board: the fields of the "Board" tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts`, which a test keeps equal to this list and to the Studio). They are Flip 7's own, word for word in the four languages, as its
 * seed writes them and as they are published in its Sanity project (read on 2026-11-29: the same): the 22 of its 28 that this game keeps, its six words of the Freeze, the Flip Three and the Second Chance being left out, and nothing is written
 * for the new cards, which get their words with the board. The `{placeholders}` are filled in by the board: `{target}` is a player, `{card}` a card (its figure, or the name of a card named by words), `{points}` and `{number}` numbers. Flip 7's
 * English is the base, its French follows its glossary (encore, stop, manche, doublon), and its Spanish and German were written by an agent and published by the owner. Two of them read as Flip 7 plays, for the owner to look at: `eventStay`
 * says the player banks their points, where here a stay banks nothing before the end of the round, and `busted` and `eventBust` say "doublon" in French, where this game's French booklet says "sauter".
 */
export const BOARD_WORDS = [
  { key: "hit", fr: "Encore", en: "Hit", es: "Pedir carta", de: "Ziehen" },
  { key: "stay", fr: "Stop", en: "Stay", es: "Plantarse", de: "Halten" },
  { key: "deal", fr: "Distribuer", en: "Deal", es: "Repartir", de: "Geben" },
  { key: "targetPlayer", fr: "Donner à {target}", en: "Give it to {target}", es: "Dárselo a {target}", de: "An {target} geben" },
  { key: "round", fr: "Manche {number}", en: "Round {number}", es: "Ronda {number}", de: "Runde {number}" },
  { key: "firstTo", fr: "Premier à {points}", en: "First to {points}", es: "Primero a {points}", de: "Erster bei {points}" },
  { key: "busted", fr: "Doublon", en: "Bust", es: "Repetida", de: "Doppelt" },
  { key: "stayed", fr: "Arrêté", en: "Stayed", es: "Plantado", de: "Gehalten" },
  { key: "start", fr: "On retourne !", en: "Let’s flip!", es: "¡A voltear!", de: "Los geht’s!" },
  { key: "flip7", fr: "Flip 7 !", en: "Flip 7!", es: "¡Flip 7!", de: "Flip 7!" },
  { key: "eventRound", fr: "distribue la manche {number}", en: "deals round {number}", es: "reparte la ronda {number}", de: "gibt Runde {number}" },
  { key: "eventDeal", fr: "reçoit {card}", en: "is dealt {card}", es: "recibe {card}", de: "bekommt {card}" },
  { key: "eventHit", fr: "en reprend une et retourne {card}", en: "hits and turns over {card}", es: "pide carta y voltea {card}", de: "zieht und deckt {card} auf" },
  { key: "eventFlip", fr: "retourne {card}", en: "flips {card}", es: "voltea {card}", de: "deckt {card} auf" },
  { key: "eventStay", fr: "s’arrête et met {points} en banque", en: "stays and banks {points}", es: "se planta y guarda {points}", de: "hält und sichert {points}" },
  { key: "eventBust", fr: "fait un doublon avec {card}", en: "busts on {card}", es: "repite {card} y queda fuera", de: "hat {card} doppelt und scheidet aus" },
  { key: "eventPlay", fr: "donne {card} à {target}", en: "gives {card} to {target}", es: "da {card} a {target}", de: "gibt {card} an {target}" },
  { key: "eventDiscarded", fr: "défausse {card}", en: "discards {card}", es: "descarta {card}", de: "legt {card} ab" },
  {
    key: "eventReshuffle",
    fr: "mélange la défausse en une nouvelle pioche",
    en: "shuffles the discard into a new deck",
    es: "baraja el descarte en un mazo nuevo",
    de: "mischt den Ablagestapel zu einem neuen Stapel",
  },
  { key: "eventFlip7", fr: "réussit un Flip 7 !", en: "makes a Flip 7!", es: "¡logra un Flip 7!", de: "schafft ein Flip 7!" },
  { key: "eventEnd", fr: "termine la manche", en: "ends the round", es: "termina la ronda", de: "beendet die Runde" },
  { key: "eventOver", fr: "termine la partie", en: "ends the game", es: "termina la partida", de: "beendet das Spiel" },
]

/**
 * The part of the shared `texts` document that the seed fills: the words of the board, one `localeString` each under the name of its field, so that the seed adds the ones Sanity lacks and keeps the ones edited in the Studio. Everything else of
 * Copy (the interface labels, the messages of the codes, the words of the engine, the victory phrases) is set in the Studio or comes in a later pass of the skill `game-sanity-create` (the engine's words after the engine, the victory phrases at
 * go-live), and is left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    ...Object.fromEntries(BOARD_WORDS.map(({ key, ...words }) => [key, localeString(words)])),
  }
}
