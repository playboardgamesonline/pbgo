import { deal, issueIds, noteEvent, openSubmissions, removeFrom, shuffle } from "@pbgo/engine-kit"
import { CATALOGUE, COMMANDER_CARD, TASK_KEYS } from "./catalogue"
import { verdictOf } from "./judge"
import { type Ctx, faceOf, hasJarvis, idOf, isJarvis, keyOf, membersOf, missionOfState, winnerOf } from "./machine"
import { allowsHandover } from "./missions"
import { announcePinkNine, drawAfterFirstTrick } from "./specials"
import type { Face, Phase, Play, State } from "./types"

/**
 * How an attempt goes: it is dealt, its opening runs step after step (`advance` goes to the next step the mission has), then the tricks, each one judged once it is complete. A move of a player changes
 * something, and the step that follows is set up here.
 */

/** JARVIS's columns: seven face-down cards with seven face-up cards on them (p. 19). */
export const JARVIS_COLUMNS = 7

/** The steps of an attempt, in order (see `Phase`). */
export const OPENING: readonly Phase[] = ["seat", "tokens", "take", "decision", "distribution", "question", "silence", "handover", "distress", "give", "roles", "tricks"]

/** Whether the attempt has this step of its opening: by the mission, the table, or what was decided before it. */
export function applies(s: State, phase: Phase): boolean {
  const m = missionOfState(s)
  switch (phase) {
    case "seat":
      return hasJarvis(s)
    case "tokens":
      return m.tokenMove !== null
    case "take":
      return m.deal === "take" && m.tasks > 0
    case "decision":
    case "distribution":
      return m.deal === phase
    case "question":
      return m.named !== null
    case "silence":
      return m.silence
    case "handover":
      return allowsHandover(m, s.seats.length)
    // The crew may send the distress signal at the start of any attempt, or pass again once it was sent (open points "after the first attempt", "passing a card")
    case "distress":
      return true
    case "give":
      return s.side !== null
    case "roles":
      return m.roles
    case "tricks":
      return true
  }
}

/** The commander's distribution turns up the next task card, in the order they were laid (p. 18, reading 9). */
export function turnUp(ctx: Ctx): void {
  const { s } = ctx
  const at = s.tasks.findIndex((task) => task.owner === null)
  noteEvent(ctx, { kind: "turnUp", task: at, card: s.tasks[at]!.card })
}

/** Sets up `phase`: what it starts from, and what it does as it starts (the distribution's first card turned up, mission 46's announcement before the first trick). */
function enter(ctx: Ctx, phase: Phase): void {
  const { s } = ctx
  s.phase = phase
  s.passed = []
  s.proposal = null
  s.accepted = []
  if (phase === "give") s.gifts = openSubmissions(s.seats)
  if (phase === "distribution") turnUp(ctx)
  if (phase === "tricks" && missionOfState(s).pinkNine) announcePinkNine(ctx)
}

/** Goes to the first step of the opening, from the `from`th on, that the mission has. */
function enterFrom(ctx: Ctx, from: number): void {
  const next = OPENING.slice(from).find((phase) => applies(ctx.s, phase))
  if (!next) throw new RangeError("Every attempt ends with its tricks")
  enter(ctx, next)
}

/** The step going on is done: the attempt goes to the next one the mission has. */
export const advance = (ctx: Ctx): void => enterFrom(ctx, OPENING.indexOf(ctx.s.phase) + 1)

/**
 * Deals attempt `number` (pp. 8, 19–20): the 40 playing cards go back into hiding with new ids and are shuffled and dealt, 10 each at four players, 8 at five, 13 at three with the 40th card to a member
 * drawn at random (open point 3); at two players the rocket 4 is set aside, the 39 others shuffled, seven laid face down and seven face up on them for JARVIS, and the rocket 4 shuffled into the 25 left,
 * 13 dealt to each player. The holder of the rocket 4 is the commander (p. 8). The mission's task cards are drawn from the 36 shuffled, its tokens laid on the first ones (pp. 8, 15). The radio tokens are
 * green again (p. 5); the distress signal token keeps its side (p. 13).
 */
export function dealAttempt(ctx: Ctx, number: number): void {
  const { s } = ctx
  const m = missionOfState(s)
  s.attempt = number
  delete s.break
  s.ids = issueIds(CATALOGUE.length, ctx.idsRng)
  const players = s.seats.length
  const commanderCard = idOf(s, COMMANDER_CARD)
  let extra: number | null = null
  if (hasJarvis(s)) {
    const rest = shuffle(
      s.ids.filter((id) => id !== commanderCard),
      ctx.rng,
    )
    s.jarvis = { down: rest.slice(0, JARVIS_COLUMNS), up: rest.slice(JARVIS_COLUMNS, 2 * JARVIS_COLUMNS) }
    s.hands = deal(shuffle([...rest.slice(2 * JARVIS_COLUMNS), commanderCard], ctx.rng), players, 13).hands
  } else {
    const dealt = deal(shuffle(s.ids, ctx.rng), players, Math.floor(CATALOGUE.length / players))
    s.hands = dealt.hands
    s.jarvis = null
    if (dealt.pile.length > 0) {
      extra = Math.floor(ctx.rng() * players)
      s.hands[extra]!.push(...dealt.pile)
    }
  }
  s.commander = s.hands.findIndex((hand) => hand.includes(commanderCard))
  s.order = membersOf(s)
  s.tasks = shuffle(TASK_KEYS, ctx.rng)
    .slice(0, m.tasks)
    .map((card, at) => ({ card, token: m.tokens[at] ?? null, owner: null }))
  s.answers = membersOf(s).map(() => null)
  s.named = []
  s.side = null
  s.gifts = {}
  s.radio = s.seats.map(() => null)
  s.trick = []
  s.tricks = []
  // the task cards laid face up, which everybody reads; one laid face down (the commander's decision and distribution) is named when it is turned up
  noteEvent(ctx, { kind: "attempt", number, commander: s.commander, extra, tasks: s.tasks.map((task) => (m.deal === "take" ? task.card : null)) })
  enterFrom(ctx, 0)
}

/** After a trick at two players, the face-down cards of JARVIS whose face-up card was played go face up (p. 20). */
function turnJarvis(ctx: Ctx): void {
  const { s } = ctx
  const rows = s.jarvis
  if (!rows) return
  const turned: Face[] = []
  rows.up.forEach((card, column) => {
    const under = rows.down[column]
    if (card !== null || under === null || under === undefined) return
    rows.up[column] = under
    rows.down[column] = null
    turned.push(faceOf(s, under))
  })
  if (turned.length > 0) noteEvent(ctx, { kind: "turned", cards: turned })
}

/**
 * The trick going on is complete: its winner takes it face down and leads the next one (p. 4), JARVIS turns its cards up, the tasks it fulfils are fulfilled (p. 10), and the attempt is judged: lost at
 * once by a rule broken, won at once by the last task or goal, or settled by its last trick. In mission 12 the first trick is followed by the draws.
 */
function completeTrick(ctx: Ctx): void {
  const { s } = ctx
  const plays = s.trick
  const winner = winnerOf(s, plays)
  s.tricks.push(plays)
  s.trick = []
  s.passed = []
  noteEvent(ctx, { kind: "trick", number: s.tricks.length, winner: winner.member, card: faceOf(s, winner.card) })
  turnJarvis(ctx)
  const keys = plays.map((play) => keyOf(s, play.card))
  const fulfilled = s.tasks.flatMap((task, at) => (task.owner === winner.member && keys.includes(task.card) ? [at] : []))
  if (fulfilled.length > 0) noteEvent(ctx, { kind: "fulfilled", member: winner.member, tasks: fulfilled })
  const outcome = verdictOf(s)
  if (outcome?.kind === "lost") noteEvent(ctx, { kind: "lost", reason: outcome.reason, trick: outcome.trick })
  if (outcome?.kind === "won") noteEvent(ctx, { kind: "won", attempts: s.attempt, distress: s.distress })
  if (outcome === null && s.tricks.length === 1 && missionOfState(s).draws) drawAfterFirstTrick(ctx)
}

/** `play` joins the trick going on: the card leaves its member's hand, or JARVIS's face-up row (pp. 4, 20). The last card of the trick completes it. */
export function place(ctx: Ctx, play: Play): void {
  const { s } = ctx
  if (isJarvis(s, play.member)) {
    const column = s.jarvis!.up.indexOf(play.card)
    if (column < 0) throw new RangeError("JARVIS plays one of its face-up cards")
    s.jarvis!.up[column] = null
  } else removeFrom(s.hands[play.member]!, play.card)
  s.trick.push(play)
  noteEvent(ctx, { kind: "play", member: play.member, card: faceOf(s, play.card) })
  if (s.trick.length === s.order.length) completeTrick(ctx)
}
