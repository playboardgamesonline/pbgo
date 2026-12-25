import { SHARE_PICTURES, type SharePictureKind } from "@pbgo/core/lib/share-page"
import { readSharePicture } from "@pbgo/core/server/share-pictures"

// The pictures of a shared game, `/share/<slug>/<id>/picture` and `/card`: read by the page and by the networks that draw the link of a post. Never indexed; kept a day at the edge, so that a picture that is deleted is soon gone.
export async function GET(_request: Request, { params }: RouteContext<"/share/[slug]/[id]/[picture]">) {
  const { slug, id, picture } = await params
  const file = Object.hasOwn(SHARE_PICTURES, picture) ? await readSharePicture(slug, id, picture as SharePictureKind) : null
  if (!file) return new Response(null, { status: 404, headers: { "X-Robots-Tag": "noindex" } })
  return new Response(new Uint8Array(file), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=86400", "X-Robots-Tag": "noindex" } })
}
