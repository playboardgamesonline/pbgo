"use client"

import { CARD_KEYS, type CardKey, SUITS, type Suit } from "@skull-king/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, paintFace, standIn } from "@pbgo/table"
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

/** A picture of Sanity decoded, null when it cannot be loaded: the card then shows a stand-in with the key of what is missing, never a blank. */
async function decode(url: string): Promise<HTMLImageElement | null> {
  try {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.src = url
    await image.decode()
    return image
  } catch (error) {
    console.error(`[textures] ${url} could not be loaded`, error)
    return null
  }
}

/** A number for a text, the same on every client: a hash of its characters (to key a texture by everything its picture depends on) */
const hashOf = (text: string) => {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

type Pictures = {
  faces: Record<CardKey, Texture | null>
  back: Texture | null
  bidLow: Texture | null
  bidHigh: Texture | null
  bidBack: Texture | null
  suits: Record<Suit, Texture | null>
}

const loading = new Map<string, Promise<Pictures>>()

/** A picture painted whole over a texture of `size`, `across` pixels wide, once for its address */
async function pictureOf(url: string | null, key: string, size: CardSize, across: number): Promise<Texture | null> {
  const image = url ? await decode(url) : null
  return image ? paintFace(`${key}:${hashOf(url!)}`, size, (g, width, height) => g.drawImage(image, 0, 0, width, height), across) : null
}

/**
 * The back of the bid cards, painted on a card that stands as the cards of the deck do: the owner's picture reads crosswise (700 by 500), as it is printed across the back of a bid card, so it is laid a quarter turn round on the card, and a bid card that lies
 * face down is turned a quarter turn on the table (`BID_DOWN_YAW` of the scene), where it reads upright as in the booklet's picture (p. 6). The picture is not changed: it is drawn turned, as it is printed.
 */
async function crosswiseOf(url: string | null, key: string): Promise<Texture | null> {
  const image = url ? await decode(url) : null
  if (!image) return null
  return paintFace(`${key}:${hashOf(url!)}`, CARD_SIZE, (g, width, height) => {
    g.translate(width / 2, height / 2)
    g.rotate(Math.PI / 2)
    g.drawImage(image, -height / 2, -width / 2, height, width)
  }, ACROSS)
}

/** The pictures of a catalog, loaded once for the page: the same catalog asked for again gets the promise it had. */
function load(catalog: ClientCatalog): Promise<Pictures> {
  const id = hashOf(JSON.stringify([catalog.faces, catalog.backUrl, catalog.bids, SUITS.map((suit) => catalog.suits[suit].pictogram)]))
  let promise = loading.get(id)
  if (!promise) {
    promise = (async () => {
      const [faces, back, bidLow, bidHigh, bidBack, suits] = await Promise.all([
        Promise.all(CARD_KEYS.map(async (key) => [key, await pictureOf(catalog.faces[key], `face:${key}`, CARD_SIZE, ACROSS)] as const)).then((entries) => Object.fromEntries(entries) as Record<CardKey, Texture | null>),
        pictureOf(catalog.backUrl, "back", CARD_SIZE, ACROSS),
        pictureOf(catalog.bids.low, "bid-low", CARD_SIZE, ACROSS),
        pictureOf(catalog.bids.high, "bid-high", CARD_SIZE, ACROSS),
        crosswiseOf(catalog.bids.back, "bid-back"),
        Promise.all(SUITS.map(async (suit) => [suit, await pictureOf(catalog.suits[suit].pictogram, `suit:${suit}`, { width: 1, height: 1 }, PICTOGRAM_ACROSS)] as const)).then((entries) => Object.fromEntries(entries) as Record<Suit, Texture | null>),
      ])
      return { faces, back, bidLow, bidHigh, bidBack, suits }
    })()
    loading.set(id, promise)
  }
  return promise
}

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
  const pictures = use(load(catalog))
  return {
    face: (key) => pictures.faces[key] ?? standIn(key, CARD_SIZE, { label: missing(key) }),
    back: pictures.back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
    bidLow: pictures.bidLow ?? bidStandIn("bidCardLow", 0),
    bidHigh: pictures.bidHigh ?? bidStandIn("bidCardHigh", 5),
    bidBack: pictures.bidBack ?? standIn("bid-back", CARD_SIZE, { label: missing("bidCardBack") }),
    suit: (key) => pictures.suits[key],
  }
}
