import type { GameRouteContext } from "../../../../../lib/binding"
import { trackAfter } from "../../../../../server/analytics"
import { ApiError, handle, notPlaying } from "../../../../../server/api"
import { normalizeCode } from "../../../../../server/code"
import { servedGame } from "../../../../../server/games"
import { writePause } from "../../../../../server/pause"
import { getPlayerId } from "../../../../../server/player"
import { rateLimit } from "../../../../../server/rate-limit"
import { isSeated, seatedPlayers } from "../../../../../server/table-rules"
import { readTableSettingsOf } from "../../../../../server/table-settings"

/**
 * `POST /api/<slug>/games/<code>/pause`: a player pauses the game for the whole table (`server/pause.ts`), to take it up again later. Any player who sits at it may (`UNKNOWN_PLAYER` otherwise), in a game that is not ranked
 * (`RANKED_TABLE_LOCKED`). Pausing a game that is paused changes nothing and answers with the table. 503 `PAUSE_UNAVAILABLE` where migration 0043 is not applied.
 */
export const POST = handle(async (request: Request, { game, params }: GameRouteContext) => {
  await rateLimit(game.slug, request, "pause")
  const id = await getPlayerId(game.slug)
  const code = normalizeCode(params.code ?? "")
  const { ranked } = await readTableSettingsOf(game.slug, code)

  // Set by the run of the modifier that the write came from: a write lost to a concurrent request runs it again
  const outcome = { paused: false }
  const row = await writePause(game, code, (row) => {
    outcome.paused = false
    if (!id || !isSeated(row, id)) throw new ApiError("UNKNOWN_PLAYER", 403)
    if (row.status === "paused") return null
    if (row.status !== "playing" || !row.state) throw notPlaying(row)
    if (ranked) throw new ApiError("RANKED_TABLE_LOCKED", 409)
    outcome.paused = true
    return { status: "paused", paused_at: new Date().toISOString(), paused_by: id, takeover_votes: [] }
  })
  if (outcome.paused) trackAfter("game_paused", id, { game: game.slug, players: seatedPlayers(row.players).length, by: "player" })
  return servedGame(game, row, id)
})
