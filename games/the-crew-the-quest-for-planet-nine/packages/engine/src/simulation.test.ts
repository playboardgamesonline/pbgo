import { isDeepStrictEqual } from "node:util"
import { isEngineError } from "@pbgo/engine-kit"
import { type SimulatedMove, simulate } from "@pbgo/engine-kit/testing"
import { beforeAll, describe, expect, it, vi } from "vitest"
import { step } from "./actions"
import { autoPlayFor } from "./autoplay"
import type { CardKey, Token } from "./catalogue"
import { askerOf } from "./commander"
import { GAME } from "./game"
import { verdictOf } from "./judge"
import { heldBy } from "./machine"
import { MISSIONS } from "./missions"
import { results } from "./results"
import { bookletWinner, names, newState, problems, randomAction, seedOf, trickWonBy, viewOf } from "./test-utils"
import { type Action, CLIENT_ACTIONS, CREW_ERROR_CODES, type CrewEvent, type LossReason, type State } from "./types"

/**
 * Attempts played at random and checked after every move, as Flip 7's `simulation.test.ts` does.
 *
 * Every mission of the logbook is played at every table size, two to five players, for a few attempts, some players away a third of the time so that the plain moves of an absent player play in every
 * step; the missions random play completes are played to their end, and once more on the server's clock, so that the break after a lost attempt is played by the clock. After each accepted move this file
 * checks what must hold whatever the cards are (`problems` of `test-utils.ts`) and the move against the booklet written again here from the names of the faces and the numbers of the missions: the suit
 * followed, the winner of each trick, the card communicated and the place of its token, the pass and the draws, the deal of each attempt, the tasks taken in turn and given out evenly, and the verdict of
 * the attempt, judged trick by trick with the special rule of each mission and its score once completed.
 *
 * Junk actions follow on the states met on the way, the first time each situation of each mission comes up: actions no player would send, and the moves of every player with every card they hold, which
 * must be refused with a code of the game's list or else leave a sound state, never touching the state they are given.
 *
 * A failed check does not stop the pass: it is noted with a few examples, and the tests at the end report them all at once.
 */

// --- What the pass found wrong

const found = new Map<string, { count: number; examples: string[] }>()

function flag(name: string, detail: string): void {
  const bucket = found.get(name) ?? { count: 0, examples: [] }
  bucket.count++
  if (bucket.examples.length < 3) bucket.examples.push(detail)
  found.set(name, bucket)
}

/** What was found, as lines: the junk pass's, or every other check's. */
const report = (junk: boolean): string[] => [...found].filter(([name]) => name.startsWith("junk") === junk).map(([name, { count, examples }]) => `${name} ×${count}: ${examples.join(" | ")}`)

// --- The booklet, written again from the names of the faces and the numbers of the missions (pp. 3–4, 10, 14–18 and the spec's open points)

const suitOf = (face: CardKey): string => face.slice(0, face.indexOf("-"))
const valueOf = (face: CardKey): number => Number(face.slice(face.indexOf("-") + 1))
const isRocket = (face: CardKey): boolean => suitOf(face) === "rocket"
const missionOf = (s: State): number => Number(s.options.mission)

/** The missions with no task and no goal: completed by their last trick, with their rule kept. */
const LIMITS = [5, 16, 29, 33, 34, 41, 46, 50]
/** The missions of the dead zone (p. 17). */
const DEAD_ZONE = [6, 14, 21, 25, 29, 39]
/** The disruption: the first trick the crew may communicate before (p. 17). */
const RADIO_FROM: Record<number, number> = { 18: 2, 19: 3, 28: 3, 30: 2, 38: 3 }
/** The missions with a golden border and task cards: at five players the crew may hand a task over (pp. 18–19). */
const GOLD = [25, 27, 28, 30, 31, 32, 35, 36, 37, 38, 39, 40, 42, 43, 45, 47, 48, 49]

/** The member after `member` in the crew's order (on their left), and before them (on their right). */
const leftIn = (order: readonly number[], member: number): number => order[(order.indexOf(member) + 1) % order.length]!
const rightIn = (order: readonly number[], member: number): number => order[(order.indexOf(member) + order.length - 1) % order.length]!

/** Whether the task with token `a` has to be fulfilled before the task with token `b` (pp. 14–16): the numbers in their order and before every other task, every task before Ω, the arrows in their order. */
function precedes(a: Token | null, b: Token | null): boolean {
  if (a === b) return false
  if (b === "omega") return true
  if (a?.startsWith("number-")) return !b?.startsWith("number-") || Number(a.slice("number-".length)) < Number(b.slice("number-".length))
  return !!a?.startsWith("arrow-") && !!b?.startsWith("arrow-") && Number(a.slice("arrow-".length)) < Number(b.slice("arrow-".length))
}

/** How the booklet judges an attempt: lost at a trick, with every reason that trick gives, or won at a trick; `null` while it goes on. */
type Judgement = { kind: "won" | "lost"; trick: number; reasons: LossReason[] } | null

/**
 * The attempt judged as the booklet says, trick by trick: a task card won by another member than its owner (p. 10) or out of the order of the tokens (p. 14), and the special rule of the mission, lose it
 * at once; every task fulfilled with the goal reached wins it at once; the last trick settles the rest. Every reason a trick gives is listed: the engine names one of them.
 */
function bookletVerdict(s: State): Judgement {
  if (s.phase !== "tricks") return null
  const mission = missionOf(s)
  const last = s.seats.length <= 3 ? 13 : 40 / s.seats.length
  const counts = Array.from({ length: s.seats.length === 2 ? 3 : s.seats.length }, () => 0)
  const doneAt: (number | null)[] = s.tasks.map(() => null)
  const rockets: number[] = []
  const [named, other] = s.named
  let ones = 0
  for (let t = 1; t <= s.tricks.length; t++) {
    const plays = s.tricks[t - 1]!.map((play) => ({ member: play.member, face: names(s, [play.card])[0]! }))
    const faces = plays.map((play) => play.face)
    const { member: winner, face: winning } = bookletWinner(plays)
    const rocket = isRocket(winning)
    const reasons: LossReason[] = []
    s.tasks.forEach((task, at) => {
      if (!faces.includes(task.card)) return
      if (task.owner === winner) doneAt[at] = t
      else reasons.push("task")
    })
    s.tasks.forEach((task, at) => {
      if (doneAt[at] === t && s.tasks.some((first, k) => k !== at && doneAt[k] === null && precedes(first.token, task.token))) reasons.push("order")
    })
    if (mission === 48 && t < last && s.tasks.some((task) => task.token === "omega" && faces.includes(task.card))) reasons.push("omega")
    if ((mission === 16 || mission === 17) && !rocket && valueOf(winning) === 9) reasons.push("nine")
    if (mission === 44 && rocket && valueOf(winning) !== rockets.length + 1) reasons.push("rockets")
    if (mission === 34 && (t === 1 || t === last) && winner !== s.commander) reasons.push("commander")
    if (mission === 5 && winner === named) reasons.push("named")
    if (mission === 33 && winner === named && (rocket || counts[named]! > 0)) reasons.push("named")
    if (mission === 41 && (t === 1 || t === last ? winner !== named || rocket : winner === named)) reasons.push("named")
    if (mission === 46 && winner !== named && faces.some((face) => suitOf(face) === "pink")) reasons.push("pink")
    if (mission === 50 && (t <= 4 ? winner !== named : t === last ? winner !== other : winner === named || winner === other)) reasons.push("roles")
    if (reasons.length > 0) return { kind: "lost", trick: t, reasons }
    counts[winner] = counts[winner]! + 1
    if (rocket) rockets.push(valueOf(winning))
    else if (valueOf(winning) === 1) ones++
    if ((mission === 29 || mission === 34) && Math.max(...counts) - Math.min(...counts) >= 2) return { kind: "lost", trick: t, reasons: ["balance"] }
    const goal = mission === 9 ? ones >= 1 : mission === 26 ? ones >= 2 : mission === 13 || mission === 44 ? rockets.length === 4 : true
    if (!LIMITS.includes(mission) && doneAt.every((at) => at !== null) && goal) return { kind: "won", trick: t, reasons: [] }
    if (t === last) {
      if (mission === 33 && counts[named!] !== 1) return { kind: "lost", trick: t, reasons: ["named"] }
      return LIMITS.includes(mission) ? { kind: "won", trick: t, reasons: [] } : { kind: "lost", trick: t, reasons: ["open"] }
    }
  }
  return null
}

/** Whether the engine's verdict is the booklet's: the same end at the same trick, for one of the reasons the booklet gives. */
function sameVerdict(s: State): boolean {
  const verdict = verdictOf(s)
  const booklet = bookletVerdict(s)
  if (verdict === null || booklet === null) return verdict === booklet
  return verdict.kind === booklet.kind && verdict.trick === booklet.trick && (verdict.kind === "won" || booklet.reasons.includes(verdict.reason))
}

// --- One accepted move

type Move = SimulatedMove<State, Action, CrewEvent>

const tally = {
  moves: 0,
  junk: 0,
  random: 0,
  phases: new Set<string>(),
  kinds: new Set<string>(),
  actions: new Set<string>(),
  reasons: new Set<string>(),
  codes: new Set<string>(),
  completed: new Set<string>(),
}

/** The move against the booklet: what each of its events says happened. */
function checkEvent(move: Move, event: CrewEvent, ok: (name: string, condition: boolean, more?: () => string) => void): void {
  const { before, after } = move
  const mission = missionOf(after)
  const n = after.seats.length
  switch (event.kind) {
    case "attempt": {
      // the deal (pp. 8, 19–20): the hands, the 40th card at three players, JARVIS's rows, the commander, the task cards with the mission's tokens on the first ones
      const sizes = after.hands.map((hand) => hand.length)
      const dealt = n === 2 ? [13, 13] : sizes.map((_, seat) => (n === 3 ? (seat === event.extra ? 14 : 13) : 40 / n))
      ok("the hands are not dealt as the booklet says", isDeepStrictEqual(sizes, dealt) && (n === 3) === (event.extra !== null), () => sizes.join())
      ok("JARVIS's rows are not seven cards on seven", n !== 2 || [...after.jarvis!.up, ...after.jarvis!.down].every((card) => card !== null))
      ok("the commander does not hold the rocket 4", event.commander === after.commander && names(after, after.hands[after.commander]!).includes("rocket-4"))
      const m = MISSIONS[mission - 1]!
      ok("the tokens are not laid on the first task cards, in the mission's order", after.tasks.every((task, at) => task.token === (m.tokens[at] ?? null) && task.owner === null))
      ok("the radios are not green again, or the trick not empty", after.radio.every((radio) => radio === null) && after.tricks.length === 0 && after.trick.length === 0)
      ok("the attempt names a task card laid face down, or not one laid face up", isDeepStrictEqual(event.tasks, after.tasks.map((task) => (m.deal === "take" ? task.card : null))))
      break
    }
    case "assign":
      ok("an assignment names other cards than its tasks", isDeepStrictEqual(event.cards, event.tasks.map((task) => after.tasks[task]!.card)))
      break
    case "play": {
      // following suit (pp. 3–4): JARVIS with its face-up cards
      const jarvis = n === 2 && event.member === 2
      const held = names(before, jarvis ? before.jarvis!.up.filter((card): card is number => card !== null) : before.hands[event.member]!)
      const led = before.trick[0] ? suitOf(names(before, [before.trick[0].card])[0]!) : null
      ok("a card was played that the member did not hold", held.includes(event.card.type))
      ok("a card of another suit was played while the suit led was held", led === null || suitOf(event.card.type) === led || !held.some((face) => suitOf(face) === led))
      break
    }
    case "trick": {
      const plays = after.tricks[event.number - 1]!
      ok("the trick went to another member than the booklet's", trickWonBy(after, plays) === event.winner, () => `${event.winner} with ${event.card.type}`)
      break
    }
    case "fulfilled": {
      const keys = names(after, after.tricks.at(-1)!.map((play) => play.card))
      ok("a task was fulfilled by another member, or with no card of it in the trick", event.tasks.every((task) => after.tasks[task]!.owner === event.member && keys.includes(after.tasks[task]!.card)))
      break
    }
    case "communicate": {
      // pp. 5–7, 17: the highest, the only or the lowest card of its color, before a trick, once an attempt, never the member of mission 11
      const hand = names(before, before.hands[event.member]!)
      const face = event.card.type
      const same = hand.filter((card) => suitOf(card) === suitOf(face)).map(valueOf)
      const place = same.length === 1 ? "middle" : valueOf(face) === Math.max(...same) ? "top" : valueOf(face) === Math.min(...same) ? "bottom" : undefined
      ok("a rocket, or a card that is not the highest, the only nor the lowest of its color, was communicated", !isRocket(face) && hand.includes(face) && place !== undefined, () => `${face} in ${hand.join()}`)
      ok("the radio token is not where the booklet puts it", event.place === (DEAD_ZONE.includes(mission) ? null : place))
      ok("a communication during a trick, after the end, or before the disruption allows", before.trick.length === 0 && verdictOf(before) === null && before.tricks.length + 1 >= (RADIO_FROM[mission] ?? 1))
      ok("a player communicated twice in an attempt", before.radio[event.member] === null)
      ok("the member named in mission 11 communicated", mission !== 11 || before.named[0] !== event.member)
      break
    }
    case "give": {
      // the distress signal's pass (p. 13, open point "passing a card"): no rocket, to the neighbor on the side agreed, JARVIS apart
      const to = n === 2 ? 1 - event.from : before.side === "left" ? leftIn(after.order, event.from) : rightIn(after.order, event.from)
      ok("a card was passed to another player than the neighbor on the side agreed", event.to === to)
      if (event.card) {
        ok("a rocket was passed", !isRocket(event.card.type))
        ok("the card passed is not in the receiver's hand", after.hands[event.to]!.includes(event.card.id))
      }
      break
    }
    case "draw": {
      // mission 12 (open point "the random card", reading 5): right after the first trick, from the member on the right, never the card communicated
      ok("a draw outside mission 12's first trick", mission === 12 && after.tricks.length === 1)
      ok("a card was drawn from another member than the one on the right", event.from === (n === 2 ? 1 - event.to : rightIn(after.order, event.to)))
      if (event.card) {
        ok("the card communicated was drawn", before.radio[event.from]?.card !== event.card.id)
        ok("the card drawn is not in the hand of the member who drew it", after.hands[event.to]!.includes(event.card.id))
      }
      break
    }
    case "take": {
      // pp. 8–9: the commander first, then clockwise, one at a time
      const taken = before.tasks.filter((task) => task.owner !== null).length
      ok("a task was taken out of turn", event.member === before.order[(before.order.indexOf(before.commander) + taken) % before.order.length])
      break
    }
    case "answer": {
      // reading 3: one at a time, clockwise from the commander's left, the commander not asked
      const at = before.order.indexOf(before.commander)
      const asked = [...before.order.slice(at + 1), ...before.order.slice(0, at)]
      ok("a member answered out of turn", event.member === asked.find((member) => before.answers[member] === null))
      break
    }
    case "turnUp":
      ok("the distribution turned up another card than the next one laid", event.task === after.tasks.findIndex((task) => task.owner === null))
      break
    case "named":
      ok("the commander picked themselves in missions 5, 33 and 41", event.for === "silence" || event.member !== before.commander)
      break
    case "pinkNine":
      ok("the holder of the pink 9 does not hold it", names(after, heldBy(after, event.holder)).includes("pink-9"))
      ok("the member who wins the pink cards is not on the holder's left", event.member === leftIn(after.order, event.holder))
      break
    case "handover":
      ok("a task was handed over outside a gold mission at five players", n === 5 && GOLD.includes(mission) && before.tasks[event.task]!.owner === event.from && event.to !== event.from)
      break
    case "distress":
      ok("the distress signal is not what was decided", after.distress && after.side === event.side && event.sent === !before.distress)
      break
    case "tokens": {
      // missions 23 and 40: two tokens swapped, or one shifted onto a task card with none
      const tokens = (s: State) => s.tasks.map((task) => task.token)
      const expected = tokens(before)
      if (event.move !== "keep") [expected[event.from!], expected[event.to!]] = [expected[event.to!]!, expected[event.from!]!]
      ok("the tokens did not move as the commander said", (mission === 23 || mission === 40) && isDeepStrictEqual(tokens(after), expected))
      break
    }
    case "seat":
      ok("JARVIS was not seated where the commander said", n === 2 && isDeepStrictEqual(after.order, event.after === "commander" ? [after.commander, 2, 1 - after.commander] : [after.commander, 1 - after.commander, 2]))
      break
    case "lost":
      ok("the attempt was said lost against its verdict", verdictOf(after)?.kind === "lost" && verdictOf(after)!.trick === event.trick)
      break
    case "won":
      ok("the mission was said completed while it goes on", GAME.isOver(after) && event.attempts === after.attempt)
      break
    default:
      break
  }
}

/** One accepted move: the state holds together, the verdict is the booklet's, the steps of the opening went as the rules say, and each event is checked. */
function checkMove(move: Move): void {
  const { at, before, action, after, events } = move
  const ok = (name: string, condition: boolean, more?: () => string) => {
    if (!condition) flag(name, `${at} ${action === null ? "(played for)" : JSON.stringify(action)}${more ? ` — ${more()}` : ""}`)
  }
  tally.moves++
  if (action) tally.actions.add(action.type)
  tally.phases.add(after.phase)
  for (const event of events) tally.kinds.add(event.kind)
  for (const problem of problems(after)) flag(`state · ${problem}`, at)

  // the verdict, the score once the mission is completed
  ok("the verdict is not the booklet's", sameVerdict(after), () => `${JSON.stringify(verdictOf(after))} for ${JSON.stringify(bookletVerdict(after))}`)
  const verdict = verdictOf(after)
  if (verdict?.kind === "lost") tally.reasons.add(verdict.reason)
  if (GAME.isOver(after)) {
    const score = after.attempt + (after.distress ? 1 : 0)
    ok("the score is not the attempts and the distress signal", results(after)?.coop === "won" && results(after)!.players.every((player) => player.total === score && player.rank === 1))
  }

  // what never goes back: the distress signal, the attempt (one more with each deal), the options and the seats
  ok("the distress signal went back", !before.distress || after.distress)
  ok("the attempt changed with no deal", after.attempt === before.attempt + (events.some((event) => event.kind === "attempt") ? 1 : 0))
  ok("the options or the seats changed", isDeepStrictEqual(before.options, after.options) && isDeepStrictEqual(before.seats, after.seats))

  // who the game waits for: nobody once completed and during the break, the commander of an attempt lost with no clock, somebody while it goes on
  const waiting = GAME.waitingFor!(after)
  if (GAME.isOver(after)) ok("the game waits once the mission is completed", waiting.length === 0)
  else if (verdict?.kind === "lost") ok("a lost attempt waits for another than its commander, or for somebody during the break", isDeepStrictEqual(waiting, after.break ? [] : [after.seats[after.commander]]))
  else ok("the attempt waits for nobody", waiting.length > 0)

  // the tasks given out: the commander's decision to one other member (p. 17), the distribution even (p. 18)
  if (before.phase === "decision" && after.phase !== "decision") {
    const owners = new Set(after.tasks.map((task) => task.owner))
    ok("the decision did not give every task to one other member", owners.size === 1 && !owners.has(after.commander) && !owners.has(null))
  }
  if (before.phase === "distribution" && after.phase !== "distribution") {
    const counts = Array.from({ length: crewOf(after) }, (_, member) => after.tasks.filter((task) => task.owner === member).length)
    ok("the distribution did not end even", Math.max(...counts) - Math.min(...counts) <= 1, () => counts.join())
  }
  for (const event of events) checkEvent(move, event, ok)
}

/** How many members the crew has: the players, and JARVIS at two. */
const crewOf = (s: State): number => (s.seats.length === 2 ? 3 : s.seats.length)

// --- Junk

/**
 * What no player should get through: malformed actions, a stranger, the clock's action sent by a player, and the moves of every player with what they hold: a card of their hand played (every card of the
 * member who plays now, JARVIS's included), three communicated, one given and every rocket, a card of another hand, every member picked, the first and the last task taken, every answer and decision, the
 * tokens moved.
 */
function junkFor(s: State): unknown[] {
  const [who = s.seats[0]!] = GAME.waitingFor!(s)
  const actions: unknown[] = [
    null,
    7,
    "play",
    {},
    { type: "play" },
    { playerId: who },
    { type: "fly", playerId: who },
    { type: "toString", playerId: who },
    { type: "nextRound", playerId: who, at: 1 },
    { type: "nextRound", playerId: "system", at: 1 },
    { type: "play", playerId: "zed", card: 0 },
    { type: "play", playerId: who, card: "1" },
    { type: "play", playerId: who, card: 1.5 },
    { type: "play", playerId: who, card: 999 },
    { type: "communicate", playerId: who },
    { type: "give", playerId: who, card: null },
    { type: "take", playerId: who, task: "0" },
    { type: "take", playerId: who, task: 99 },
    { type: "answer", playerId: who, yes: 1 },
    { type: "pick", playerId: who, member: 9 },
    { type: "pick", playerId: who, member: "0" },
    { type: "propose", playerId: who },
    { type: "propose", playerId: who, side: "up" },
    { type: "propose", playerId: who, task: 99, to: 0 },
    { type: "propose", playerId: who, task: 0, to: 9 },
    { type: "propose", playerId: who, first: 0, last: 0 },
    { type: "propose", playerId: who, first: 0, last: 7 },
    { type: "seatJarvis", playerId: who, after: "nobody" },
    { type: "moveToken", playerId: who, from: 0, to: 0 },
    { type: "moveToken", playerId: who, from: "a", to: 1 },
  ]
  const next = s.phase === "tricks" && verdictOf(s) === null ? s.order[(s.order.indexOf(leaderOf(s)) + s.trick.length) % s.order.length] : undefined
  s.seats.forEach((playerId, seat) => {
    const hand = s.hands[seat]!
    const jarvis = s.jarvis && seat === s.commander ? s.jarvis.up.filter((card): card is number => card !== null) : []
    const plays = next === seat || (jarvis.length > 0 && next === 2) ? [...hand, ...jarvis] : hand.slice(0, 1)
    const rockets = hand.filter((card) => isRocket(names(s, [card])[0]!))
    const radio = s.phase === "tricks" && s.trick.length === 0 ? [...hand.slice(0, 2), ...hand.slice(2).slice(-1)] : hand.slice(0, 1)
    for (const card of plays) actions.push({ type: "play", playerId, card })
    for (const card of radio) actions.push({ type: "communicate", playerId, card })
    for (const card of [...hand.slice(0, 1), ...rockets]) actions.push({ type: "give", playerId, card })
    actions.push({ type: "play", playerId, card: s.hands[(seat + 1) % s.seats.length]![0] ?? 0 })
    for (let member = 0; member < crewOf(s); member++) actions.push({ type: "pick", playerId, member })
    for (const task of [0, s.tasks.length - 1]) actions.push({ type: "take", playerId, task })
    actions.push(
      { type: "answer", playerId, yes: true },
      { type: "accept", playerId },
      { type: "refuse", playerId },
      { type: "skip", playerId },
      { type: "deal", playerId },
      { type: "seatJarvis", playerId, after: "player" },
      { type: "propose", playerId, side: "right" },
      { type: "propose", playerId, first: 1, last: 0 },
      { type: "propose", playerId, task: 0, to: s.tasks[0]?.owner ?? 0 },
      { type: "moveToken", playerId, from: 0, to: 1 },
      { type: "moveToken", playerId, from: 1, to: 0 },
    )
  })
  return actions
}

/** The member who leads the trick going on, or the next one: the first card's, else the winner of the last trick, else the commander. */
const leaderOf = (s: State): number => s.trick[0]?.member ?? (s.tricks.length > 0 ? trickWonBy(s, s.tricks.at(-1)!) : s.commander)

/** Sends the junk to a frozen state: each action is refused with a code of the game's list, or accepted into a sound state; nobody the game does not wait for is played for. */
function junkPass(s: State, at: string): void {
  for (const action of junkFor(s)) {
    tally.junk++
    try {
      const after = step(s, action as Action).state
      for (const problem of problems(after)) flag(`junk accepted · ${problem}`, `${at} ${JSON.stringify(action)}`)
      if (!sameVerdict(after)) flag("junk accepted · the verdict is not the booklet's", `${at} ${JSON.stringify(action)}`)
    } catch (error) {
      if (!isEngineError(error)) flag("junk threw a plain error", `${at} ${JSON.stringify(action)}: ${String(error)}`)
      else if (!(CREW_ERROR_CODES as readonly string[]).includes(error.code)) flag("junk refused with a code the game does not list", `${at} ${JSON.stringify(action)}: ${error.code}`)
      else tally.codes.add(error.code)
    }
  }
  const waiting = GAME.waitingFor!(s)
  for (const playerId of s.seats.filter((id) => !waiting.includes(id))) {
    try {
      autoPlayFor(s, playerId)
      flag("junk · a player the game does not wait for was played for", `${at} ${playerId}`)
    } catch (error) {
      if (isEngineError(error)) tally.codes.add(error.code)
      else flag("junk threw a plain error", `${at} playing for ${playerId}: ${String(error)}`)
    }
  }
}

// --- The runs

/** The moves each mission is played for at each table size: a few attempts, lost or won. */
const SWEEP_MOVES = 200
/** The missions random play completes at every table size: played to their end, and once more on the clock. */
const WHOLE = [1, 2, 3, 5, 13, 20, 33]
const SIZES = [2, 3, 4, 5] as const

type Run = { label: string; mission: number; players: number; over: boolean; moves: number; deadlines: number; attempts: number }
const runs: Run[] = []
/** The situations met so far, for the junk pass: by mission and table size, the step of the attempt, before the first trick or after it, and in the commander's distribution the tasks given out. */
const situations = new Set<string>()

function situationOf(s: State): string {
  const asking = s.phase === "decision" || s.phase === "distribution" || s.phase === "question" ? (askerOf(s) === undefined ? " pick" : " answer") : ""
  const step = verdictOf(s)?.kind ?? (s.phase === "tricks" ? (s.trick.length > 0 ? "trick" : `before ${Math.min(s.tricks.length + 1, 2)}`) : `${s.phase}${asking}`)
  return `${missionOf(s)} ${s.seats.length} ${step} ${s.phase === "distribution" ? s.tasks.filter((task) => task.owner !== null).length : ""}`
}

function play(mission: number, players: number, seed: number, plan: { maxMoves?: number; clock?: boolean }): void {
  const label = `mission ${mission}, ${players} players${plan.clock ? " on the clock" : ""}, seed ${seed}`
  const run = simulate<State, Action, CrewEvent>(GAME, {
    state: newState(players, seedOf(seed), mission),
    seed,
    label,
    away: 1 / 3,
    maxMoves: plan.maxMoves,
    clock: plan.clock ? { start: 1_700_000_000_000, perMove: 1_500 } : undefined,
    randomAction,
    onMove: (move) => {
      checkMove(move)
      if (plan.clock) checkClock(move)
      const situation = situationOf(move.before)
      if (!situations.has(situation)) {
        situations.add(situation)
        junkPass(move.before, move.at)
      }
    },
  })
  // a sweep stops after its moves, before the mission is completed: that alone is no problem
  for (const problem of run.problems) if (plan.maxMoves === undefined || !problem.includes("did not end")) flag(`simulate · ${problem}`, label)
  if (run.over) {
    tally.completed.add(`${mission}:${players}`)
    junkPass(run.state, `${label}, completed`)
  }
  runs.push({ label, mission, players, over: run.over, moves: run.moves, deadlines: run.deadlines, attempts: run.state.attempt })
}

/** On the clock: nobody is waited for while the break runs, the view says the clock deals, and the clock deals the next attempt when the break ends; a player never deals. */
function checkClock(move: Move): void {
  const { at, before, after, how, action } = move
  if (how !== "deadline" && action?.type === "deal") flag("clock · a player dealt an attempt on the clock", at)
  const phase = viewOf(after, null).phase
  if (after.break && (GAME.waitingFor!(after).length > 0 || phase.kind !== "lost" || !phase.clock)) flag("clock · the break waits for somebody, or the view does not say the clock deals", at)
  if (how === "deadline") {
    const dealt = isDeepStrictEqual(action, { type: "nextRound", playerId: "system", at: before.break?.endsAt }) && after.break === undefined && move.events[0]?.kind === "attempt"
    if (!dealt) flag("clock · the deadline is not the end of the break that deals the next attempt", at)
  }
}

beforeAll(() => {
  const random = vi.spyOn(Math, "random")
  for (const { number } of MISSIONS) for (const players of SIZES) play(number, players, number * 10 + players, { maxMoves: SWEEP_MOVES })
  for (const mission of WHOLE) for (const players of SIZES) play(mission, players, 1_000 + mission * 10 + players, {})
  for (const mission of [1, 20]) for (const players of SIZES) play(mission, players, 2_000 + mission * 10 + players, { clock: true })
  tally.random = random.mock.calls.length
  random.mockRestore()
}, 300_000)

describe("attempts played at random, checked move by move", () => {
  it("played every mission at every table size, and the missions random play completes to their end", () => {
    expect(runs.filter((run) => run.moves === SWEEP_MOVES || run.over)).toHaveLength(runs.length)
    for (const mission of WHOLE) for (const players of SIZES) expect(tally.completed, `mission ${mission} at ${players} players`).toContain(`${mission}:${players}`)
    expect(runs.filter((run) => run.over).every((run) => run.attempts >= 1)).toBe(true)
  })

  it("keeps the booklet on every move: the cards, the tricks, the radio, the pass and the draws, the deal, the tasks, the verdict and the score", () => {
    expect(report(false)).toEqual([])
  })

  it("went through everything the game has: every step of the opening, every kind of event, every action, every reason an attempt is lost", () => {
    expect([...tally.phases].sort()).toEqual(["decision", "distress", "distribution", "give", "handover", "question", "roles", "seat", "silence", "take", "tokens", "tricks"])
    const kinds: CrewEvent["kind"][] = [
      "attempt",
      "seat",
      "tokens",
      "take",
      "answer",
      "turnUp",
      "assign",
      "named",
      "proposal",
      "accepted",
      "refused",
      "decided",
      "passed",
      "handover",
      "distress",
      "give",
      "pinkNine",
      "communicate",
      "play",
      "trick",
      "turned",
      "fulfilled",
      "draw",
      "lost",
      "won",
    ]
    expect([...tally.kinds].sort()).toEqual([...kinds].sort())
    expect([...tally.actions].sort()).toEqual([...CLIENT_ACTIONS, "nextRound"].sort())
    // the Ω task fulfilled before the last trick of mission 48 needs the two other tasks fulfilled first, which random play almost never does: `specials.test.ts` plays it from a rigged state
    const reasons: LossReason[] = ["task", "order", "nine", "rockets", "balance", "commander", "named", "pink", "roles", "open"]
    expect([...tally.reasons].filter((reason) => reason !== "omega").sort()).toEqual([...reasons].sort())
  })

  it("never draws from Math.random once a seed is given", () => {
    expect(tally.moves).toBeGreaterThan(50_000)
    expect(tally.random).toBe(0)
  })
})

describe("junk actions", () => {
  it("are refused with a code of the game's list, or else leave a sound state, and never touch the state they are given", () => {
    expect(tally.junk).toBeGreaterThan(10_000)
    expect(report(true)).toEqual([])
  })

  it("meet every refusal of the game but the table's size, which `setup` makes", () => {
    expect([...tally.codes].sort()).toEqual(CREW_ERROR_CODES.filter((code) => code !== "INVALID_PLAYERS").sort())
  })
})

describe("on the server's clock", () => {
  it("rests after each lost attempt, and the clock deals the next one", () => {
    const clocked = runs.filter((run) => run.label.includes("on the clock"))
    expect(clocked).toHaveLength(8)
    for (const run of clocked) {
      expect(run.over, run.label).toBe(true)
      expect(run.deadlines, run.label).toBe(run.attempts - 1)
    }
    expect(clocked.some((run) => run.deadlines > 0)).toBe(true)
  })
})
