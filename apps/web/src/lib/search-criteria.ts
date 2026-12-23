import type { QueueCriteria, QueueMode } from "@pbgo/ui/queue"
import type { Pace } from "@pbgo/ui/tables"

/** What a visitor sets for the tables of one game that a search looks for: how fast they are played, the expansions they are played with and the most players at one (none set is the game's most: any size). */
export type SearchSettings = { pace: Pace; expansions: readonly string[]; maxPlayers?: number }

/** What every search asks unless the visitor says otherwise: the usual speed, no expansion and no limit. */
export const USUAL_SEARCH: SearchSettings = { pace: "normal", expansions: [] }

/** What goes with the search, or nothing when it is the usual: a speed other than the usual one (never in a ranked search, which is played at it), the expansions, and a limit on the players that is under the game's most. */
export function criteriaOf(mode: QueueMode, { pace, expansions, maxPlayers }: SearchSettings, range: { max: number }): QueueCriteria | undefined {
  const criteria: QueueCriteria = {
    ...(mode === "normal" && pace !== USUAL_SEARCH.pace ? { pace } : {}),
    ...(expansions.length > 0 ? { expansions: [...expansions] } : {}),
    ...(maxPlayers !== undefined && maxPlayers < range.max ? { maxPlayers } : {}),
  }
  return Object.keys(criteria).length > 0 ? criteria : undefined
}
