import { type Choice, type CrewEvent, type Decision, type LossReason, missionOf, type TaskKey } from "@the-crew-the-quest-for-planet-nine/engine"
import type { Names } from "../components/board/turn"
import { fill, type Vocabulary } from "./words"

/**
 * What the history needs of the table: the words of the board, the names of the members, the cards, the task cards and the colors (`namesOf`), the mission (its answers are words of its own), how many players sit at the table (at two the distress signal has no
 * side to tell) and the player of each member, `null` for JARVIS, whose moves are the commander's.
 */
export type HistoryContext = { words: Vocabulary; names: Names; mission: number; players: number; playerOf: (member: number) => string | null }

/** One line of the history: who it is the doing of (a player id, for `groupTurns` of core) and what it says, `null` for an event another line already says */
export type HistoryEntry = { actor: string | null; text: string | null }

/** Why an attempt was lost, in the game's words: the line of the history and the subtitle of the announcement */
export function reasonOf(reason: LossReason, words: Vocabulary): string {
  switch (reason) {
    case "task":
      return words.lostTask
    case "order":
      return words.lostOrder
    case "omega":
      return words.lostOmega
    case "nine":
      return words.lostNine
    case "rockets":
      return words.lostRockets
    case "balance":
      return words.lostBalance
    case "commander":
      return words.lostCommander
    case "named":
      return words.lostNamed
    case "pink":
      return words.lostPink
    case "roles":
      return words.lostRoles
    case "open":
      return words.lostOpen
  }
}

/** What the history knows of the attempt an event belongs to, from the events before it: the task cards as they were laid or turned up (`null` while face down), and the commander */
type Attempt = { tasks: (TaskKey | null)[]; commander: number }

/**
 * The history of the ticker: a line for each event of the log, in the order they happened. A sentence says what happened without who did it: the ticker heads each turn with the player's name, so it reads after it ("Plays Pink 7"). JARVIS is no player of
 * the HUD: what it does is said with its name, in the turn of the commander who plays it ("Plays Pink 7 for JARVIS"), and what the table does by itself (a decision taken, the pink nine announced, an attempt lost or the mission completed) goes to the one
 * whose move set it off, the author of the line before it. A task card is named by the card it asks for in the attempt it belongs to, from the cards the deal laid face up and those turned up since (`attempt`, `turnUp`, `assign`).
 */
export function historyOf(events: readonly CrewEvent[], context: HistoryContext): HistoryEntry[] {
  const attempt: Attempt = { tasks: [], commander: 0 }
  let previous: string | null = null
  return events.map((event) => {
    if (event.kind === "attempt") {
      attempt.tasks = [...event.tasks]
      attempt.commander = event.commander
    } else if (event.kind === "turnUp") attempt.tasks[event.task] = event.card
    else if (event.kind === "assign") event.tasks.forEach((at, i) => (attempt.tasks[at] = event.cards[i] ?? attempt.tasks[at] ?? null))
    const text = sentenceOf(event, attempt, context)
    previous = actorOf(event, attempt, context.playerOf) ?? previous
    return { actor: previous, text }
  })
}

/**
 * Who an event is the doing of: the commander deals, seats JARVIS, moves a token, turns a task up, gives tasks and names a member; a member takes, answers, communicates and plays (JARVIS by the hand of the commander); a proposal, a yes and a no are their
 * player's, a card given its giver's and a card drawn its drawer's, a trick its winner's. `null` for what the table does by itself, and for JARVIS winning a trick or fulfilling a task: it goes to the author of the line before
 */
function actorOf(event: CrewEvent, attempt: Attempt, playerOf: (member: number) => string | null): string | null {
  const commander = playerOf(attempt.commander)
  switch (event.kind) {
    case "attempt":
    case "seat":
    case "tokens":
    case "turnUp":
    case "assign":
    case "named":
      return commander
    case "take":
    case "answer":
    case "communicate":
    case "play":
      return playerOf(event.member) ?? commander
    case "proposal":
    case "accepted":
    case "refused":
      return playerOf(event.by)
    case "give":
      return playerOf(event.from)
    case "draw":
      return playerOf(event.to)
    case "trick":
      return playerOf(event.winner)
    case "fulfilled":
      return playerOf(event.member)
    case "decided":
    case "passed":
    case "handover":
    case "distress":
    case "pinkNine":
    case "turned":
    case "lost":
    case "won":
      return null
  }
}

/**
 * What an event says, in the words of the Board · history tab of `texts`, never the code's. A card given or drawn is a private line: the two players it concerns read the card, the others the line that says only that a card went (`eventGiveHidden`,
 * `eventDrawHidden`). The decision of the distress signal and of a handover says nothing of its own: the line after it, the signal or the task handed over, says it. Every kind of event is listed: the switch is exhaustive, so a new kind does not compile until
 * it has a sentence.
 */
function sentenceOf(event: CrewEvent, attempt: Attempt, context: HistoryContext): string | null {
  const { words, names, playerOf } = context
  const isJarvis = (member: number) => playerOf(member) === null
  const task = (at: number) => {
    const card = attempt.tasks[at]
    return card ? names.task(card) : words.taskHidden
  }
  switch (event.kind) {
    case "attempt":
      return event.extra === null ? fill(words.eventAttempt, { number: event.number }) : fill(words.eventAttemptExtra, { number: event.number, member: names.member(event.extra) })
    case "seat":
      // at two players, JARVIS after the commander, or after the other player
      return event.after === "commander" ? fill(words.eventSeatCommander, { member: words.jarvis }) : fill(words.eventSeatPlayer, { member: words.jarvis, player: names.member(1 - attempt.commander) })
    case "tokens":
      if (event.move === "swap") return words.eventTokensSwap
      return event.move === "shift" ? fill(words.eventTokensShift, { task: task(event.to ?? -1) }) : words.eventTokensKeep
    case "take":
      return isJarvis(event.member) ? fill(words.eventTakeFor, { task: task(event.task), member: names.member(event.member) }) : fill(words.eventTake, { task: task(event.task) })
    case "answer": {
      const answer = answerOf(event.yes, context)
      return isJarvis(event.member) ? fill(words.eventAnswerFor, { member: names.member(event.member), answer }) : fill(words.eventAnswer, { answer })
    }
    case "turnUp":
      return fill(words.eventTurnUp, { task: names.task(event.card) })
    case "assign":
      return fill(words.eventAssign, { task: event.tasks.map(task).join(", "), member: names.member(event.member) })
    case "named": {
      const member = names.member(event.member)
      switch (event.for) {
        case "no-trick":
          return fill(words.eventNamedNoTrick, { member })
        case "one-trick":
          return fill(words.eventNamedOneTrick, { member })
        case "first-and-last":
          return fill(words.eventNamedFirstLast, { member })
        case "silence":
          return fill(words.eventNamedSilence, { member })
      }
      break
    }
    case "proposal":
      return proposalOf(event.about, event.choice, attempt, context)
    case "accepted":
      return words.eventAccept
    case "refused":
      return words.eventRefuse
    case "decided":
      // the distress signal and the handover are said by the line that follows; mission 50's roles are said here
      return "first" in event.choice ? fill(words.eventRoles, { first: names.member(event.choice.first), last: names.member(event.choice.last) }) : null
    case "passed":
      // the crew passed: no signal, no task handed over (mission 50's roles cannot be passed)
      return event.about === "distress" ? words.noDistress : event.about === "handover" ? words.noHandover : null
    case "handover":
      return fill(words.eventHandover, { task: task(event.task), member: names.member(event.to) })
    case "distress":
      if (context.players === 2) return words.eventDistress
      return event.side === "left" ? words.eventDistressLeft : words.eventDistressRight
    case "give":
      return event.card ? fill(words.eventGive, { card: names.card(event.card), member: names.member(event.to) }) : fill(words.eventGiveHidden, { member: names.member(event.to) })
    case "pinkNine":
      return fill(words.eventPinkNine, { player: names.member(event.holder), card: names.card({ type: "pink-9" }), color: names.color("pink"), member: names.member(event.member) })
    case "communicate": {
      const card = names.card(event.card)
      switch (event.place) {
        case "top":
          return fill(words.eventCommunicateTop, { card })
        case "middle":
          return fill(words.eventCommunicateMiddle, { card })
        case "bottom":
          return fill(words.eventCommunicateBottom, { card })
        case null:
          return fill(words.eventCommunicateDead, { card })
      }
      break
    }
    case "play":
      return isJarvis(event.member) ? fill(words.eventPlayFor, { card: names.card(event.card), member: names.member(event.member) }) : fill(words.eventPlay, { card: names.card(event.card) })
    case "trick":
      return isJarvis(event.winner)
        ? fill(words.eventTrickFor, { member: names.member(event.winner), number: event.number, card: names.card(event.card) })
        : fill(words.eventTrick, { number: event.number, card: names.card(event.card) })
    case "turned":
      return fill(words.eventTurned, { member: words.jarvis, card: event.cards.map(names.card).join(", ") })
    case "fulfilled": {
      const tasks = event.tasks.map(task).join(", ")
      return isJarvis(event.member) ? fill(words.eventFulfilledFor, { member: names.member(event.member), task: tasks }) : fill(words.eventFulfilled, { task: tasks })
    }
    case "draw":
      return event.card ? fill(words.eventDraw, { card: names.card(event.card), member: names.member(event.from) }) : fill(words.eventDrawHidden, { member: names.member(event.from) })
    case "lost":
      return fill(words.eventLost, { number: event.trick, reason: reasonOf(event.reason, words) })
    case "won":
      return event.distress ? fill(words.eventWonDistress, { number: event.attempts }) : fill(words.eventWon, { number: event.attempts })
  }
  return null
}

/** An answer to the commander, as its button says it: yes or no, or well or unwell in the mission whose question is how a member feels (mission 5) */
function answerOf(yes: boolean, { words, mission }: Pick<HistoryContext, "words" | "mission">): string {
  if (missionOf(mission).named === "no-trick") return yes ? words.answerWell : words.answerIll
  return yes ? words.answerYes : words.answerNo
}

/** A proposal of a joint decision: the distress signal (its side, but at two players), a task to hand over and to whom, or mission 50's roles */
function proposalOf(about: Decision, choice: Choice, attempt: Attempt, { words, names, players }: HistoryContext): string {
  if ("side" in choice) {
    if (about !== "distress" || players === 2) return words.eventProposeDistress
    return choice.side === "left" ? words.eventProposeDistressLeft : words.eventProposeDistressRight
  }
  if ("task" in choice) {
    const card = attempt.tasks[choice.task]
    return fill(words.eventProposeHandover, { task: card ? names.task(card) : words.taskHidden, member: names.member(choice.to) })
  }
  return fill(words.eventProposeRoles, { first: names.member(choice.first), last: names.member(choice.last) })
}
