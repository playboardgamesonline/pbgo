import { stepOf } from "@pbgo/engine-kit"
import { after } from "next/server"
import type { GameRouteContext } from "../../../../../lib/binding"
import { trackGameFinished } from "../../../../../server/analytics"
import { ApiError, handle, notPlaying, readJson } from "../../../../../server/api"
import { playDueSafely } from "../../../../../server/deadlines"
import { servedGame, updateGame } from "../../../../../server/games"
import { getPlayerId } from "../../../../../server/player"
import { markSeen } from "../../../../../server/presence"
import { rateLimit } from "../../../../../server/rate-limit"
import { countAction, markTakenOver, recordGameResult } from "../../../../../server/results"
import { hasLeft, settleLeavers } from "../../../../../server/table-rules"

export const POST = handle(async (request: Request, { game, params }: GameRouteContext) => {
  await rateLimit(game.slug, request, "action")
  const { GAME } = game.binding
  const id = await getPlayerId(game.slug)
  if (!id) throw new ApiError("UNKNOWN_PLAYER", 401)
  // `base` is the page's, not the engine's: the version of the table that a move sent a second time was made for (`createMoveSender`)
  const { base, ...action } = await readJson<{ type?: string; base?: number }>(request)
  if (!action.type || !(GAME.clientActions as readonly string[]).includes(action.type)) throw new ApiError("INVALID_ACTION")

  // Whom the clock played for in the write of the modifier's last run (it runs again when it loses a race)
  const outcome = { playedFor: [] as string[] }
  const row = await updateGame(game, params.code ?? "", (row) => {
    if (!row.state || row.status !== "playing") throw notPlaying(row)
    // A player who left the game has no part in it any more (PLT-120)
    if (row.players.some((player) => player.id === id && hasLeft(player))) throw new ApiError("LEFT_GAME", 403)
    // The first try was played after all, or somebody moved: the player sees the table as it is instead of playing twice
    if (base !== undefined && base !== row.version) throw new ApiError("STALE_MOVE", 409)
    const now = Date.now()
    // What the clock owes the table comes first: a deadline that has passed is played before the move, which is then judged on the table as it stands. The server writes the time of the move, whatever the client sent
    const due = playDueSafely(GAME, row.state, now)
    outcome.playedFor = due.playedFor
    // A game that says what its moves did (`step`) has it written in the log of the table with the move; one that does not has nothing to write
    const moved = stepOf(GAME, due.state, { ...action, playerId: id, at: now })
    // The step that follows may be one that the game waits for from a player who left: the server plays it at once, so that the others are never kept waiting for a seat nobody is at
    const settled = settleLeavers(GAME, moved.state, row.players, now)
    const entries = [...due.events, ...moved.events, ...(settled.events ?? [])]
    return { state: settled.state, status: GAME.isOver(settled.state) ? "over" : "playing", ...(entries.length ? { log: { entries } } : {}) }
  })
  after(() => markSeen(game, row, id))
  // The players the clock played for count for no rating, as the players the others played for do
  if (outcome.playedFor.length) after(() => markTakenOver(game, row.code, outcome.playedFor))
  // The modifier only runs on a table in play, so an `over` table is the one this move has just ended. Two moves that end the game together cannot both get here: the version check lets one write through, and the other
  // finds the table over and is refused (`GAME_OVER`), so the game is written down once
  if (row.status === "over") {
    trackGameFinished(game.slug, row, id)
    // The move that ended the game is counted first: the result reads the counters of the table
    after(async () => {
      await countAction(game, row.code, id)
      await (outcome.playedFor.length ? recordGameResult(game, row, { takenOver: outcome.playedFor }) : recordGameResult(game, row))
    })
  } else {
    // The experience of a player is the actions they played themselves, one point each, counted while the game lasts and added to their profile when it is written down
    after(() => countAction(game, row.code, id))
  }
  return servedGame(game, row, id)
})
