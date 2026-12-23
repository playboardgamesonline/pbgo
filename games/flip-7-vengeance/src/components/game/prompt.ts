import type { PlayerView } from "@flip-7-vengeance/engine"
import { cardName, isZero } from "../../lib/cards"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"

/** The player the game waits for now, the one the ticker names: the player of the turn, or the player who holds a card and chooses where it goes. Nobody between two rounds (the ticker says who deals) and once the game is over */
export const turnOf = (phase: PlayerView["phase"]): string | null => (phase.kind === "between" || phase.kind === "over" ? null : phase.player)

/** The key of The Zero in the engine's catalogue, whose name says why the viewer must hit */
const ZERO = "zero"

/**
 * What the viewer has to do now, one sentence of the game's words for the ticker (the table writes none), or null while they have nothing to do or the table says it already (the draw pile and Stay on their turn). Where the card they hold goes,
 * the card a Steal takes (a Steal they hold and can use included), the two cards of a Swap (the second once the first is picked) and the card of a Discard; on their turn, why they may not stay when it is The Zero (an empty line says it by itself).
 */
export function promptOf(view: PlayerView, { words, names }: Pick<ClientCatalog, "words" | "names">, swapFirst: number | null): string | null {
  const phase = view.phase
  if (phase.kind === "over" || phase.kind === "between" || phase.player !== view.me) return null
  switch (phase.kind) {
    case "turn": {
      if (phase.canStay) return null
      const line = view.players.find((player) => player.id === view.me)?.cards ?? []
      return line.some((card) => isZero(card.type)) ? fill(words.promptMustHit, { card: cardName(ZERO, names) }) : null
    }
    case "target":
      // a Steal the viewer can use themselves asks for the card, as one that was played on them
      return phase.cards.length > 0 ? words.promptSteal : fill(words.targetCard, { card: cardName(phase.card.type, names) })
    case "steal":
      return words.promptSteal
    case "discard":
      return words.promptDiscard
    case "swap": {
      const first = swapFirst === null ? undefined : view.players.flatMap((player) => player.cards).find((card) => card.id === swapFirst)
      return first ? fill(words.promptSwapSecond, { card: cardName(first.type, names) }) : words.promptSwap
    }
  }
}
