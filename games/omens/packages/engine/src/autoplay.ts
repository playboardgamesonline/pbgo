import { seatOf } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { type Ctx, choosable, frontOf, idOf, targetsOf, worth } from "./machine"
import type { Action, State } from "./types"

/**
 * Playing for a player who is away: one move, legal and always the same for the same state. A fallback that keeps the table moving, not an opponent (there are no bots).
 * - A card to play: the highest allowed, in front of themselves. A card to show, give or discard: the lowest.
 * - The Law: higher. A card to take: the highest in play of the other team, else of anybody. A player to pick: a teammate, else the next one; with the Secret, a card is shown, so that nobody else has to answer.
 */
export function moveFor(s: State, seat: number): Action {
  const playerId = idOf(s, seat)
  const { stage } = s
  const sameTeam = (other: number) => s.teams[other] === s.teams[seat]
  const targets = targetsOf(s, seat)
  switch (stage.kind) {
    case "play":
      return { type: "play", playerId, card: choosable(s, seat).at(-1)! }
    case "betrayal-give":
    case "secret-show":
    case "exchange":
    case "luck":
      return { type: "choose", playerId, card: choosable(s, seat)[0]! }
    case "law":
      return { type: "law", playerId, side: "higher" }
    case "jealousy":
    case "wrath":
    case "betrayal": {
      const rivals = targets.filter((other) => !sameTeam(other))
      const from = rivals.length > 0 ? rivals : targets
      const target = from.reduce((best, other) => (worth(s, frontOf(s, other)!.card) > worth(s, frontOf(s, best)!.card) ? other : best))
      return { type: "take", playerId, target: idOf(s, target) }
    }
    case "secret":
      return { type: "secret", playerId, target: idOf(s, targets.find(sameTeam) ?? targets[0]!), way: "show" }
    case "absolute":
      return { type: "absolute", playerId, target: idOf(s, targets.find(sameTeam) ?? targets[0]!) }
    case "scored":
      return { type: "deal", playerId }
  }
}

export function autoPlay(ctx: Ctx, playerId: string): void {
  perform(ctx, moveFor(ctx.s, seatOf(ctx.s.seats, playerId)))
}
