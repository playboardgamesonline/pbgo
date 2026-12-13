import type { GamemasterRouteContext } from "../../../lib/binding"
import { hasEngine } from "../../../lib/binding"
import type { PublicGame } from "../../../lib/game-types"
import { requireAdmin } from "../../../server/admin"
import { ApiError, handle } from "../../../server/api"
import { watchTable } from "../../../server/watch"

/** `GET /gamemaster/api/<slug>/watch?code=<code>&seat=<player id>`: a table as the gamemaster watches it, seen from one of its seats (`server/watch.ts`). The gamemaster only; reads, never writes. */
export const GET = handle(async (request: Request, { game }: GamemasterRouteContext): Promise<PublicGame> => {
  await requireAdmin()
  if (!hasEngine(game)) throw new ApiError("GAME_NOT_FOUND", 404)
  const url = new URL(request.url)
  return watchTable(game, url.searchParams.get("code") ?? "", url.searchParams.get("seat"))
})
