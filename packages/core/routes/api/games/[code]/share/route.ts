import type { GameRouteContext } from "../../../../../lib/binding"
import { SHARE_MAX_BYTES } from "../../../../../lib/share-page"
import { ApiError, assertSameOrigin, handle } from "../../../../../server/api"
import { readGame } from "../../../../../server/games"
import { getPlayerId } from "../../../../../server/player"
import { rateLimit } from "../../../../../server/rate-limit"
import { saveSharePicture, tableRef } from "../../../../../server/share-pictures"
import { isSeated } from "../../../../../server/table-rules"

/**
 * `POST /api/<slug>/games/<code>/share`: keeps the picture of a finished game (the body, a JPEG) for the link of a post, and answers its id, `{ id }`, whose page is `/share/<slug>/<id>`. Sent when a player presses a social network and never before.
 * Only by who sits at the table once its game is over: anybody else is told `FORBIDDEN`, whatever the table.
 */
export const POST = handle(async (request: Request, { game, params }: GameRouteContext): Promise<{ id: string }> => {
  await rateLimit(game.slug, request, "share")
  assertSameOrigin(request)
  if (!request.headers.get("content-type")?.startsWith("image/jpeg")) throw new ApiError("INVALID_REQUEST")
  const length = Number(request.headers.get("content-length"))
  if (!length || length > SHARE_MAX_BYTES) throw new ApiError("FILE_TOO_BIG", 413)
  const id = await getPlayerId(game.slug)
  const row = await readGame(game, params.code ?? "")
  if (row.status !== "over" || !isSeated(row, id) || !row.created_at) throw new ApiError("FORBIDDEN", 403)
  return { id: await saveSharePicture(game.slug, tableRef(game.slug, row.code, row.created_at), Buffer.from(await request.arrayBuffer())) }
})
