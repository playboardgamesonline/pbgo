import "server-only"
import { CATALOGUE, type CardId } from "@schadenfreude/engine"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { translate } from "@pbgo/core/lib/i18n"
import { missing } from "@pbgo/core/lib/missing"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { defineQuery } from "next-sanity"
import { type ClientCatalog, MISSING_CATALOG, type Pictures } from "../lib/catalog"
import { type Words, WORD_KEYS } from "../lib/words"

type Localized = Parameters<typeof translate<string>>[0]
type Image = SanityImageSource | null

type CatalogResult = {
  game: { cardBack: Image; scoreTrack: Image; markerArcher: Image; markerWitch: Image; markerKnight: Image; markerQueen: Image; markerViking: Image; aidArcher: Image; aidWitch: Image; aidKnight: Image; aidQueen: Image; aidViking: Image; motif: Image } | null
  texts: Record<string, unknown> | null
  cards: { category: string | null; value: number | null; image: Image }[]
}

const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, scoreTrack, markerArcher, markerWitch, markerKnight, markerQueen, markerViking, aidArcher, aidWitch, aidKnight, aidQueen, aidViking, motif },
  "texts": *[_id == "texts"][0],
  "cards": *[_type == "card"]{ category, value, image }
}`)

/** The pictures and the words of the board from the game's Sanity project, cached a minute. With no project, or when it cannot be read, the board says what is missing */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // Served as they are: a canvas reads the pictures, which must not depend on what the browser accepts
  const url = (source: Image | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, texts, cards } = await sanity.fetch<CatalogResult>(CATALOG_QUERY, {}, { next: { revalidate: 60, tags: ["schadenfreude:catalog"] } })
    const found = new Map(cards.map((card) => [`${card.category}:${card.value}`, card.image]))
    const pictures: Pictures = {
      faces: Object.fromEntries(CATALOGUE.map(({ id }) => [id, url(found.get(id))])) as Record<CardId, string | null>,
      back: url(game?.cardBack),
      track: url(game?.scoreTrack),
      markers: { archer: url(game?.markerArcher), witch: url(game?.markerWitch), knight: url(game?.markerKnight), queen: url(game?.markerQueen), viking: url(game?.markerViking) },
      aids: { archer: url(game?.aidArcher), witch: url(game?.aidWitch), knight: url(game?.aidKnight), queen: url(game?.aidQueen), viking: url(game?.aidViking) },
      motif: url(game?.motif),
    }
    const words = Object.fromEntries(WORD_KEYS.map((key) => [key, translate<string>(texts?.[key] as Localized, locale)?.trim() || missing(key)])) as Words
    return { pictures, words }
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
