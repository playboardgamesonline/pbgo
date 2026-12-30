import { refusal } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { type Ctx, lowestOf, starAsked } from "./machine"
import { valueOf } from "./types"

/** How long a player who is played for waits for each number between the last card and theirs, and the longest they wait, in milliseconds */
const PER_NUMBER = 120
const LONGEST = 5000

/**
 * Plays for an absent player. They are ready at once and agree to a star. Among the cards they never cost the table a life: the server plays theirs when it is the lowest of the table, a moment after the last one, and lets the time
 * pass otherwise. Asked twice at the same time, as for a player who left, they play at once when it is theirs to play, and there is nothing to do else.
 */
export function autoPlay(ctx: Ctx, playerId: string, at?: number): void {
  const { s } = ctx
  if (s.phase === "focus") return perform(ctx, { type: "ready", playerId, at })
  if (starAsked(s)) return perform(ctx, { type: "star", playerId, agree: true, at })
  const player = s.players.find(({ id }) => id === playerId)!
  const card = player.hand[0]!
  const lowest = card === lowestOf(s)
  if (at !== undefined) {
    const asked = player.waitedAt === at
    const last = s.pile.at(-1)
    const patience = Math.min(LONGEST, (valueOf(card) - (last === undefined ? 0 : valueOf(last))) * PER_NUMBER)
    const due = asked || at - (s.since ?? at) >= patience
    if (asked && !lowest) throw refusal("play yet")
    if (!lowest || !due) {
      player.waitedAt = at
      s.since ??= at
      return
    }
  }
  perform(ctx, { type: "play", playerId, card, at })
}
