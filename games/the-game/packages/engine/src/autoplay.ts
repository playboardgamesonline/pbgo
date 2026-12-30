import { perform } from "./actions"
import { type Ctx, isJump, neededOf, playableOn, topOf } from "./machine"
import { PILES, type State, valueOf } from "./types"

/** What a play costs: the numbers it skips on its pile, less than nothing for a backwards trick. A pile that somebody asked to leave alone costs more */
function costOf(state: State, seat: number, card: number, pile: number): number {
  const value = valueOf(card)
  const top = topOf(state, pile)
  const step = isJump(value, top, pile) ? -10 : Math.abs(value - top)
  const asked = state.players.some((player, i) => i !== seat && player.signals[pile] === "leave")
  return step + (asked && step > 0 ? 15 : 0)
}

/** Plays for an absent player: the smallest step there is until the turn has its cards, then the ones that cost nothing, then the end of the turn */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  if (s.phase === "start") return perform(ctx, { type: "start", playerId })
  const tops = PILES.map((_, pile) => topOf(s, pile))
  const plays = s.players[s.turn]!.hand.flatMap((card) => playableOn(card, tops).map((pile) => ({ card, pile, cost: costOf(s, s.turn, card, pile) })))
  const best = plays.reduce<(typeof plays)[number] | null>((least, play) => (least && least.cost <= play.cost ? least : play), null)
  if (best && (s.laid < neededOf(s) || best.cost <= 1)) return perform(ctx, { type: "play", playerId, card: best.card, pile: best.pile })
  perform(ctx, { type: "endTurn", playerId })
}
