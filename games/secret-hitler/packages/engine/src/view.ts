import { playerAt, submittedFlags } from "@pbgo/engine-kit"
import { FASCIST_TRACKS, PEEK_COUNT, partyOf, rolesAt, trackOf } from "./catalogue"
import {
  eligibleChancellors,
  hitlerSeat,
  isAlive,
  isOver,
  knownSeats,
  policyFace,
  powerTargets,
  roleFace,
  roleOf,
  seatIn,
  termLimited,
  vetoUnlocked,
  winnerOf,
} from "./machine"
import { REVEAL_ROLES_AT_END } from "./readings"
import { results } from "./results"
import type { Me, PlayerView, PolicyFace, PublicPhase, PublicSeat, State } from "./types"

const ids = (s: State, seats: readonly number[]) => seats.map((seat) => playerAt(s.seats, seat))

function publicPhase(s: State): PublicPhase {
  switch (s.phase) {
    case "over":
      if (s.ending === null) throw new RangeError("A game that is over has an ending")
      return { kind: "over", winner: winnerOf(s.ending), how: s.ending }
    case "nominate":
      return { kind: "nominate", eligible: ids(s, eligibleChancellors(s)) }
    case "vote": {
      const flags = submittedFlags(s.votes)
      return { kind: "vote", voted: s.seats.filter((id) => flags[id] === true) }
    }
    case "president":
      return { kind: "president" }
    case "chancellor":
      return { kind: "chancellor", vetoUnlocked: vetoUnlocked(s), vetoRefused: s.vetoRefused }
    case "veto":
      return { kind: "veto" }
    default:
      return { kind: s.phase, targets: ids(s, powerTargets(s, s.phase)) }
  }
}

/** The Policies in the viewer's hands: the President's three while they choose; the Chancellor's two, which the President handed over and so sees too, while the Chancellor chooses or the veto is asked. */
function handOf(s: State, seat: number): PolicyFace[] | null {
  const holds = (s.phase === "president" && seat === s.president) || ((s.phase === "chancellor" || s.phase === "veto") && (seat === s.president || seat === s.chancellor))
  return holds ? s.hand.map((id) => policyFace(s, id)) : null
}

/**
 * What `viewer` sees of the game (rules spec, Who sees what): the tracks, the Election Tracker, the placards, the last ballots, the counts of the piles, who is term-limited, investigated or executed,
 * and who was shown not to be Hitler; their own role, what the night showed them, what their investigations showed them, the Policies in their hands and the Policy Peek while they use it. Never
 * another player's role they were not shown, the order of the deck or a Policy they do not hold. Once the game is over every role is shown to everybody (the reading proposed for "What is shown when the
 * game ends"); the discarded Policies stay hidden.
 *
 * The viewer only decides `me`: a spectator, or a player who is not at the table, gets `me: null` and the same view of everything else.
 */
export function playerView(state: State, viewer: string | null): PlayerView {
  const s = state
  const n = s.seats.length
  const seat = viewer === null ? -1 : seatIn(s, viewer)
  const over = isOver(s)
  const reveal = over && REVEAL_ROLES_AT_END
  const limited = s.phase === "nominate" ? termLimited(s) : []
  const players: PublicSeat[] = s.seats.map((id, i) => ({
    id,
    alive: isAlive(s, i),
    termLimited: limited.includes(i),
    investigated: s.investigations.some((one) => one.target === i),
    // a Chancellor elected in the danger zone (p. 4), or a player executed while the game went on (p. 5: Hitler executed ends it)
    notHitler: s.notHitler.includes(i) || (!isAlive(s, i) && (!over || i !== hitlerSeat(s))),
    role: reveal ? roleFace(s, s.roles[i]!) : null,
  }))
  let me: Me | null = null
  if (viewer !== null && seat >= 0) {
    const role = roleFace(s, s.roles[seat]!)
    me = {
      id: viewer,
      role,
      party: partyOf(role.role),
      knows: knownSeats(s, seat).map((other) => ({ playerId: playerAt(s.seats, other), role: roleFace(s, s.roles[other]!) })),
      investigations: s.investigations.flatMap((one) => (one.by === seat ? [{ target: playerAt(s.seats, one.target), party: partyOf(roleOf(s, one.target)) }] : [])),
      hand: handOf(s, seat),
      peek: s.phase === "peek" && seat === s.president ? s.deck.slice(0, PEEK_COUNT).map((id) => policyFace(s, id)) : null,
    }
  }
  const track = trackOf(n)
  // standings: none, Secret Hitler counts no points: a hidden team wins by an event (a track filled, Hitler executed or elected), and who is on which team is secret until the end
  return {
    options: { ...s.options },
    me,
    players,
    president: playerAt(s.seats, s.president),
    chancellor: s.chancellor === null ? null : playerAt(s.seats, s.chancellor),
    ballots: s.ballots === null ? null : s.ballots.map((ja, i) => ({ playerId: playerAt(s.seats, i), ja })),
    tracker: s.tracker,
    liberal: s.liberal.map((id) => policyFace(s, id)),
    fascist: s.fascist.map((id) => policyFace(s, id)),
    deck: s.deck.length,
    discard: s.discard.length,
    track: { key: track, powers: [...FASCIST_TRACKS[track]] },
    investigations: s.investigations.map((one) => ({ by: playerAt(s.seats, one.by), target: playerAt(s.seats, one.target) })),
    roleCounts: { ...rolesAt(n) },
    phase: publicPhase(s),
    results: results(s),
  }
}
