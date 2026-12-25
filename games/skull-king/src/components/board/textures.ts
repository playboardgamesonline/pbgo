"use client"

import { CARD_KEYS, type CardKey, SUITS, type Suit } from "@skull-king/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, decodePicture, loadEach, paintFace, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { BID_BANDS, bandOf, CARD } from "./layout"

/** The size of a card of the game in world units: the same for every card, the bid cards included (the faces, the back and the bid cards of Sanity are 500 by 700) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face and the back: the size of the pictures */
const ACROSS = 500

/** Pixels across a pictogram of a suit: the size of the pictures (100 by 100) */
const PICTOGRAM_ACROSS = 100

/**
 * The back of the bid cards, painted on a card that stands as the cards of the deck do: the owner's picture reads crosswise (700 by 500), as it is printed across the back of a bid card, so it is laid a quarter turn round on the card, and a bid card that lies
 * face down is turned a quarter turn on the table (`BID_DOWN_YAW` of the scene), where it reads upright as in the booklet's picture (p. 6). The picture is not changed: it is drawn turned, as it is printed.
 */
async function crosswisePicture(url: string | null): Promise<Texture | null> {
  const image = await decodePicture(url)
  if (!image) return null
  return paintFace(`crosswise:${url}`, CARD_SIZE, (g, width, height) => {
    g.translate(width / 2, height / 2)
    g.rotate(Math.PI / 2)
    g.drawImage(image, -height / 2, -width / 2, height, width)
  }, ACROSS)
}

/** What the pictures of the table are loaded from: the addresses of the catalog */
type Addresses = { faces: ClientCatalog["faces"]; back: string | null; bids: ClientCatalog["bids"]; suits: Record<Suit, string | null> }

const pictures = pictureLoader(async ({ faces, back, bids, suits }: Addresses) => {
  const [facePictures, backPicture, bidLow, bidHigh, bidBack, suitPictures] = await Promise.all([
    loadEach(CARD_KEYS, (key) => cardPicture(faces[key], CARD_SIZE, ACROSS)),
    cardPicture(back, CARD_SIZE, ACROSS),
    cardPicture(bids.low, CARD_SIZE, ACROSS),
    cardPicture(bids.high, CARD_SIZE, ACROSS),
    crosswisePicture(bids.back),
    loadEach(SUITS, (suit) => cardPicture(suits[suit], { width: 1, height: 1 }, PICTOGRAM_ACROSS)),
  ])
  return { faces: facePictures, back: backPicture, bidLow, bidHigh, bidBack, suits: suitPictures }
})

/**
 * What a bid card shows while its picture is missing: the kit's stand-in, `[missing: <key>]` across its top, and the numbers it prints in their bands, so that a table whose pictures are not published yet can still be bid on. The numbers are those the owner's
 * face prints, where it prints them (`BID_BANDS`); nothing else of the face is drawn.
 */
function bidStandIn(key: "bidCardLow" | "bidCardHigh", first: number): Texture {
  return paintFace(`stand-in:${key}`, CARD_SIZE, (g, width, height) => {
    const base = standIn(key, CARD_SIZE, { label: missing(key) }).image as HTMLCanvasElement
    g.drawImage(base, 0, 0, width, height)
    g.fillStyle = "rgba(0,0,0,0.6)"
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.font = `700 ${Math.round(height * 0.1)}px system-ui, sans-serif`
    for (let i = 0; i < BID_BANDS.count; i++) g.fillText(String(first + i), width / 2, height * (0.5 + bandOf(i, 1).z))
  }, ACROSS)
}

export type Faces = {
  /** The texture of the face of a card, by its key in the engine's catalogue: its picture from Sanity, or a stand-in that says `[missing: <key>]` */
  face: (key: CardKey) => Texture
  /** The back of the 70 cards of the deck: the picture of the `game` document, or a stand-in that says `[missing: cardBack]` */
  back: Texture
  /** The faces of the bid cards, the one that prints 0 to 4 and the one that prints 5 to 9, and their back, laid crosswise: the pictures of the `game` document, or stand-ins */
  bidLow: Texture
  bidHigh: Texture
  bidBack: Texture
  /** The pictogram of a suit, the disc of its colour, or `null` while Sanity has none: the lead suit is then not shown on the table, the ticker says it */
  suit: (key: Suit) => Texture | null
}

/**
 * The faces and the backs of the cards, the bid cards and the pictograms of the suits, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half
 * drawn. Every card Sanity does not have shows as a stand-in with its key on it, so the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const suits = Object.fromEntries(SUITS.map((suit) => [suit, catalog.suits[suit].pictogram])) as Addresses["suits"]
  const loaded = use(pictures({ faces: catalog.faces, back: catalog.backUrl, bids: catalog.bids, suits }))
  return {
    face: (key) => loaded.faces[key] ?? standIn(key, CARD_SIZE, { label: missing(key) }),
    back: loaded.back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
    bidLow: loaded.bidLow ?? bidStandIn("bidCardLow", 0),
    bidHigh: loaded.bidHigh ?? bidStandIn("bidCardHigh", 5),
    bidBack: loaded.bidBack ?? standIn("bid-back", CARD_SIZE, { label: missing("bidCardBack") }),
    suit: (key) => loaded.suits[key],
  }
}
