import { isBggId } from "../../../../lib/game-wishes"
import { ApiError, handle } from "../../../../server/api"
import { BggUnavailable, bggPicture, searchBgg } from "../../../../server/bgg"
import { rateLimit } from "../../../../server/rate-limit"

/** The games of the platform by their id at BoardGameGeek. The app hands it in (`catalogBggIds` of `@pbgo/catalog/server`): core cannot read the hub's catalog, which depends on core. */
export type KnownGames = () => Promise<ReadonlySet<number>>

/**
 * `GET /api/hub/bgg?q=<the words>`: the games of BoardGameGeek that the words find and the platform does not have, `{ "games": BggGame[] }`, four at most, the best known first. Our server asks (`server/bgg.ts`), so a browser never talks to BoardGameGeek. It needs no
 * session: a good answer is kept a day at the edge, and one that is not good never is. 503 `BGG_UNAVAILABLE` when BoardGameGeek cannot answer or there is no key: the search then shows what the platform has, as before. Rate limited per IP.
 */
export const getBggGames = (known: KnownGames) => {
  const answer = handle(async (request: Request) => {
    await rateLimit(null, request, "bggSearch")
    try {
      return { games: await searchBgg(new URL(request.url).searchParams.get("q") ?? "", await known()) }
    } catch (error) {
      if (!(error instanceof BggUnavailable)) throw error
      console.error("The search of BoardGameGeek is not available:", error.message)
      throw new ApiError("BGG_UNAVAILABLE", 503)
    }
  })
  return async (request: Request): Promise<Response> => {
    const response = await answer(request)
    if (response.ok) response.headers.set("Cache-Control", "public, max-age=600, s-maxage=86400")
    return response
  }
}

/** `GET /api/hub/bgg/<id>/picture`: the small picture of a game of BoardGameGeek, through our server, kept a month at the edge. 404 when there is none. Rate limited per IP. */
export async function getBggPicture(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const refused = await handle(async () => {
    await rateLimit(null, request, "bggPicture")
    return { ok: true }
  })()
  if (!refused.ok) return refused
  const id = Number((await params).id)
  const picture = isBggId(id) ? await bggPicture(id).catch(() => null) : null
  if (!picture) return new Response(null, { status: 404 })
  return new Response(picture.body, { headers: { "Content-Type": picture.type, "Cache-Control": "public, max-age=86400, s-maxage=2592000", "X-Content-Type-Options": "nosniff" } })
}
