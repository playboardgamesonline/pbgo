import { facesOfIds, playerAt, seatOf } from "@pbgo/engine-kit"
import { CATALOGUE } from "./catalogue"
import { MISSION_KEYS, MISSIONS } from "./missions"
import {
  allowedBets,
  dealOf,
  faceOf,
  isKind,
  isOver,
  limitOf,
  keyOf,
  leaderOf,
  lookSeconds,
  missionOf,
  nextBettorOf,
  nextDealerOf,
  nextToPlayOf,
  playableOf,
  totalsOf,
  tricksOf,
  tricksToPlay,
  waitingFor,
  winnerOf,
} from "./machine"
import { results } from "./results"
import type { HandCard, Me, MissionView, Play, PlayerView, PublicPhase, PublicPlay, PublicSeat, SheetRow, State } from "./types"

/** A card played, as everybody sees it: face up, with who played it and the Joker's value. */
function publicPlay(s: State, play: Play): PublicPlay {
  const playerId = playerAt(s.seats, play.seat)
  return play.value === undefined ? { playerId, card: faceOf(s, play.card) } : { playerId, card: faceOf(s, play.card), value: play.value }
}

/**
 * Whether the player in `viewer` sees the faces of the hand in `owner` (rules spec, "Who sees what"; `viewer` -1 for a spectator or a stranger). Their own hand, but while Forehead's bets are made (reading
 * "Forehead after the bets"), while Three seconds' bets are made once the look is over (reading "Three seconds after the look") and with Blind once the look is over (reading "Playing blind"). Another hand
 * while Forehead's bets are made, and once the bets are in with Cards face up, which a spectator sees too.
 */
export function seesHand(s: State, viewer: number, owner: number): boolean {
  const betting = s.stage === "bet"
  if (viewer === owner) {
    if (isKind(s, "forehead")) return !betting
    if (isKind(s, "three-seconds")) return !betting || s.look
    if (isKind(s, "blind")) return s.look
    return true
  }
  if (isKind(s, "face-up") && !betting) return true
  return viewer >= 0 && isKind(s, "forehead") && betting
}

function publicPhase(s: State): PublicPhase {
  switch (s.stage) {
    case "bet": {
      const seat = nextBettorOf(s)
      if (seat === undefined) throw new RangeError("The bets wait for a player")
      return { kind: "bet", player: playerAt(s.seats, seat), allowed: allowedBets(s, seat) }
    }
    case "pass": {
      const mission = missionOf(s)?.mission
      if (mission?.kind !== "pass") throw new RangeError("Cards are passed with a passing mission only")
      return { kind: "pass", count: mission.count, direction: mission.direction }
    }
    case "partner":
      return { kind: "partner" }
    case "play": {
      const seat = nextToPlayOf(s)
      return { kind: "play", player: seat === undefined ? null : playerAt(s.seats, seat) }
    }
    case "pick":
      return { kind: "pick", player: playerAt(s.seats, leaderOf(s)) }
    case "give":
      return { kind: "give", players: s.seats.filter((id) => Object.hasOwn(s.gives, id)) }
    case "scored":
      return isOver(s) ? { kind: "over" } : { kind: "between", dealer: playerAt(s.seats, nextDealerOf(s)), clock: !!s.break }
  }
}

/** The score sheet as everybody reads it: the mission, then by seat the bets, the tricks, the Pilis of the round and the running totals. */
function publicSheet(s: State): SheetRow[] {
  const running = s.seats.map(() => 0)
  return s.sheet.map((row, index) => {
    row.pilis.forEach((value, seat) => (running[seat] = running[seat]! + value))
    return {
      round: index + 1,
      mission: row.mission === null ? null : MISSION_KEYS[row.mission]!,
      bets: [...row.bets],
      tricks: [...row.tricks],
      pilis: [...row.pilis],
      totals: [...running],
    }
  })
}

/** Whether the player in `seat` has chosen in the simultaneous step going on. */
function readyOf(s: State, id: string): boolean {
  switch (s.stage) {
    case "pass":
      return s.passes[id] !== null && s.passes[id] !== undefined
    case "partner":
      return s.partners[id] !== null && s.partners[id] !== undefined
    case "play":
      return isKind(s, "together") && s.together[id] !== null && s.together[id] !== undefined
    case "give":
      return s.gives[id] !== null && s.gives[id] !== undefined
    default:
      return false
  }
}

/**
 * What `viewer` sees of the game: their own hand (its faces hidden while a mission hides them), the other hands only where a mission shows them, the bets as they are made, the trick going on and the last trick
 * taken, the Pilis, the score sheet. Never the cards set aside, nor the order of the Mission pile, nor what another player chose in a simultaneous step before it is resolved.
 *
 * The viewer only decides `me` and which hands are shown: a spectator, or a player who is not at the table, gets the view with `me: null`.
 */
export function playerView(state: State, viewer: string | null): PlayerView {
  const s = state
  const totals = totalsOf(s)
  const tricks = tricksOf(s)
  const mine = viewer === null ? -1 : seatOf(s.seats, viewer)
  const revealed = s.stage !== "partner" && isKind(s, "partner")
  const players: PublicSeat[] = s.seats.map((id, seat) => ({
    id,
    cards: s.hands[seat]!.length,
    bet: s.bets[seat] ?? null,
    tricks: tricks[seat]!,
    pilis: totals[seat]!,
    hand: seat !== mine && seesHand(s, mine, seat) ? facesOfIds(s.ids, CATALOGUE, s.hands[seat]!) : null,
    partner: revealed ? (s.partners[id] ?? null) : null,
    ready: readyOf(s, id),
  }))
  let me: Me | null = null
  if (mine >= 0) {
    const id = s.seats[mine]!
    const sees = seesHand(s, mine, mine)
    const hand: HandCard[] = s.hands[mine]!.map((card) => ({ id: card, type: sees ? keyOf(s, card) : null }))
    const turn = waitingFor(s).includes(id)
    me = {
      id,
      hand,
      playable: s.stage === "play" && turn ? playableOf(s, mine) : [],
      bets: s.stage === "bet" && turn ? allowedBets(s, mine) : [],
      passing: s.stage === "pass" ? (s.passes[id] ?? null) : null,
      partner: isKind(s, "partner") ? (s.partners[id] ?? null) : null,
      chosen: s.stage === "play" ? (s.together[id] ?? null) : null,
      giving: s.stage === "give" ? (s.gives[id] ?? null) : null,
    }
  }
  const mission = missionOf(s)
  const last = s.trick.length === 0 ? s.taken.at(-1) : undefined
  return {
    options: { ...s.options },
    me,
    players,
    // The Pilis, the fewer the better: what the list of the players shows
    standings: s.seats.map((playerId, seat) => ({ playerId, score: totals[seat]! })),
    target: limitOf(s),
    round: s.round,
    mission: mission === null ? null : ({ key: mission.key, ...MISSIONS[mission.key] } as MissionView),
    cards: dealOf(s),
    tricks: tricksToPlay(s),
    dealer: playerAt(s.seats, s.dealer),
    leader: playerAt(s.seats, leaderOf(s)),
    look: s.look ? { seconds: s.lookClock ? lookSeconds(s) : null, shown: true } : s.dealClock ? { seconds: lookSeconds(s), shown: false } : null,
    trick: s.trick.map((play) => publicPlay(s, play)),
    lastTrick: last === undefined ? null : { plays: last.map((play) => publicPlay(s, play)), winner: playerAt(s.seats, winnerOf(s, last).seat) },
    sheet: publicSheet(s),
    phase: publicPhase(s),
    results: results(s),
  }
}
