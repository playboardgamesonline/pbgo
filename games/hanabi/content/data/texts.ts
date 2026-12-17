import { localeString, localeText } from "@pbgo/content-kit"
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
 * The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (`core/server/settings.ts`: every character outside letters, digits, `_` and `-` becomes `_`). A seed that wrote another one would add each text a second time to a
 * list the Copy page had already saved, since the merge pairs the items by `_key`.
 */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/**
 * The words the engine names by key instead of carrying them (docs/engine/01-the-game/07-parameters.md, "The words of options and scores"): the label and the help of the aid, the notes of the cards (`option.clue-notes.*`), and of the three expansions of Grands Feux (`option.<catalog slug>.*`), and the lines of the
 * score of a table that won, one for each firework (`scoreLines` of `GAME`: `score.<colour>`). `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. PBGO's own words, in the four languages, for the owner to read.
 */
export const ENGINE_TEXTS: (Localized & { key: string })[] = [
  { key: "option.clue-notes.label", fr: "Notes sur les cartes", en: "Notes on the cards", es: "Notas en las cartas", de: "Notizen auf den Karten" },
  {
    key: "option.clue-notes.help",
    fr: "Chaque carte d’une main montre ce que les informations données en ont dit.",
    en: "Each card of a hand shows what the information given told about it.",
    es: "Cada carta de una mano muestra lo que las informaciones dadas dijeron de ella.",
    de: "Jede Karte einer Hand zeigt, was die gegebenen Hinweise über sie gesagt haben.",
  },
  { key: "option.hanabi-avalanche-of-colors.label", fr: "Avalanche de couleurs", en: "Avalanche of Colors", es: "Avalancha de colores", de: "Farbenlawine" },
  {
    key: "option.hanabi-avalanche-of-colors.help",
    fr: "Un sixième feu d’artifice, multicolore : ses cartes répondent à chaque information de couleur et ne sont jamais nommées.",
    en: "A sixth, multicolor firework: its cards answer every color clue and are never named.",
    es: "Un sexto fuego artificial, multicolor: sus cartas responden a cada información de color y nunca se nombran.",
    de: "Ein sechstes, mehrfarbiges Feuerwerk: Seine Karten antworten auf jeden Farbhinweis und werden nie genannt.",
  },
  { key: "option.hanabi-black-powder.label", fr: "Poudre noire", en: "Black Powder", es: "Pólvora negra", de: "Schwarzpulver" },
  {
    key: "option.hanabi-black-powder.help",
    fr: "Un feu d’artifice noir, construit du 5 au 1 : chaque carte qui lui manque à la fin coûte un point.",
    en: "A black firework, built from 5 down to 1: each card it lacks at the end costs a point.",
    es: "Un fuego artificial negro, construido del 5 al 1: cada carta que le falte al final cuesta un punto.",
    de: "Ein schwarzes Feuerwerk, von 5 bis 1 gebaut: Jede Karte, die ihm am Ende fehlt, kostet einen Punkt.",
  },
  { key: "option.hanabi-5-flamboyants.label", fr: "5 Flamboyants", en: "5 Flamboyants", es: "5 Flamboyants", de: "5 Flamboyants" },
  {
    key: "option.hanabi-5-flamboyants.help",
    fr: "Chaque feu d’artifice complet retourne une tuile bonus au lieu de rendre un jeton bleu.",
    en: "Each firework completed turns a bonus tile instead of bringing a blue token back.",
    es: "Cada fuego artificial completo da la vuelta a una loseta de bonificación en vez de devolver una ficha azul.",
    de: "Jedes vollständige Feuerwerk deckt ein Bonusplättchen auf, statt einen blauen Chip zurückzubringen.",
  },
  { key: "score.white", fr: "Feu d’artifice blanc", en: "White firework", es: "Fuego artificial blanco", de: "Weißes Feuerwerk" },
  { key: "score.red", fr: "Feu d’artifice rouge", en: "Red firework", es: "Fuego artificial rojo", de: "Rotes Feuerwerk" },
  { key: "score.blue", fr: "Feu d’artifice bleu", en: "Blue firework", es: "Fuego artificial azul", de: "Blaues Feuerwerk" },
  { key: "score.yellow", fr: "Feu d’artifice jaune", en: "Yellow firework", es: "Fuego artificial amarillo", de: "Gelbes Feuerwerk" },
  { key: "score.green", fr: "Feu d’artifice vert", en: "Green firework", es: "Fuego artificial verde", de: "Grünes Feuerwerk" },
  { key: "score.multi", fr: "Feu d’artifice multicolore", en: "Multicolor firework", es: "Fuego artificial multicolor", de: "Mehrfarbiges Feuerwerk" },
  { key: "score.black", fr: "Feu d’artifice noir", en: "Black firework", es: "Fuego artificial negro", de: "Schwarzes Feuerwerk" },
]

/**
 * The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the refusals only Hanabi can explain, the two ends of the box lid, the others being worded by the platform. `parity/engine.test.ts` keeps this list equal to
 * `ERROR_CODES`. A player only meets them through a screen that is out of date, since the board does not offer what the lid forbids. French has the platform's "vous". PBGO's own words, in the four languages, for the owner to read.
 */
export const ERROR_MESSAGES: (Localized & { code: string })[] = [
  {
    code: "NO_CLUE_TOKEN",
    fr: "Il n’y a plus de jeton bleu dans le couvercle : vous ne pouvez pas donner d’information.",
    en: "There is no blue token left in the lid: you cannot give information.",
    es: "Ya no queda ninguna ficha azul en la tapa: no se puede dar información.",
    de: "Im Deckel liegt kein blauer Chip mehr: Es kann kein Hinweis gegeben werden.",
  },
  {
    code: "CLUE_TOKENS_FULL",
    fr: "Les 8 jetons bleus sont dans le couvercle : vous ne pouvez pas défausser de carte.",
    en: "The 8 blue tokens are in the lid: you cannot discard a card.",
    es: "Las 8 fichas azules están en la tapa: no se puede descartar ninguna carta.",
    de: "Alle 8 blauen Chips liegen im Deckel: Es kann keine Karte abgeworfen werden.",
  },
]

/**
 * The words of the board: the fields of the "Board" tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list and to the Studio). The `{placeholders}` are filled in by the board: `{player}` and `{target}`
 * are the names of players, `{told}` a colour's name or a value, `{card}` a card (its colour's name and its value), `{color}` a colour's name, `{count}` a number of cards or of turns, `{number}` a place in the viewer's hand, `{score}` the points of the
 * table, `{rating}` the name of its rating and `{tile}` the name of a bonus tile of 5 Flamboyants. The board speaks to a player as "tu", like the prompts of the other games. PBGO's own words, in the four languages, for the owner to read.
 */
export const BOARD_WORDS: (Localized & { key: string })[] = [
  { key: "yourMove", fr: "Donne une information, ou choisis une carte de ta main", en: "Give information, or pick a card of your hand", es: "Da una información o elige una carta de tu mano", de: "Gib einen Hinweis oder wähle eine Karte deiner Hand" },
  { key: "noClueToken", fr: "Plus de jeton bleu : choisis une carte à jouer ou défausser", en: "No blue token left: pick a card to play or discard", es: "Sin fichas azules: elige una carta para jugar o descartar", de: "Kein blauer Chip mehr: Spiele oder wirf eine Karte ab" },
  { key: "playOrDiscard", fr: "Joue-la sur les feux d’artifice, ou défausse-la", en: "Play it on the fireworks, or discard it", es: "Juégala en los fuegos artificiales o descártala", de: "Spiele sie ins Feuerwerk oder wirf sie ab" },
  { key: "playOnly", fr: "Les 8 jetons bleus sont dans le couvercle : joue-la", en: "The 8 blue tokens are in the lid: play it", es: "Las 8 fichas azules están en la tapa: juégala", de: "Alle 8 blauen Chips liegen im Deckel: Spiele sie aus" },
  { key: "tellTeammate", fr: "Indique à {player} une couleur ou une valeur", en: "Tell {player} a color or a value", es: "Indica a {player} un color o un valor", de: "Nenne {player} eine Farbe oder einen Wert" },
  { key: "moveOwnCard", fr: "Déplace cette carte dans ta main, ou décale-la", en: "Move this card in your hand, or shift it", es: "Mueve esta carta en tu mano o desplázala", de: "Verschiebe diese Karte oder rücke sie heraus" },
  { key: "lastRoundStatus", fr: "Dernier tour · tours restants : {count}", en: "Last round · turns left: {count}", es: "Última ronda · turnos restantes: {count}", de: "Letzte Runde · verbleibende Züge: {count}" },
  { key: "play", fr: "Jouer", en: "Play", es: "Jugar", de: "Ausspielen" },
  { key: "discard", fr: "Défausser", en: "Discard", es: "Descartar", de: "Abwerfen" },
  { key: "give", fr: "Donner l’information", en: "Give the information", es: "Dar la información", de: "Hinweis geben" },
  { key: "moveLeft", fr: "Vers la gauche", en: "Move left", es: "A la izquierda", de: "Nach links" },
  { key: "moveRight", fr: "Vers la droite", en: "Move right", es: "A la derecha", de: "Nach rechts" },
  { key: "shift", fr: "Décaler", en: "Shift out of line", es: "Desplazar", de: "Herausrücken" },
  { key: "unshift", fr: "Remettre en ligne", en: "Back in line", es: "Volver a la fila", de: "Zurück in die Reihe" },
  { key: "teammate", fr: "Informer {player}", en: "Tell {player}", es: "Informar a {player}", de: "{player} einen Hinweis geben" },
  { key: "yourCard", fr: "Ta carte {number}", en: "Your card {number}", es: "Tu carta {number}", de: "Deine Karte {number}" },
  { key: "start", fr: "Que le spectacle commence !", en: "Light up the sky!", es: "¡Que empiece el espectáculo!", de: "Lasst den Himmel leuchten!" },
  { key: "lastRound", fr: "Dernier tour", en: "Last round", es: "Última ronda", de: "Letzte Runde" },
  { key: "lastRoundDetail", fr: "Chacun joue une dernière fois", en: "Everyone plays once more", es: "Cada uno juega una última vez", de: "Jeder ist noch einmal dran" },
  { key: "eventStart", fr: "Joue en premier", en: "Plays first", es: "Juega primero", de: "Beginnt" },
  { key: "eventClue", fr: "Dit à {target} : {told} ({count})", en: "Tells {target}: {told} ({count})", es: "Dice a {target}: {told} ({count})", de: "Sagt {target}: {told} ({count})" },
  { key: "eventClueNone", fr: "Dit à {target} : {told}, aucune", en: "Tells {target}: {told}, none", es: "Dice a {target}: {told}, ninguna", de: "Sagt {target}: {told}, keine" },
  { key: "eventDiscard", fr: "Défausse {card}", en: "Discards {card}", es: "Descarta {card}", de: "Wirft {card} ab" },
  { key: "eventPlay", fr: "Joue {card}", en: "Plays {card}", es: "Juega {card}", de: "Spielt {card} aus" },
  { key: "eventMistake", fr: "Joue {card} : elle ne va sur aucun feu", en: "Plays {card}: it fits no firework", es: "Juega {card}: no encaja en ningún fuego", de: "Spielt {card} aus: Sie passt zu keinem Feuerwerk" },
  { key: "eventComplete", fr: "Le feu d’artifice {color} est complet", en: "The {color} firework is complete", es: "El fuego artificial {color} está completo", de: "Das Feuerwerk {color} ist vollständig" },
  { key: "eventBonus", fr: "Un jeton bleu revient dans le couvercle", en: "A blue token comes back to the lid", es: "Una ficha azul vuelve a la tapa", de: "Ein blauer Chip kommt in den Deckel zurück" },
  { key: "eventDraw", fr: "Pioche une carte", en: "Draws a card", es: "Roba una carta", de: "Zieht eine Karte" },
  { key: "eventLastRound", fr: "Pioche la dernière carte : dernier tour", en: "Draws the last card: last round", es: "Roba la última carta: última ronda", de: "Zieht die letzte Karte: letzte Runde" },
  { key: "endMistakes", fr: "La troisième erreur arrête le spectacle", en: "The third mistake ends the show", es: "El tercer error acaba con el espectáculo", de: "Der dritte Fehler beendet die Show" },
  { key: "endFireworks", fr: "Les cinq feux d’artifice sont complets", en: "The five fireworks are complete", es: "Los cinco fuegos artificiales están completos", de: "Alle fünf Feuerwerke sind vollständig" },
  { key: "endLastRound", fr: "Le dernier tour est joué", en: "The last round is played", es: "Se ha jugado la última ronda", de: "Die letzte Runde ist gespielt" },
  { key: "eventScore", fr: "{score} points : {rating}", en: "{score} points: {rating}", es: "{score} puntos: {rating}", de: "{score} Punkte: {rating}" },
  { key: "bonusTile", fr: "Tuile bonus : {tile}", en: "Bonus tile: {tile}", es: "Loseta de bonificación: {tile}", de: "Bonusplättchen: {tile}" },
  { key: "eventTile", fr: "Retourne la tuile {tile}", en: "Turns the {tile} tile", es: "Da la vuelta a la loseta {tile}", de: "Deckt das Plättchen {tile} auf" },
  { key: "eventTileLost", fr: "Retourne la tuile {tile} : sans effet", en: "Turns the {tile} tile: no effect", es: "Da la vuelta a la loseta {tile}: sin efecto", de: "Deckt das Plättchen {tile} auf: ohne Wirkung" },
  { key: "eventRecycle", fr: "Remet {card} dans la pioche", en: "Shuffles {card} back into the draw pile", es: "Devuelve {card} al mazo", de: "Mischt {card} zurück in den Nachziehstapel" },
  { key: "eventReplay", fr: "Rejoue {card} depuis la défausse", en: "Plays {card} from the discard pile", es: "Juega {card} desde el descarte", de: "Spielt {card} aus dem Ablagestapel" },
  { key: "momentClue", fr: "{player} t’a indiqué", en: "{player} told you", es: "{player} te indicó", de: "{player} hat dir gezeigt" },
]

/** A `localeString` of the four languages from one of the lists above (the key, or the code, left out) */
const words = ({ fr, en, es, de }: Localized): Localized => ({ fr, en, es, de })

/**
 * The part of the shared `texts` document that the seed fills: the words of the seven ratings (one field each, `ratingRisible`…), the engine's words, the messages of the game's own error codes (one keyed item each, the `_key` the Copy page writes) and
 * the words of the board (one `localeString` each, under the name of its field), so that the seed adds the ones Sanity lacks and keeps the ones edited in the Studio. Everything else of Copy (the interface labels, the messages of the shared codes,
 * which the platform words) is set in the Studio and left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    ...Object.fromEntries(RATING_KEYS.map((key) => [ratingField(key), { label: localeString(RATING_WORDS[key].label), line: localeString(RATING_WORDS[key].line) }])),
    engineTexts: ENGINE_TEXTS.map(({ key, ...text }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: localeText(words(text)) })),
    errorMessages: ERROR_MESSAGES.map(({ code, ...message }) => ({ _key: code, _type: "errorMessage", code, message: localeString(words(message)) })),
    ...Object.fromEntries(BOARD_WORDS.map(({ key, ...word }) => [key, localeString(words(word))])),
  }
}
