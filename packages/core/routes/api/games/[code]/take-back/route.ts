import { after } from "next/server"
import type { GameRouteContext } from "../../../../../lib/binding"
import { ApiError, handle, notPlaying } from "../../../../../server/api"
import { normalizeCode, validCode } from "../../../../../server/code"
import { servedGame, updateGame } from "../../../../../server/games"
import { getPlayerId } from "../../../../../server/player"
import { markSeen } from "../../../../../server/presence"
import { rateLimit } from "../../../../../server/rate-limit"
import { hasLeft } from "../../../../../server/table-rules"
import { markTakenBack, takeBackOf } from "../../../../../server/take-back"

/**
 * Takes back the last move of the caller (`lib/take-back.ts`): the table goes back to the state from before it, as a new version, and the lines of the move leave the log. Only in a normal game, for the few seconds that follow the move, while nothing
 * was written to the table since, and once: the move that follows is final. It carries nothing, since a table has one last move. 409 `NOTHING_TO_TAKE_BACK` otherwise.
 */
export const POST = handle(async (request: Request, { game, params }: GameRouteContext) => {
  await rateLimit(game.slug, request, "action")
  const id = await getPlayerId(game.slug)
  if (!id) throw new ApiError("UNKNOWN_PLAYER", 401)
  const code = normalizeCode(params.code ?? "")
  if (!validCode(code)) throw new ApiError("INVALID_CODE")
  const move = await takeBackOf(game.slug, code, id)
  if (!move) throw new ApiError("NOTHING_TO_TAKE_BACK", 409)
  const row = await updateGame(game, code, (row) => {
    if (!row.state || row.status !== "playing") throw notPlaying(row)
    if (row.players.some((player) => player.id === id && hasLeft(player))) throw new ApiError("LEFT_GAME", 403)
    // Somebody has moved since: what they saw stays on the table
    if (row.version !== move.version) throw new ApiError("NOTHING_TO_TAKE_BACK", 409)
    return { state: move.state, log: { drop: move.version } }
  })
  await markTakenBack(game.slug, row, id)
  after(() => markSeen(game, row, id))
  return servedGame(game, row, id)
})
