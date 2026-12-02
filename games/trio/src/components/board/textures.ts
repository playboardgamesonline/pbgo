"use client"

import { type CardNumber, NUMBERS } from "@trio/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, paintFace, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

/** The size of a card of the game in world units: the same for every card (the faces and the back of Sanity are 378 by 591, the black border of the printed card included) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face and the back: the width of the pictures */
const ACROSS = 378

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

type Pictures = { faces: Record<CardNumber, Texture | null>; back: Texture | null }

const loading = new Map<string, Promise<Pictures>>()

/** A picture painted whole over a card's texture, once for its address */
async function pictureOf(url: string | null, key: string): Promise<Texture | null> {
  const image = url ? await decode(url) : null
  return image ? paintFace(`${key}:${hashOf(url!)}`, CARD_SIZE, (g, width, height) => g.drawImage(image, 0, 0, width, height), ACROSS) : null
}

/** The pictures of a catalog, loaded once for the page: the same catalog asked for again gets the promise it had. */
function load(catalog: ClientCatalog): Promise<Pictures> {
  const id = hashOf(JSON.stringify([catalog.faces, catalog.backUrl]))
  let promise = loading.get(id)
  if (!promise) {
    promise = (async () => {
      const [faces, back] = await Promise.all([
        Promise.all(NUMBERS.map(async (number) => [number, await pictureOf(catalog.faces[number], `face:${number}`)] as const)).then((entries) => Object.fromEntries(entries) as Record<CardNumber, Texture | null>),
        pictureOf(catalog.backUrl, "back"),
      ])
      return { faces, back }
    })()
    loading.set(id, promise)
  }
  return promise
}

export type Faces = {
  /** The texture of the face of a number, the same for its three copies: its picture from Sanity, or a stand-in that says `[missing: card-<n>]` */
  face: (number: CardNumber) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in that says `[missing: cardBack]` */
  back: Texture
}

/**
 * The faces and the back of the cards, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half drawn. Every picture Sanity does not have
 * shows as a stand-in with its key on it, so the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const pictures = use(load(catalog))
  return {
    face: (number) => pictures.faces[number] ?? standIn(`card-${number}`, CARD_SIZE, { label: missing(`card-${number}`) }),
    back: pictures.back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
  }
}
