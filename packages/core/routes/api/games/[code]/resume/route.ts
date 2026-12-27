import { shiftTimers } from "@pbgo/engine-kit"
import { after } from "next/server"
import type { GameRouteContext } from "../../../../../lib/binding"
import { trackAfter, trackGameFinished } from "../../../../../server/analytics"
import { ApiError, handle, notPlaying } from "../../../../../server/api"
import { normalizeCode } from "../../../../../server/code"
import { readPause, servedGame, updateGame } from "../../../../../server/games"
import { resumeOf } from "../../../../../server/pause"
import { getPlayerId } from "../../../../../server/player"
import { markSeen } from "../../../../../server/presence"
import { rateLimit } from "../../../../../server/rate-limit"
import { markTakenOver, recordGameResult } from "../../../../../server/results"
import { isSeated, settleLeavers } from "../../../../../server/table-rules"
import { busySeats } from "../../../../../server/tables"

/**
 * `POST /api/<slug>/games/<code>/resume`: a player takes a paused game up again for the whole table (`server/pause.ts`), once the others are back at it: all of them, or more than half (`PLAYERS_MISSING` otherwise). A player is back while their
 * page of the table is open. Like the start of a table it does not happen while one of those who are back is in a game somewhere else (`PLAYER_BUSY`). The clocks of the game have as much time left as when it stopped, and the steps it waits for
 * from players who left during the pause are played by the server, as when they leave a game in play. Resuming a game that is in play changes nothing and answers with the table: two players may press at once.
 */
export const POST = handle(async (request: Request, { game, params }: GameRouteContext) => {
  await rateLimit(game.slug, request, "pause")
  const { GAME } = game.binding
  const id = await getPlayerId(game.slug)
  const code = normalizeCode(params.code ?? "")
  const [pause, busy] = await Promise.all([readPause(game.slug, code), busySeats(game, code)])

  // Set by the run of the modifier that the write came from: a write lost to a concurrent request runs it again
  const outcome = { resumed: false, ended: false, played: [] as string[], seated: 0, absent: 0, pausedMs: 0 }
  const row = await updateGame(game, code, (row) => {
    Object.assign(outcome, { resumed: false, ended: false, played: [] })
    if (!id || !isSeated(row, id)) throw new ApiError("UNKNOWN_PLAYER", 403)
    if (row.status === "playing") return null
    if (row.status !== "paused" || !row.state) throw notPlaying(row)
    const now = Date.now()
    const { state: back, present, seated } = resumeOf(row, id, now)
    if (back === "waiting") throw new ApiError("PLAYERS_MISSING", 409)
    if (busy.some((seat) => present.includes(seat))) throw new ApiError("PLAYER_BUSY", 409)
    const pausedMs = pause ? Math.max(0, now - Date.parse(pause.paused_at)) : 0
    const settled = settleLeavers(GAME, shiftTimers(row.state, pausedMs), row.players, now)
    const ended = GAME.isOver(settled.state)
    Object.assign(outcome, { resumed: true, ended, played: settled.played, seated, absent: seated - present.length, pausedMs })
    return { status: ended ? "over" : "playing", state: settled.state, takeover_votes: [], ...(settled.events?.length ? { log: { entries: settled.events } } : {}) }
  })

  if (outcome.resumed) {
    trackAfter("game_resumed", id, { game: game.slug, players: outcome.seated, absent: outcome.absent, paused_hours: Math.round(outcome.pausedMs / 3_600_000) })
    if (outcome.ended) trackGameFinished(game.slug, row, id!)
    after(async () => {
      await markSeen(game, row, id)
      await markTakenOver(game, row.code, outcome.played)
      if (outcome.ended) await recordGameResult(game, row, { takenOver: outcome.played })
    })
  }
  return servedGame(game, row, id)
})
