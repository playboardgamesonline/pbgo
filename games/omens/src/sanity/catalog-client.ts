import "server-only"
import { CARD_KEYS, type CardKey } from "@omens/engine"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { type ClientCatalog, MISSING_CATALOG } from "../lib/catalog"
import { getCatalog } from "./catalog"

const isCard = (key: string | null | undefined): key is CardKey => key != null && (CARD_KEYS as readonly string[]).includes(key)

/** The catalog given to the board: the pictures of the game's Sanity project. One it does not have is `null` and the board shows a stand-in that names it. A card whose key is not one the engine knows is left out. */
export async function getClientCatalog({ game: module, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // Served as they are: a canvas that paints a picture must not depend on the format the image CDN would pick for the browser
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, cards } = await getCatalog(sanity)
    const faces = { ...MISSING_CATALOG.faces }
    for (const card of cards) if (isCard(card.key)) faces[card.key] = url(card.image)
    return {
      faces,
      backUrl: url(game?.cardBack),
      teams: [
        { plain: url(game?.teamStar), laurels: url(game?.teamStarLaurels) },
        { plain: url(game?.teamMoon), laurels: url(game?.teamMoonLaurels) },
        { plain: url(game?.teamDiamond), laurels: url(game?.teamDiamondLaurels) },
      ],
      motifUrl: url(game?.tableMotif),
    }
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
