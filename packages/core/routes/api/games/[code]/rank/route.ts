import { getAccount } from "@pbgo/accounts/server"
import type { GameRouteContext } from "../../../../../lib/binding"
import { NO_RANK_CHANGE, type RankChange } from "../../../../../lib/rank-change"
import { handle } from "../../../../../server/api"
import { readGame } from "../../../../../server/games"
import { getPlayerId } from "../../../../../server/player"
import { readGameSeconds, readRankChange, readStartedAt } from "../../../../../server/rank-change"
import { rateLimit } from "../../../../../server/rate-limit"
import { isSeated } from "../../../../../server/table-rules"

/**
 * `GET /api/<slug>/games/<code>/rank`: what the game that has just ended at this table did to the rank points of the member who asks, for the end screen (`RankChange`). The game is written down a moment after the request that ended it, so
 * `recorded` is false until then and the screen asks again. Nothing is known of a table that is not over, nor of a visitor who does not sit at it: the answer is the same for both, so that it says
 * nothing about the table. A guest who sits at it has no account to rate and is told how long the game lasted, no more. The rating is never in it, only the points.
 */
export const GET = handle(async (request: Request, { game, params }: GameRouteContext): Promise<RankChange> => {
  await rateLimit(game.slug, request, "rank")
  const id = await getPlayerId(game.slug)
  const row = await readGame(game, params.code ?? "")
  if (row.status !== "over" || !isSeated(row, id) || !row.created_at) return NO_RANK_CHANGE
  const account = await getAccount()
  const table = { game: game.slug, tableCreatedAt: row.created_at, startedAt: await readStartedAt(game.slug, row.code) }
  const seconds = await readGameSeconds(table)
  // A guest has no points to know, only the length of the game, once it is written down
  if (!account) return seconds === undefined ? NO_RANK_CHANGE : { ...NO_RANK_CHANGE, recorded: true, seconds }
  return { ...(await readRankChange({ ...table, userId: account.id })), seconds: seconds ?? null }
})
