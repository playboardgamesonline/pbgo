import { noteEvent, openSubmissions, playerAt, revealSubmissions, shuffle } from "@pbgo/engine-kit"
import { FASCIST_TRACK, LIBERAL_TRACK, PEEK_COUNT, SESSION_DRAW, TRACKER_LIMIT, powerAt } from "./catalogue"
import { type Ctx, inDangerZone, livingSeats, nextCandidate, policyFace, policyParty, reissuePolicies, roleFace, roleOf, winnerOf, winnersOf } from "./machine"
import { RESHUFFLE_AFTER_VETO, REVEAL_ROLES_AT_END, SPECIAL_ELECTION_ALWAYS_RETURNS, VETO_CAN_CAUSE_CHAOS, VETOED_GOVERNMENT_IS_TERM_LIMITED } from "./readings"
import type { Ending } from "./types"

/**
 * The flow of a round (rules spec, How a game goes): the candidacy, the nomination, the vote, the Legislative Session, the Executive Action, the Election Tracker and the end. Each function is one
 * moment, called by an action once it has checked what the player sent; it mutates the step's copy of the state and notes what happened.
 */

const idOf = (ctx: Ctx, seat: number) => playerAt(ctx.s.seats, seat)

// --- Rounds

/** A round begins with `president` as the Presidential Candidate (p. 3); `rotation` is the seat the next regular candidate is found from, which a Special Election keeps on its caller (p. 5). */
export function startRound(ctx: Ctx, president: number, rotation: number, special: boolean): void {
  const { s } = ctx
  s.president = president
  s.rotation = rotation
  s.chancellor = null
  s.votes = {}
  s.hand = []
  s.vetoRefused = false
  s.phase = "nominate"
  noteEvent(ctx, { kind: "candidate", president: idOf(ctx, president), special })
}

/** The President placard passes clockwise to the next living player (p. 3), from the President of the round, or from the one who called a Special Election (p. 5). */
export function nextRound(ctx: Ctx): void {
  const next = nextCandidate(ctx.s, ctx.s.rotation)
  startRound(ctx, next, next, false)
}

/** The game is over: every role is revealed (the reading proposed for "What is shown when the game ends"), then the winning team and its players. */
export function endGame(ctx: Ctx, ending: Ending): void {
  const { s } = ctx
  s.ending = ending
  s.phase = "over"
  s.votes = {}
  noteEvent(ctx, {
    kind: "over",
    winner: winnerOf(ending),
    how: ending,
    winners: winnersOf(s),
    roles: REVEAL_ROLES_AT_END ? s.roles.map((id, seat) => ({ player: idOf(ctx, seat), role: roleFace(s, id) })) : [],
  })
}

// --- The deck

/**
 * When fewer than three Policies are left, the deck is shuffled with the Discard pile into a new deck (pp. 4-5): every tile of it goes back into hiding under a new id, the ones left in the deck
 * included, which are shuffled in and never put on top (p. 5).
 */
export function reshuffleIfLow(ctx: Ctx): void {
  const { s } = ctx
  if (s.deck.length >= SESSION_DRAW) return
  const fresh = reissuePolicies(ctx, [...s.deck, ...s.discard])
  s.deck = shuffle(fresh, ctx.rng)
  s.discard = []
  noteEvent(ctx, { kind: "reshuffled", deck: s.deck.length })
}

/** The top `count` Policies of the deck, taken off it. The deck holds three or more at a draw (`reshuffleIfLow` runs after every session); the check here is the safety net. */
function drawPolicies(ctx: Ctx, count: number): number[] {
  reshuffleIfLow(ctx)
  const drawn = ctx.s.deck.slice(0, count)
  if (drawn.length < count) throw new RangeError(`The deck holds ${ctx.s.deck.length} Policies, ${count} are drawn`)
  ctx.s.deck = ctx.s.deck.slice(count)
  return drawn
}

// --- Enacting a Policy

/** A Policy goes face up onto its track and the Election Tracker resets (p. 4). Gives the ending it brings, if any: the fifth Liberal or the sixth Fascist Policy (p. 2). */
function placePolicy(ctx: Ctx, policy: number): Ending | null {
  const { s } = ctx
  const party = policyParty(s, policy)
  s[party].push(policy)
  s.tracker = 0
  if (s.liberal.length >= LIBERAL_TRACK) return "liberalPolicies"
  if (s.fascist.length >= FASCIST_TRACK) return "fascistPolicies"
  return null
}

/**
 * Chaos (p. 4): the third failure in a row reveals and enacts the top Policy; its power, if any, is ignored, the tracker resets and every term limit is forgotten. The deck is then checked (pp. 4-5)
 * and the next round begins. OPEN POINT "Policies the tracker enacts and the thresholds" (to validate): it counts toward the five, the six, the danger zone and the veto like any other.
 */
export function chaos(ctx: Ctx): void {
  const { s } = ctx
  const [policy] = drawPolicies(ctx, 1)
  if (policy === undefined) throw new RangeError("Chaos draws a Policy")
  s.lastElected = null
  const ending = placePolicy(ctx, policy)
  noteEvent(ctx, { kind: "chaos", policy: policyFace(s, policy) })
  if (ending !== null) return endGame(ctx, ending)
  reshuffleIfLow(ctx)
  nextRound(ctx)
}

/** A government failed, by the vote or by a veto: the Election Tracker advances, and its third failure in a row brings chaos (pp. 4, 6). */
function advanceTracker(ctx: Ctx, chaosAllowed: boolean): void {
  const { s } = ctx
  s.tracker = chaosAllowed ? s.tracker + 1 : Math.min(s.tracker + 1, TRACKER_LIMIT - 1)
  noteEvent(ctx, { kind: "tracker", count: s.tracker })
  if (s.tracker >= TRACKER_LIMIT) return chaos(ctx)
  nextRound(ctx)
}

// --- The election

/** The Presidential Candidate names a Chancellor Candidate, and every living player votes (p. 4). */
export function nominate(ctx: Ctx, chancellor: number): void {
  const { s } = ctx
  s.chancellor = chancellor
  s.phase = "vote"
  s.votes = openSubmissions(livingSeats(s).map((seat) => idOf(ctx, seat)))
  noteEvent(ctx, { kind: "nominated", president: idOf(ctx, s.president), chancellor: idOf(ctx, chancellor) })
}

/**
 * The last vote is in: the votes are revealed together (p. 4). A majority of Ja! elects the government; a tie or a majority of Nein fails it. Elected in the danger zone, a Chancellor who is Hitler
 * wins for the Fascists, and one who is not is known not to be (p. 4); then the Legislative Session begins.
 */
export function resolveVote(ctx: Ctx): void {
  const { s } = ctx
  const voters = livingSeats(s).map((seat) => idOf(ctx, seat))
  const cast = revealSubmissions(s.votes, voters)
  s.ballots = s.seats.map((id) => {
    const at = voters.indexOf(id)
    return at < 0 ? null : (cast[at] ?? null)
  })
  const ja = cast.filter(Boolean).length
  const elected = ja > cast.length - ja
  s.votes = {}
  noteEvent(ctx, { kind: "election", ballots: voters.map((player, i) => ({ player, ja: cast[i]! })), elected })
  if (!elected) {
    // OPEN POINT "The Special Election vote fails" (to validate): with the reading, the presidency goes back to the caller's left whatever the special round ended in
    if (!SPECIAL_ELECTION_ALWAYS_RETURNS) s.rotation = s.president
    return advanceTracker(ctx, true)
  }
  const chancellor = s.chancellor
  if (chancellor === null) throw new RangeError("A vote has a Chancellor Candidate")
  if (inDangerZone(s)) {
    if (roleOf(s, chancellor) === "hitler") {
      noteEvent(ctx, { kind: "hitlerElected", chancellor: idOf(ctx, chancellor) })
      return endGame(ctx, "hitlerElected")
    }
    s.notHitler.push(chancellor)
    noteEvent(ctx, { kind: "notHitler", chancellor: idOf(ctx, chancellor) })
  }
  startSession(ctx)
}

// --- The Legislative Session

/** The President draws the top three Policies, which only they see (p. 4). */
function startSession(ctx: Ctx): void {
  const { s } = ctx
  s.hand = drawPolicies(ctx, SESSION_DRAW)
  s.phase = "president"
  const president = idOf(ctx, s.president)
  noteEvent(ctx, { kind: "drew", president, policies: s.hand.map((id) => policyFace(s, id)) }, { to: [president], masked: { kind: "drew", president } })
}

/** The government's members, as ids. */
function government(ctx: Ctx): { president: string; chancellor: string } {
  const { s } = ctx
  if (s.chancellor === null) throw new RangeError("A Legislative Session has a Chancellor")
  return { president: idOf(ctx, s.president), chancellor: idOf(ctx, s.chancellor) }
}

/** The President discards `policy` face down and hands the other two to the Chancellor at once (p. 4): the President reads what they discarded, the two read what was handed over. */
export function presidentDiscards(ctx: Ctx, policy: number): void {
  const { s } = ctx
  const { president, chancellor } = government(ctx)
  s.hand = s.hand.filter((id) => id !== policy)
  s.discard.push(policy)
  s.phase = "chancellor"
  noteEvent(ctx, { kind: "discarded", by: president, policy: policyFace(s, policy) }, { to: [president], masked: { kind: "discarded", by: president } })
  noteEvent(
    ctx,
    { kind: "handed", president, chancellor, policies: s.hand.map((id) => policyFace(s, id)) },
    { to: [president, chancellor], masked: { kind: "handed", president, chancellor } },
  )
}

/**
 * The Chancellor enacts `policy` and discards the other face down (p. 4). The government becomes the last elected one (term limits, p. 3). A winning Policy ends the game; otherwise the deck is
 * checked (pp. 4-5), and a Fascist Policy on a space with a power hands it to the President (p. 5), else the next round begins.
 */
export function chancellorEnacts(ctx: Ctx, policy: number): void {
  const { s } = ctx
  const { president, chancellor } = government(ctx)
  const other = s.hand.find((id) => id !== policy)
  if (other === undefined) throw new RangeError("The Chancellor holds two Policies")
  s.hand = []
  s.discard.push(other)
  s.lastElected = { president: s.president, chancellor: s.chancellor! }
  noteEvent(ctx, { kind: "discarded", by: chancellor, policy: policyFace(s, other) }, { to: [president, chancellor], masked: { kind: "discarded", by: chancellor } })
  const ending = placePolicy(ctx, policy)
  noteEvent(ctx, { kind: "enacted", by: chancellor, policy: policyFace(s, policy) })
  if (ending !== null) return endGame(ctx, ending)
  reshuffleIfLow(ctx)
  const power = policyParty(s, policy) === "fascist" ? powerAt(s.seats.length, s.fascist.length) : null
  if (power === null) return nextRound(ctx)
  s.phase = power
  noteEvent(ctx, { kind: "power", president, power })
  if (power === "peek") {
    const policies = s.deck.slice(0, PEEK_COUNT).map((id) => policyFace(s, id))
    noteEvent(ctx, { kind: "peeked", president, policies }, { to: [president], masked: { kind: "peeked", president } })
  }
}

/** The Chancellor asks for a veto (p. 6): the President answers. */
export function askVeto(ctx: Ctx): void {
  ctx.s.phase = "veto"
  noteEvent(ctx, { kind: "vetoAsked", chancellor: government(ctx).chancellor })
}

/**
 * The President answers the veto (p. 6). Agreed, both Policies are discarded and the Election Tracker advances; refused, the Chancellor must enact one. OPEN POINTS "Term limits after a veto", "The deck
 * runs low" and "A veto that fills the Election Tracker" (to validate): `readings.ts`.
 */
export function answerVeto(ctx: Ctx, agree: boolean): void {
  const { s } = ctx
  const { president } = government(ctx)
  noteEvent(ctx, { kind: "vetoAnswered", president, agree })
  if (!agree) {
    s.vetoRefused = true
    s.phase = "chancellor"
    return
  }
  s.discard.push(...s.hand)
  s.hand = []
  if (VETOED_GOVERNMENT_IS_TERM_LIMITED) s.lastElected = { president: s.president, chancellor: s.chancellor! }
  if (RESHUFFLE_AFTER_VETO) reshuffleIfLow(ctx)
  advanceTracker(ctx, VETO_CAN_CAUSE_CHAOS)
}

// --- The Executive Action (p. 5)

/** The President sees the Party Membership of `target`, never their role: Hitler shows Fascist. Only the President reads it. */
export function investigate(ctx: Ctx, target: number): void {
  const { s } = ctx
  const president = idOf(ctx, s.president)
  s.investigations.push({ by: s.president, target })
  const party = roleOf(s, target) === "liberal" ? "liberal" : "fascist"
  noteEvent(ctx, { kind: "investigated", president, target: idOf(ctx, target), party }, { to: [president], masked: { kind: "investigated", president, target: idOf(ctx, target) } })
  nextRound(ctx)
}

/** `target` is the next Presidential Candidate; afterwards the presidency goes back to the left of the President who called it (p. 5). */
export function specialElection(ctx: Ctx, target: number): void {
  const { s } = ctx
  const caller = s.president
  noteEvent(ctx, { kind: "specialElection", president: idOf(ctx, caller), target: idOf(ctx, target) })
  startRound(ctx, target, caller, true)
}

/** The President has looked at the top three Policies, which stay in the same order (p. 5). */
export function endPeek(ctx: Ctx): void {
  nextRound(ctx)
}

/** `target` is executed and leaves the game; if they were Hitler the Liberals win at once, otherwise their team stays secret (p. 5). */
export function execute(ctx: Ctx, target: number): void {
  const { s } = ctx
  s.executed.push(target)
  const hitler = roleOf(s, target) === "hitler"
  noteEvent(ctx, { kind: "executed", president: idOf(ctx, s.president), target: idOf(ctx, target), hitler })
  if (hitler) return endGame(ctx, "hitlerExecuted")
  nextRound(ctx)
}
