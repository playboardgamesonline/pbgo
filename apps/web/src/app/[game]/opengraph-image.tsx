import { gameTitleIn } from "@pbgo/core/lib/game-name"
import { siteTitle } from "@pbgo/core/lib/settings"
import { SHARE_IMAGE_ID } from "@pbgo/core/lib/site-url"
import { renderShareImage } from "@pbgo/core/metadata/images"
import { LINK_PREVIEW } from "@pbgo/core/server/link-preview"
import { getGame } from "@pbgo/games"
import { gamePreview } from "@/lib/game-preview"

// Share image: uploaded in the admin (Identity), else the game's cover with the site's logo, as its page on the hub has it, else, for a game with no cover, composed from its skin (Visual).
// A fixed id, so its URL is known (`shareImagePath` of @pbgo/core: JSON-LD, admin).
export const revalidate = 300

export async function generateImageMetadata({ params }: { params: { game: string } }) {
  const game = await getGame(params.game)
  return game ? [{ id: SHARE_IMAGE_ID, size: LINK_PREVIEW, alt: siteTitle(gameTitleIn(game, game.binding.NAME, "en")), contentType: "image/jpeg" }] : []
}

export default async function OpengraphImage({ params }: { params: Promise<{ game: string }>; id: Promise<string> }) {
  const game = await getGame((await params).game)
  return game ? renderShareImage(game, () => gamePreview(game.slug)) : new Response(null, { status: 404 })
}
