import type { WerewolfEvent } from "@the-werewolves-of-millers-hollow/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"

/**
 * How long each thing that happened keeps the table busy, in seconds: a card turned over at a death lands and is read, a mark laid on a plate (the Sheriff, the poster, a fire) is a quiet beat, the count of a vote is read. Everything else is said
 * at once. Nothing here moves anything: the announcements, the history and the end screen wait for it (`docs/engine/02-components/33-pace.md`).
 */
function beatOf(event: WerewolfEvent): number {
  switch (event.type) {
    case "death":
    case "idiot":
    case "served":
      return PACE.card + 0.4
    case "votes":
      return 1
    case "sheriff":
    case "captain":
    case "poster":
    case "fire":
    case "lodged":
    case "shot":
    case "mesmerized":
      return PACE.quiet
    default:
      return 0
  }
}

/** The pace of the last move of the log; a card turned over at a death sets out as it is told */
export function paceOfLog(lines: readonly LogLine<WerewolfEvent>[], instant = false): Pace {
  return paceOf(lines, { beat: beatOf, landing: PACE.landing, instant }, (event, cursor) => {
    if (event.type === "death" || event.type === "idiot" || event.type === "served") cursor.land()
  })
}
