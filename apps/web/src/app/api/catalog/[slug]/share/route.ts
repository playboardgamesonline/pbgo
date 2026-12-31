import { gamePreview } from "@/lib/game-preview"

// The picture that a link to a game's page unfurls with (`gameMetadata` of `@pbgo/catalog/seo`): its cover with the site's logo. The address that the page gives holds the name of the cover's file, so a new cover is a new address and the picture can be kept for long.
export async function GET(_request: Request, { params }: RouteContext<"/api/catalog/[slug]/share">) {
  const picture = await gamePreview((await params).slug)
  if (!picture) return new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=60" } })
  return new Response(new Uint8Array(picture), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, s-maxage=2592000" } })
}
