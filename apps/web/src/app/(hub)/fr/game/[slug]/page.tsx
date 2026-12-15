import type { Metadata } from "next"
import { gameMetadata } from "@pbgo/catalog/seo"
import { GamePageView } from "@/components/game-page-view"
import { getGamePage } from "@/lib/game-page"
import { SHARE_IMAGE } from "@/lib/share-image"
import { SITE_NAME, SITE_URL } from "@/site"

// The French page of a game, `/fr/game/<slug>`: the page of `/game/<slug>` for the searches made in French ("jouer à Skyjo en ligne"). Its title, heading, description, figures and last line are French, the
// description being the French one of its game in the Studio; the navbar and the footer are French too (`CHROME_TEXTS`), the rest of the hub (the buttons, the tables) is English until the language pass. It is indexed when the game has a French description,
// and names the English page as its alternate (`hreflang`); a game with no French text has the page all the same, `noindex` and canonical to the English one (`@pbgo/catalog/seo`, docs/catalog.md).

export async function generateMetadata({ params }: PageProps<"/fr/game/[slug]">): Promise<Metadata> {
  const game = await getGamePage((await params).slug, "fr")
  if (!game) return {}
  return gameMetadata(game.seo, { url: SITE_URL, name: SITE_NAME, image: SHARE_IMAGE })
}

export default async function FrenchGameDescription({ params }: PageProps<"/fr/game/[slug]">) {
  return <GamePageView slug={(await params).slug} locale="fr" />
}
