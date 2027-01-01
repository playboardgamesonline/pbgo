import "server-only"
import { CARD_KEYS, type CardKey } from "@omens/engine"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { translate } from "@pbgo/core/lib/i18n"
import { missing } from "@pbgo/core/lib/missing"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { type ClientCatalog, MISSING_CATALOG } from "../lib/catalog"
import { type Vocabulary, WORD_FIELDS } from "../lib/words"
import { getCatalog } from "./catalog"

const isCard = (key: string | null | undefined): key is CardKey => key != null && (CARD_KEYS as readonly string[]).includes(key)

/** The catalog given to the board: the pictures and the words of the game's Sanity project. A picture it does not have is `null` and the board shows a stand-in that names it. A card whose key is not one the engine knows is left out. */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // Served as they are: a canvas that paints a picture must not depend on the format the image CDN would pick for the browser
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, texts, cards } = await getCatalog(sanity)
    const faces = { ...MISSING_CATALOG.faces }
    const named = { ...MISSING_CATALOG.words.cards }
    for (const card of cards) {
      if (!isCard(card.key)) continue
      faces[card.key] = url(card.image)
      const { name, text } = named[card.key]
      named[card.key] = { name: translate(card.name, locale)?.trim() || name, text: translate(card.effect, locale)?.trim() || text }
    }
    const vocabulary = Object.fromEntries(WORD_FIELDS.map((field) => [field, translate(texts?.[field], locale)?.trim() || missing(field)])) as Vocabulary
    return {
      faces,
      backUrl: url(game?.cardBack),
      teams: [
        { plain: url(game?.teamStarCard), laurels: url(game?.teamStarCardLaurels), mark: url(game?.teamStar) },
        { plain: url(game?.teamMoonCard), laurels: url(game?.teamMoonCardLaurels), mark: url(game?.teamMoon) },
        { plain: url(game?.teamDiamondCard), laurels: url(game?.teamDiamondCardLaurels), mark: url(game?.teamDiamond) },
      ],
      motifUrl: url(game?.tableMotif),
      words: { ...vocabulary, cards: named },
    }
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
