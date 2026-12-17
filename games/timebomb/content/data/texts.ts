import type { SeedDoc } from "@pbgo/content-kit"
import { localeStringOf, type Said } from "./said.ts"

export const TEXTS_ID = "texts"

/**
 * The words of the board: the fields of the "Board" tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list and to the Studio). The `{placeholders}` are filled in by the board: `{number}` and `{rounds}`
 * are a round and the rounds of a game, `{count}` a number of cuts or of wires, `{safe}`, `{defusing}` and `{bomb}` how many wires of each kind, `{wires}` the wires each player is dealt, `{target}` the name of a player, `{wire}` the name of a wire card
 * (the `name` of its document) and `{team}` the name of a team (the `name` of its document).
 *
 * English is the base every language falls back to and follows the words of the rules spec (`docs/games/timebomb/rules.md`, which translates the French rulebook); French follows the owner's French rulebook (IELLO, 2016): manche, couper un Câble chez
 * un autre joueur, Câble Sécurisé, Câble de Désamorçage, carte Bombe, carte Rôle, révéler, and pp. 10 to 12 for the ends. The board speaks to a player as "tu", like the prompts of the other games. Both are for the owner to read; Spanish and German have
 * no source and stay empty (the board shows the English). A sentence of the history says what the player did and leaves out who, since the ticker heads each turn with the name.
 */
export const BOARD_WORDS: (Said & { key: string })[] = [
  { key: "round", fr: "Manche {number} sur {rounds}", en: "Round {number} of {rounds}" },
  { key: "cutsLeft", fr: "Coupes restantes : {count}", en: "Cuts left: {count}" },
  { key: "yourWires", fr: "Tes Câbles", en: "Your wires" },
  { key: "wireCounts", fr: "Sécurisés {safe} · Désamorçage {defusing} · Bombe {bomb}", en: "Safe {safe} · Defusing {defusing} · Bomb {bomb}" },
  { key: "cutPrompt", fr: "Coupe un Câble chez un autre joueur", en: "Cut a wire of another player" },
  { key: "defusingToFind", fr: "{count} Câbles de Désamorçage à trouver", en: "{count} defusing wires to find" },
  { key: "teamWins", fr: "Victoire de l’{team}", en: "Victory for the {team}" },
  { key: "endDefused", fr: "Tous les Câbles de Désamorçage sont révélés", en: "Every defusing wire in play has been revealed" },
  { key: "endExploded", fr: "La carte Bombe est révélée", en: "The bomb has been revealed" },
  { key: "endTime", fr: "Les quatre manches sont terminées", en: "The fourth round has ended" },
  { key: "cutWire", fr: "Couper le Câble {number} de {target}", en: "Cut wire {number} of {target}" },
  { key: "eventRole", fr: "Regarde sa carte Rôle", en: "Looks at their role card" },
  { key: "eventRound", fr: "Manche {number} : {wires} Câbles chacun", en: "Round {number}: {wires} wires each" },
  { key: "eventLook", fr: "Regarde ses Câbles", en: "Looks at their wires" },
  { key: "eventCut", fr: "Coupe un Câble de {target} : {wire}", en: "Cuts a wire of {target}: {wire}" },
  { key: "eventReveal", fr: "Les rôles et les Câbles sont révélés", en: "Every role and wire is turned face up" },
  { key: "momentCut", fr: "{player} coupe un de tes Câbles", en: "{player} cuts one of your wires" },
]

/**
 * The sentences that crown the winners of a table: the shared `victoryPhrases` of `texts` (a `localeStringList`), which the Launch list of the gamemaster asks for (`missingTexts` of core). The board does not read them: it announces the end in its
 * own words, the team that won and how (`teamWins` and the `end*` words above). Where a screen reads them, core's announcement of the end (`winnerAnnouncement`) picks one whoever won, shows what comes before `{pseudo}` and puts the winners under it, so
 * each phrase fits a win of either team, ends with `{pseudo}` and leads into the names; the game counts no points, so none names `{points}`. Three in each language, in the voice of the two rulebooks, which open on "London, 1890" (the wires, the wire
 * cutters, the bluff; in French the Câble of the board and the Pince Coupante of the booklet). Written for the platform, for the owner to read; Spanish and German have no source and stay empty (the English is shown).
 */
export const VICTORY_PHRASES: Record<keyof Said, string[]> = {
  fr: [
    "Londres, 1890 : le dernier Câble est coupé, et la victoire revient à {pseudo}",
    "Vrai ou faux, la Pince Coupante a tranché : victoire pour {pseudo}",
    "Des nerfs d’acier et la main sûre : bien joué, {pseudo}",
  ],
  en: [
    "London, 1890: the last wire is cut, and the day goes to {pseudo}",
    "Truth or lie, the wire cutters have spoken: victory to {pseudo}",
    "Nerves of steel and a steady hand: well played, {pseudo}",
  ],
}

/**
 * The part of the shared `texts` document that the seed fills: the victory phrases, and the words of the board, one `localeString` each under the name of its field, so that the seed adds the ones Sanity lacks and keeps the ones edited in the Studio.
 * The engine names no text (no option, no line of score: `content/parity/engine.test.ts`) and refuses with the codes the platform words, so `engineTexts` and `errorMessages` get nothing. Everything else of Copy is set in the Studio and left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    victoryPhrases: { _type: "localeStringList", fr: [...VICTORY_PHRASES.fr], en: [...VICTORY_PHRASES.en] },
    ...Object.fromEntries(BOARD_WORDS.map(({ key, ...words }) => [key, localeStringOf(words)])),
  }
}
