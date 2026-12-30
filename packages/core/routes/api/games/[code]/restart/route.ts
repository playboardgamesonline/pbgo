import { after } from "next/server"
import type { GameRouteContext } from "../../../../../lib/binding"
import { restartOf, withoutVote } from "../../../../../lib/restart"
import { loadSettings } from "../../../../../lib/settings-server"
import { trackAfter } from "../../../../../server/analytics"
import { ApiError, handle, notPlaying, readJson } from "../../../../../server/api"
import { loadSetupData, newGame, readGame, servedGame, updateGame } from "../../../../../server/games"
import { getPlayerId } from "../../../../../server/player"
import { rateLimit } from "../../../../../server/rate-limit"
import { markGameStarted } from "../../../../../server/results"
import { isSeated, sameSeats, seatedPlayers } from "../../../../../server/table-rules"
import { readTableSettingsOf } from "../../../../../server/table-settings"
import { presentPlayers } from "../../../../../server/takeover"

/**
 * `POST /api/<slug>/games/<code>/restart`, `{ agree }`: a player asks to start the game in play again, or answers the one who asked. With the last word that is needed (`restartOf`: everybody at the table, and more than half of its players) a new game
 * is dealt to the players who are still seated, at the same table with the same settings, and the one that was played is dropped with no result. `without` names players who closed the page, for a new game that does not wait for them (one who is back before it begins is in it). `answer` marks a word that answers a vote: it does nothing when there is none any more. `agree: false` calls the vote off, whoever asked for it. A word said twice is allowed: it counts who
 * is at the table again, so that a vote is not held by a player who has gone since. Players of the table only (`UNKNOWN_PLAYER`), in a game in play that is not ranked (`RANKED_TABLE_LOCKED`), with the players the game needs (`NOT_ENOUGH_PLAYERS`).
 */
export const POST = handle(async (request: Request, { game, params }: GameRouteContext) => {
  await rateLimit(game.slug, request, "restart")
  const id = await getPlayerId(game.slug)
  const { agree, without = [], answer } = await readJson<{ agree?: unknown; without?: unknown; answer?: unknown }>(request)
  if (typeof agree !== "boolean" || !Array.isArray(without)) throw new ApiError("INVALID_REQUEST")
  // Read before the write, which cannot wait for the database: neither the options nor the settings change while a game is played
  const read = await readGame(game, params.code ?? "")
  const [{ minPlayers }, settings, data] = await Promise.all([loadSettings(game), readTableSettingsOf(game.slug, read.code), loadSetupData(game, read.options)])

  // Set by the run of the modifier that the write came from: a write lost to a concurrent request runs it again
  const outcome = { restarted: false }
  const row = await updateGame(
    game,
    read.code,
    (row) => {
      outcome.restarted = false
      if (!id || !isSeated(row, id)) throw new ApiError("UNKNOWN_PLAYER", 403)
      if (row.status !== "playing" || !row.state) throw notPlaying(row)
      if (settings.ranked) throw new ApiError("RANKED_TABLE_LOCKED", 409)
      if (!agree) return row.replay.length ? { replay: [] } : null
      // An answer that comes once the vote is over (called off, or won: the new game is there) does not open another one
      if (answer === true && !restartOf(row.players, [], row.replay).agreed.length) return null
      const now = Date.now()
      const seated = seatedPlayers(row.players)
      const present = presentPlayers(seated, { ...row.seen, [id]: new Date(now).toISOString() }, now)
      // Only a player who is away is left out, whatever the request says
      const away = seated.filter((player) => without.includes(player.id) && !present.includes(player.id)).map((player) => withoutVote(player.id))
      const said = [...away, id].filter((vote) => !row.replay.includes(vote))
      const replay = said.length ? [...row.replay, ...said] : row.replay
      const vote = restartOf(row.players, present, replay)
      const players = seated.filter((player) => !vote.without.includes(player.id))
      if (players.length < minPlayers) throw new ApiError("NOT_ENOUGH_PLAYERS")
      if (!vote.complete) return replay === row.replay ? null : { replay }
      if (!sameSeats(row.players, read.players)) throw new ApiError("CONFLICT", 409)
      outcome.restarted = true
      const host_id = players.some((player) => player.id === row.host_id) ? row.host_id : players[0]!.id
      return { ...newGame(game, { ...row, players }, settings, data, now), players, host_id }
    },
    { quiet: true },
  )
  if (outcome.restarted) {
    trackAfter("game_restarted", id, { game: game.slug, players: row.players.length })
    after(() => markGameStarted(game, row))
  }
  return servedGame(game, row, id)
})
