import { seatOf } from "@pbgo/engine-kit"
import { askerOf, dealtTaskOf, pickableOf } from "./commander"
import { decisionOf } from "./decisions"
import { doneOf, verdictOf } from "./judge"
import { actorOf, faceOf, heldBy, isJarvis, ledOf, membersOf, missionOfState, nextToPlayOf, playableOf, playerOf, trickCountsOf, tricksPerAttempt, winnerOf } from "./machine"
import { communicableOf, pendingOf, windowOpen } from "./radio"
import { results, standingsOf } from "./results"
import { takerOf } from "./turns"
import type { Me, MemberView, PhaseView, PlayerView, PublicPlay, State, TaskView } from "./types"

/**
 * What a viewer sees (see "Who sees what" in the game's notes): their own hand and no other, JARVIS's face-up cards, the task cards face up, the trick going on and the last one won.
 */

const playsOf = (s: State, plays: readonly { member: number; card: number }[]): PublicPlay[] => plays.map((play) => ({ member: play.member, card: faceOf(s, play.card) }))

/**
 * Whether the task card at `at` lies face down to everybody: in the commander's decision until the pick turns them all up (p. 17), in the commander's distribution until it is turned up, one at a time
 * (p. 18), JARVIS's seat at two players coming before either.
 */
function faceDown(s: State, at: number): boolean {
  if (s.tasks[at]!.owner !== null) return false
  switch (missionOfState(s).deal) {
    case "decision":
      return true
    case "distribution":
      return s.phase !== "distribution" || dealtTaskOf(s) !== at
    case "take":
      return false
  }
}

function tasksView(s: State): TaskView[] {
  const done = doneOf(s)
  return s.tasks.map((task, at) => ({ card: faceDown(s, at) ? null : task.card, token: task.token, owner: task.owner, done: done[at]! }))
}

function membersView(s: State): MemberView[] {
  const counts = trickCountsOf(s)
  return membersOf(s).map((member) => {
    const radio = isJarvis(s, member) ? null : s.radio[member]!
    const held = heldBy(s, member)
    return {
      member,
      playerId: playerOf(s, member),
      cards: held.length,
      tricks: counts[member]!,
      radio: radio && { card: held.includes(radio.card) ? faceOf(s, radio.card) : null, place: radio.place, red: radio.place === null || !held.includes(radio.card) },
      rows: isJarvis(s, member) ? { up: s.jarvis!.up.map((card) => (card === null ? null : faceOf(s, card))), down: s.jarvis!.down.map((card) => card !== null) } : null,
    }
  })
}

/** Player ids, in seat order, of a list of seats. */
const idsOf = (s: State, seats: readonly number[]): string[] => [...seats].sort((a, b) => a - b).map((seat) => s.seats[seat]!)

function phaseView(s: State): PhaseView {
  const outcome = verdictOf(s)
  if (outcome?.kind === "won") return { kind: "won" }
  if (outcome?.kind === "lost") return { kind: "lost", reason: outcome.reason, trick: outcome.trick, clock: s.break !== undefined, dealer: s.seats[s.commander]! }
  const about = decisionOf(s)
  if (about) {
    const proposal = s.proposal && { by: s.seats[s.proposal.by]!, choice: s.proposal.choice }
    return { kind: "decide", about, proposal, accepted: idsOf(s, s.accepted), passed: idsOf(s, s.passed) }
  }
  switch (s.phase) {
    case "seat":
      return { kind: "seat" }
    case "tokens":
      return { kind: "tokens", move: missionOfState(s).tokenMove! }
    case "take":
      return { kind: "take", member: takerOf(s) }
    case "decision":
    case "distribution":
    case "question": {
      const task = s.phase === "distribution" ? dealtTaskOf(s) : null
      const member = askerOf(s)
      if (member !== undefined) return { kind: "answer", member, about: s.phase, task }
      return { kind: "pick", about: s.phase, task, allowed: pickableOf(s) }
    }
    case "silence":
      return { kind: "pick", about: "silence", task: null, allowed: pickableOf(s) }
    case "give":
      return { kind: "give", side: s.side!, given: s.seats.filter((playerId) => s.gifts[playerId] !== null && s.gifts[playerId] !== undefined) }
    default:
      if (windowOpen(s)) return { kind: "window", trick: s.tricks.length + 1, pending: idsOf(s, pendingOf(s)) }
      return { kind: "play", trick: s.tricks.length + 1, member: nextToPlayOf(s)!, led: ledOf(s) }
  }
}

/**
 * What the viewer may do, for a seated viewer: their hand, the cards they may play now (their own, or JARVIS's for the commander on its turn; none while the window before the trick is open), the cards
 * they may communicate now, and the card they gave in the pass going on.
 */
function meOf(s: State, seat: number): Me {
  const next = s.phase === "tricks" && verdictOf(s) === null && !windowOpen(s) ? nextToPlayOf(s) : undefined
  const playerId = s.seats[seat]!
  return {
    playerId,
    member: seat,
    hand: s.hands[seat]!.map((card) => faceOf(s, card)),
    playable: next !== undefined && actorOf(s, next) === seat ? playableOf(s, next) : [],
    communicable: communicableOf(s, seat),
    gift: s.phase === "give" ? (s.gifts[playerId] ?? null) : null,
  }
}

export function playerView(s: State, playerId: string | null): PlayerView {
  const seat = playerId === null ? -1 : seatOf(s.seats, playerId)
  const last = s.tricks.at(-1)
  return {
    options: s.options,
    mission: missionOfState(s).number,
    attempt: s.attempt,
    distress: s.distress,
    side: s.side,
    commander: s.commander,
    tricksPerAttempt: tricksPerAttempt(s),
    me: seat < 0 ? null : meOf(s, seat),
    members: membersView(s),
    order: [...s.order],
    tasks: tasksView(s),
    answers: [...s.answers],
    named: [...s.named],
    phase: phaseView(s),
    trick: playsOf(s, s.trick),
    lastTrick: last ? { plays: playsOf(s, last), winner: winnerOf(s, last).member } : null,
    outcome: verdictOf(s),
    standings: standingsOf(s),
    results: results(s),
  }
}
