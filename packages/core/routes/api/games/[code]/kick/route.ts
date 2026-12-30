import type { GameRouteContext } from "../../../../../lib/binding"
import { loadSettings } from "../../../../../lib/settings-server"
import { trackAnonymously } from "../../../../../server/analytics"
import { ApiError, handle, readJson } from "../../../../../server/api"
import { deleteEmptyTable, loadSetupData, newGame, readGame, servedGame, updateGame } from "../../../../../server/games"
import { getPlayerId } from "../../../../../server/player"
import { rateLimit } from "../../../../../server/rate-limit"
import { expirePatch, kickPatch, readyExpired, startingPatch } from "../../../../../server/ready"
import { readTableSettingsOf } from "../../../../../server/table-settings"

/**
 * `POST /api/<slug>/games/<code>/kick`, `{ playerId }`: the host removes a player from a table in its ready check, from the row of that player on the start screen. The check goes on without them, on a game set up again for the seats that stay and with the whole time, so that
 * one player who does not answer does not hold the others; with fewer players than the game needs (two at the least) it is over, as when a player leaves it (`kickPatch`). The host only (`HOST_ONLY`), never themselves (`INVALID_TARGET`: they cancel, with the leave route), and
 * not at a ranked table (`RANKED_TABLE_LOCKED`), whose host has no say in who plays. A player who is no longer at the table changes nothing. The player who is removed reads a table they do not sit at, and their page says so (`checkEnd`).
 */
export const POST = handle(async (request: Request, { game, params }: GameRouteContext) => {
  await rateLimit(game.slug, request, "kick")
  const id = await getPlayerId(game.slug)
  const { playerId } = await readJson<{ playerId?: unknown }>(request)
  if (typeof playerId !== "string") throw new ApiError("INVALID_REQUEST")
  // Read before the write, which cannot wait for the database: the options of a table do not change while it is starting
  const read = await readGame(game, params.code ?? "")
  const [{ minPlayers }, kept, data] = await Promise.all([loadSettings(game), readTableSettingsOf(game.slug, read.code), loadSetupData(game, read.options)])

  // Set by the run of the modifier that the write came from: a write lost to a concurrent request runs it again
  const outcome = { changed: false }
  const row = await updateGame(game, read.code, (row) => {
    outcome.changed = false
    if (!id || row.host_id !== id) throw new ApiError("HOST_ONLY", 403)
    if (row.status !== "starting") throw new ApiError(row.status === "lobby" ? "GAME_NOT_STARTED" : "GAME_IN_PROGRESS", 409)
    if (playerId === id) throw new ApiError("INVALID_TARGET")
    if (kept.ranked) throw new ApiError("RANKED_TABLE_LOCKED", 409)
    const now = Date.now()
    const patch = readyExpired(row, now)
      ? expirePatch(row)
      : kickPatch(row, playerId, { least: Math.max(minPlayers, 2), party: kept.party === true, setUp: (players) => startingPatch(newGame(game, { ...row, players }, kept, data, now), now) })
    outcome.changed = patch !== null
    return patch
  })
  if (outcome.changed && (await deleteEmptyTable(game, row))) trackAnonymously("table_deleted", { game: game.slug, reason: "ready_check_left" })
  return servedGame(game, row, id)
})
