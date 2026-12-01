"use client"

import { CATALOGUE, type CardKey } from "@odin/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, paintFace, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD, MIDDLE } from "./layout"

/** The size of a card of the game in world units: the same for every card (the faces and the back of Sanity are 338 by 676) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face and the back: the size of the pictures */
const ACROSS = 338

/** Pixels across the mat: the size of the landscape of the rulebook (1980 by 1114) */
const MAT_ACROSS = 1980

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

type Pictures = { faces: Record<CardKey, Texture | null>; back: Texture | null; mat: Texture | null }

const loading = new Map<string, Promise<Pictures>>()

/** A picture painted whole over a texture of `size`, `across` pixels wide, once for its address */
async function pictureOf(url: string | null, key: string, size: CardSize, across: number): Promise<Texture | null> {
  const image = url ? await decode(url) : null
  return image ? paintFace(`${key}:${hashOf(url!)}`, size, (g, width, height) => g.drawImage(image, 0, 0, width, height), across) : null
}

/** The pictures of a catalog, loaded once for the page: the same catalog asked for again gets the promise it had. */
function load(catalog: ClientCatalog): Promise<Pictures> {
  const id = hashOf(JSON.stringify([catalog.faces, catalog.backUrl, catalog.matUrl]))
  let promise = loading.get(id)
  if (!promise) {
    promise = (async () => {
      const [faces, back, mat] = await Promise.all([
        Promise.all(CATALOGUE.map(async (key) => [key, await pictureOf(catalog.faces[key], `face:${key}`, CARD_SIZE, ACROSS)] as const)).then((entries) => Object.fromEntries(entries) as Record<CardKey, Texture | null>),
        pictureOf(catalog.backUrl, "back", CARD_SIZE, ACROSS),
        pictureOf(catalog.matUrl, "mat", { width: MIDDLE.mat.width, height: MIDDLE.mat.depth }, MAT_ACROSS),
      ])
      return { faces, back, mat }
    })()
    loading.set(id, promise)
  }
  return promise
}

export type Faces = {
  /** The texture of the face of a card, by its key in the engine's catalogue: its picture from Sanity, or a stand-in that says `[missing: <key>]` */
  face: (key: CardKey) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in that says `[missing: cardBack]` */
  back: Texture
  /** The mat of the middle of the table, the landscape of the `game` document: null while Sanity has none, and the mat is then its colour */
  mat: Texture | null
}

/**
 * The faces and the back of the cards and the mat, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half drawn. Every card Sanity does not have
 * shows as a stand-in with its key on it, so the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const pictures = use(load(catalog))
  return {
    face: (key) => pictures.faces[key] ?? standIn(key, CARD_SIZE, { label: missing(key) }),
    back: pictures.back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
    mat: pictures.mat,
  }
}
