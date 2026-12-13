import type { SeedDoc } from "@pbgo/content-kit"
import type { Word } from "./colors.ts"

export const TEXTS_ID = "texts"

/**
 * The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (`core/server/settings.ts`: every character outside letters, digits, `_` and `-` becomes `_`). A seed that wrote another
 * one would add each text a second time to a list the Copy page had already saved, since the merge pairs the items by `_key`.
 */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/**
 * The words the engine names by key instead of carrying them (docs/engine/01-the-game/07-parameters.md, "The words of options and scores"): the one option of a table, the mission it plays (one game is one
 * mission, the spec's open point "What a game is on the platform"), and the two lines of the crew's score on the end screen, the attempts and the distress signal (pp. 10, 13). `parity/engine.test.ts` keeps
 * this list equal to what `engineTextKeys` asks of the engine, in its order: the words a table reads first (the option's label, the score lines), then the help. English is the base, in the booklet's words (mission, attempt, distress signal); French is a DRAFT for the owner to read (the owner's material
 * has no French rulebook); Spanish and German have no source and stay empty, as for the names of the colors.
 */
export const ENGINE_TEXTS: (Word & { key: string })[] = [
  { key: "option.mission.label", en: "Mission", fr: "Mission" },
  { key: "score.attempts", en: "Attempts", fr: "Tentatives" },
  { key: "score.distress", en: "Distress signal", fr: "Signal de détresse" },
  {
    key: "option.mission.help",
    en: "The mission of the logbook the crew plays, 1 to 50. The game ends when the crew completes it.",
    fr: "La mission du journal de bord que joue l’équipage, de 1 à 50. La partie se termine quand l’équipage l’accomplit.",
  },
]

/**
 * The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the refusals only The Crew can explain, the others being worded by the platform. `parity/engine.test.ts` keeps this list
 * equal to `ERROR_CODES` and to the engine's own codes. Each says the rule of the booklet that was broken (following suit, pp. 3–4; the radio communication, pp. 5–7; the disruption, p. 17; the commander's
 * distribution, p. 18; the distress signal, p. 13; mission 11's member with no radio). English is the base, French a DRAFT with the platform's "vous", for the owner to read; Spanish and German stay empty.
 * A player only meets one through a screen that is out of date, since the board offers only what the view allows.
 */
export const ERROR_MESSAGES: (Word & { code: string })[] = [
  {
    code: "MUST_FOLLOW_SUIT",
    en: "You hold a card of the suit that was led: you must play one.",
    fr: "Vous avez une carte de la couleur demandée : vous devez en jouer une.",
  },
  {
    code: "CANNOT_COMMUNICATE",
    en: "Communicate a color card that is the highest, the only or the lowest of its color in your hand, never a rocket.",
    fr: "Communiquez une carte de couleur qui est la plus haute, la seule ou la plus basse de sa couleur dans votre main, jamais une fusée.",
  },
  {
    code: "RADIO_USED",
    en: "You have already communicated in this attempt.",
    fr: "Vous avez déjà communiqué pendant cette tentative.",
  },
  {
    code: "RADIO_DISRUPTED",
    en: "The radio is disrupted: nobody may communicate before the trick the mission names.",
    fr: "La radio est perturbée : personne ne peut communiquer avant le pli que la mission indique.",
  },
  {
    code: "RADIO_SILENCED",
    en: "The commander named you: you may not communicate in this attempt.",
    fr: "Le commandant vous a désigné : vous ne pouvez pas communiquer pendant cette tentative.",
  },
  {
    code: "UNEVEN_DISTRIBUTION",
    en: "Nobody may end up with two tasks more than another crew member: give this task to someone else.",
    fr: "Personne ne doit finir avec deux tâches de plus qu’un autre membre de l’équipage : donnez cette tâche à quelqu’un d’autre.",
  },
  {
    code: "ROCKET_NOT_PASSED",
    en: "A rocket card is never passed: give another card.",
    fr: "Une carte fusée ne se passe jamais : donnez une autre carte.",
  },
]

/**
 * The words of the board, the fields of the Board tabs of `texts` (`WORD_FIELDS` of `src/lib/words.ts`, in the same order, which `board-words.test.ts` holds): English in the booklet's words (mission, attempt, commander, task, communicate, distress signal),
 * French a DRAFT for the owner to read, in the "vous" of the game's other French texts; Spanish and German have no source and stay empty. A `{placeholder}` is what the board fills in.
 */
export const BOARD_WORDS: (Word & { key: string })[] = [
  { key: "missionStatus", en: "Mission {number} · attempt {count}", fr: "Mission {number} · tentative {count}" },
  { key: "jarvis", en: "JARVIS", fr: "JARVIS" },
  { key: "commander", en: "Commander", fr: "Commandant" },
  { key: "cardName", en: "{color} {number}", fr: "{number} {color}" },
  { key: "rocketName", en: "Rocket {number}", fr: "Fusée {number}" },
  { key: "taskName", en: "Task {card}", fr: "Tâche {card}" },
  { key: "promptSeat", en: "Seat JARVIS after you, or after {player}", fr: "Placez JARVIS après vous, ou après {player}" },
  { key: "promptTokensSwap", en: "Swap two task tokens, or keep them as they lie", fr: "Échangez deux jetons de tâche, ou laissez-les" },
  { key: "promptTokensShift", en: "Move a token onto a task that has none, or keep them", fr: "Déplacez un jeton sur une tâche sans jeton, ou gardez-les" },
  { key: "promptTokenTarget", en: "Choose the task the token goes to", fr: "Choisissez la tâche où va le jeton" },
  { key: "promptTake", en: "Take a task", fr: "Prenez une tâche" },
  { key: "promptTakeJarvis", en: "Take a task for JARVIS", fr: "Prenez une tâche pour JARVIS" },
  { key: "promptAnswer", en: "Answer the commander", fr: "Répondez au commandant" },
  { key: "promptAnswerJarvis", en: "Answer for JARVIS", fr: "Répondez pour JARVIS" },
  { key: "promptPickDecision", en: "Choose who takes every task", fr: "Choisissez qui prend toutes les tâches" },
  { key: "promptPickDistribution", en: "Choose who takes this task", fr: "Choisissez qui prend cette tâche" },
  { key: "promptPickQuestion", en: "Choose the crew member the mission names", fr: "Choisissez le membre que la mission désigne" },
  { key: "promptPickSilence", en: "Choose who may not communicate", fr: "Choisissez qui ne pourra pas communiquer" },
  { key: "promptDistress", en: "Send the distress signal?", fr: "Envoyer le signal de détresse ?" },
  { key: "promptHandover", en: "Hand a task over? Choose it, or pass", fr: "Transmettre une tâche ? Choisissez-la, ou passez" },
  { key: "promptHandoverTo", en: "Choose who the task goes to", fr: "Choisissez à qui va la tâche" },
  { key: "promptRolesFirst", en: "Choose who wins the first four tricks", fr: "Choisissez qui remporte les quatre premiers plis" },
  { key: "promptRolesLast", en: "Choose who wins the last trick", fr: "Choisissez qui remporte le dernier pli" },
  { key: "considerDistress", en: "{player} proposes the distress signal", fr: "{player} propose le signal de détresse" },
  { key: "considerDistressLeft", en: "{player} proposes the distress signal, to the left", fr: "{player} propose le signal de détresse, vers la gauche" },
  { key: "considerDistressRight", en: "{player} proposes the distress signal, to the right", fr: "{player} propose le signal de détresse, vers la droite" },
  { key: "considerHandover", en: "{player} proposes to hand {task} to {member}", fr: "{player} propose de donner {task} à {member}" },
  { key: "considerRoles", en: "{player} proposes {first} first, {last} last", fr: "{player} propose {first} en premier, {last} en dernier" },
  { key: "promptGive", en: "Give {player} a card that is not a rocket", fr: "Donnez à {player} une carte qui n’est pas une fusée" },
  { key: "promptWindow", en: "Communicate a card, or pass", fr: "Communiquez une carte, ou passez" },
  { key: "promptLead", en: "Lead the trick with any card", fr: "Entamez le pli avec la carte de votre choix" },
  { key: "promptLeadOrCommunicate", en: "Lead the trick, or communicate first", fr: "Entamez le pli, ou communiquez d’abord" },
  { key: "promptFollow", en: "Play a card: follow {color} if you can", fr: "Jouez une carte : suivez en {color} si vous pouvez" },
  { key: "promptFollowRocket", en: "Play a card: follow the rockets if you can", fr: "Jouez une carte : suivez en fusée si vous pouvez" },
  { key: "promptJarvis", en: "Play a face-up card for JARVIS", fr: "Jouez une carte visible pour JARVIS" },
  { key: "promptCommunicate", en: "Choose the card to communicate", fr: "Choisissez la carte à communiquer" },
  { key: "seatAfterMe", en: "After me", fr: "Après moi" },
  { key: "seatAfterPlayer", en: "After {player}", fr: "Après {player}" },
  { key: "answerYes", en: "Yes", fr: "Oui" },
  { key: "answerNo", en: "No", fr: "Non" },
  { key: "answerWell", en: "Well", fr: "Bien" },
  { key: "answerIll", en: "Unwell", fr: "Pas bien" },
  { key: "distressSend", en: "Send the signal", fr: "Envoyer le signal" },
  { key: "distressLeft", en: "To the left", fr: "Vers la gauche" },
  { key: "distressRight", en: "To the right", fr: "Vers la droite" },
  { key: "accept", en: "Accept", fr: "Accepter" },
  { key: "refuse", en: "Refuse", fr: "Refuser" },
  { key: "communicate", en: "Communicate", fr: "Communiquer" },
  { key: "playInstead", en: "Play instead", fr: "Jouer plutôt" },
  { key: "keepTokens", en: "Keep the tokens as they lie", fr: "Laisser les jetons en place" },
  { key: "noDistress", en: "No distress signal", fr: "Pas de signal de détresse" },
  { key: "noHandover", en: "No task handed over", fr: "Aucune tâche transmise" },
  { key: "nothingMore", en: "Nothing to communicate", fr: "Rien à communiquer" },
  { key: "playNamed", en: "Play {card}", fr: "Jouer {card}" },
  { key: "giveNamed", en: "Give {card}", fr: "Donner {card}" },
  { key: "communicateNamed", en: "Communicate {card}", fr: "Communiquer {card}" },
  { key: "takeNamed", en: "Take {task}", fr: "Prendre {task}" },
  { key: "tokenNamed", en: "Move the token of {task}", fr: "Déplacer le jeton de {task}" },
  { key: "tokenOntoNamed", en: "Move the token onto {task}", fr: "Déplacer le jeton sur {task}" },
  { key: "handoverNamed", en: "Hand over {task}", fr: "Transmettre {task}" },
  { key: "pickNamed", en: "Choose {player}", fr: "Choisir {player}" },
  { key: "announceMission", en: "Mission {number}", fr: "Mission {number}" },
  { key: "announceAttempt", en: "Attempt {number}", fr: "Tentative {number}" },
  { key: "announceLost", en: "Attempt lost", fr: "Tentative perdue" },
  { key: "announceScore", en: "Score: {count}", fr: "Score : {count}" },
  { key: "taskHidden", en: "a face-down task", fr: "une tâche face cachée" },
  { key: "eventAttempt", en: "Commands attempt {number}", fr: "Commande la tentative {number}" },
  { key: "eventAttemptExtra", en: "Commands attempt {number}; {member} gets the 40th card", fr: "Commande la tentative {number} ; {member} a la 40e carte" },
  { key: "eventSeatCommander", en: "Seats {member} after the commander", fr: "Place {member} après le commandant" },
  { key: "eventSeatPlayer", en: "Seats {member} after {player}", fr: "Place {member} après {player}" },
  { key: "eventTokensSwap", en: "Swaps the tokens of two tasks", fr: "Échange les jetons de deux tâches" },
  { key: "eventTokensShift", en: "Moves a token onto {task}", fr: "Déplace un jeton sur {task}" },
  { key: "eventTokensKeep", en: "Leaves the tokens as they lie", fr: "Laisse les jetons en place" },
  { key: "eventTake", en: "Takes {task}", fr: "Prend {task}" },
  { key: "eventTakeFor", en: "Takes {task} for {member}", fr: "Prend {task} pour {member}" },
  { key: "eventAnswer", en: "Answers: {answer}", fr: "Répond : {answer}" },
  { key: "eventAnswerFor", en: "Answers for {member}: {answer}", fr: "Répond pour {member} : {answer}" },
  { key: "eventTurnUp", en: "Turns up {task}", fr: "Retourne {task}" },
  { key: "eventAssign", en: "Gives {task} to {member}", fr: "Donne {task} à {member}" },
  { key: "eventNamedNoTrick", en: "Names {member}: no trick to win", fr: "Désigne {member} : aucun pli à remporter" },
  { key: "eventNamedOneTrick", en: "Names {member}: one trick, not with a rocket", fr: "Désigne {member} : un pli, pas avec une fusée" },
  { key: "eventNamedFirstLast", en: "Names {member}: the first and last tricks only", fr: "Désigne {member} : seulement le premier et le dernier pli" },
  { key: "eventNamedSilence", en: "Names {member}, who may not communicate", fr: "Désigne {member}, qui ne communique pas" },
  { key: "eventProposeDistress", en: "Proposes the distress signal", fr: "Propose le signal de détresse" },
  { key: "eventProposeDistressLeft", en: "Proposes the distress signal, to the left", fr: "Propose le signal de détresse, vers la gauche" },
  { key: "eventProposeDistressRight", en: "Proposes the distress signal, to the right", fr: "Propose le signal de détresse, vers la droite" },
  { key: "eventProposeHandover", en: "Proposes to hand {task} to {member}", fr: "Propose de transmettre {task} à {member}" },
  { key: "eventProposeRoles", en: "Proposes {first} first, {last} last", fr: "Propose {first} en premier, {last} en dernier" },
  { key: "eventAccept", en: "Accepts", fr: "Accepte" },
  { key: "eventRefuse", en: "Refuses", fr: "Refuse" },
  { key: "eventDistress", en: "Distress signal sent", fr: "Signal de détresse envoyé" },
  { key: "eventDistressLeft", en: "Distress signal: a card to the left", fr: "Signal de détresse : une carte vers la gauche" },
  { key: "eventDistressRight", en: "Distress signal: a card to the right", fr: "Signal de détresse : une carte vers la droite" },
  { key: "eventHandover", en: "{task} goes to {member}", fr: "{task} passe à {member}" },
  { key: "eventRoles", en: "Roles: {first} first, {last} last", fr: "Rôles : {first} en premier, {last} en dernier" },
  { key: "eventGive", en: "Gives {card} to {member}", fr: "Donne {card} à {member}" },
  { key: "eventGiveHidden", en: "Gives a card to {member}", fr: "Donne une carte à {member}" },
  { key: "eventPinkNine", en: "{player} holds {card}: the {color} tricks go to {member}", fr: "{player} a {card} : les plis {color} vont à {member}" },
  { key: "eventCommunicateTop", en: "Communicates {card}, their highest", fr: "Communique {card}, sa plus forte" },
  { key: "eventCommunicateMiddle", en: "Communicates {card}, their only one", fr: "Communique {card}, sa seule" },
  { key: "eventCommunicateBottom", en: "Communicates {card}, their lowest", fr: "Communique {card}, sa plus faible" },
  { key: "eventCommunicateDead", en: "Communicates {card} in the dead zone", fr: "Communique {card} en zone morte" },
  { key: "eventPlay", en: "Plays {card}", fr: "Joue {card}" },
  { key: "eventPlayFor", en: "Plays {card} for {member}", fr: "Joue {card} pour {member}" },
  { key: "eventTrick", en: "Wins trick {number} with {card}", fr: "Remporte le pli {number} avec {card}" },
  { key: "eventTrickFor", en: "{member} wins trick {number} with {card}", fr: "{member} remporte le pli {number} avec {card}" },
  { key: "eventTurned", en: "{member} turns up {card}", fr: "{member} retourne {card}" },
  { key: "eventFulfilled", en: "Fulfils {task}", fr: "Accomplit {task}" },
  { key: "eventFulfilledFor", en: "{member} fulfils {task}", fr: "{member} accomplit {task}" },
  { key: "eventDraw", en: "Draws {card} from {member}", fr: "Pioche {card} chez {member}" },
  { key: "eventDrawHidden", en: "Draws a card from {member}", fr: "Pioche une carte chez {member}" },
  { key: "eventLost", en: "Attempt lost at trick {number} · {reason}", fr: "Tentative perdue au pli {number} · {reason}" },
  { key: "eventWon", en: "Mission completed at attempt {number}", fr: "Mission accomplie à la tentative {number}" },
  { key: "eventWonDistress", en: "Completed at attempt {number}, with the distress signal", fr: "Réussie à la tentative {number}, signal de détresse envoyé" },
  { key: "lostTask", en: "A task was won by another member", fr: "Une tâche a été remportée par un autre membre" },
  { key: "lostOrder", en: "A task was fulfilled out of its order", fr: "Une tâche a été accomplie hors de son ordre" },
  { key: "lostOmega", en: "The Ω task was fulfilled before the last trick", fr: "La tâche Ω a été accomplie avant le dernier pli" },
  { key: "lostNine", en: "A trick was won with a 9", fr: "Un pli a été remporté par un 9" },
  { key: "lostRockets", en: "A rocket won out of the order 1 to 4", fr: "Une fusée a gagné hors de l’ordre 1 à 4" },
  { key: "lostBalance", en: "A member is two tricks ahead of another", fr: "Un membre a deux plis d’avance sur un autre" },
  { key: "lostCommander", en: "The commander lost the first or the last trick", fr: "Le commandant a perdu le premier ou le dernier pli" },
  { key: "lostNamed", en: "The named member broke their rule", fr: "Le membre désigné n’a pas tenu sa règle" },
  { key: "lostPink", en: "A trick with a pink card went to another member", fr: "Un pli avec une carte rose est allé à un autre membre" },
  { key: "lostRoles", en: "A member broke their role", fr: "Un membre n’a pas tenu son rôle" },
  { key: "lostOpen", en: "The last trick was played with a task still open", fr: "Le dernier pli est joué et une tâche reste ouverte" },
]

/**
 * The part of the shared `texts` document that the seed fills: the messages of the game's own error codes and the engine's words, one keyed item each (the `_key` the Copy page writes), so that the seed adds
 * the ones Sanity lacks and keeps the ones edited in the Studio, and the words of the board (`BOARD_WORDS`), one localeString each under the name of its field. Everything else of Copy (the interface labels, the
 * victory phrases, the messages of the shared codes, which the platform words) is set in the Studio or comes with go-live. The content kit's builders refuse an empty language, so a text is written by hand, without its Spanish and German.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    errorMessages: ERROR_MESSAGES.map(({ code, en, fr }) => ({ _key: code, _type: "errorMessage", code, message: { _type: "localeString", en, fr } })),
    engineTexts: ENGINE_TEXTS.map(({ key, en, fr }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: { _type: "localeText", en, fr } })),
    ...Object.fromEntries(BOARD_WORDS.map(({ key, en, fr }) => [key, { _type: "localeString", en, fr }])),
  }
}
