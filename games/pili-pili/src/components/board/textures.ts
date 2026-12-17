"use client"

import { CATALOGUE, type CardKey, MISSION_KEYS, type MissionKey, numberOf } from "@pili-pili/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, paintFace, standIn } from "@pbgo/table"
import { use } from "react"
import { SRGBColorSpace, Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

/** The size of a card of the game in world units: the same for every card */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face and a back: the size of the pictures */
const ACROSS = 500

/** A picture of Sanity decoded, null when it cannot be loaded: the card then shows a stand-in, never a blank. */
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

type Pictures = { faces: Record<CardKey, Texture | null>; back: Texture | null; missions: Record<MissionKey, Texture | null>; missionBack: Texture | null; pili: Texture | null }

const loading = new Map<string, Promise<Pictures>>()

/** A picture painted whole over a texture, once for its address */
async function pictureOf(url: string | null, key: string): Promise<Texture | null> {
  const image = url ? await decode(url) : null
  return image ? paintFace(`${key}:${hashOf(url!)}`, CARD_SIZE, (g, width, height) => g.drawImage(image, 0, 0, width, height), ACROSS) : null
}

/** A picture kept in its own proportions, not painted to a card: the chili of a Pili, which the plates draw in a row */
async function plainOf(url: string | null): Promise<Texture | null> {
  const image = url ? await decode(url) : null
  if (!image) return null
  const texture = new Texture(image)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

/** The pictures of a catalog, loaded once for the page: the same catalog asked for again gets the promise it had. */
function load(catalog: ClientCatalog): Promise<Pictures> {
  const id = hashOf(JSON.stringify([catalog.faces, catalog.backUrl, MISSION_KEYS.map((key) => catalog.missions[key].face), catalog.missionBackUrl, catalog.piliUrl]))
  let promise = loading.get(id)
  if (!promise) {
    promise = (async () => {
      const [faces, back, missions, missionBack, pili] = await Promise.all([
        Promise.all(CATALOGUE.map(async (key) => [key, await pictureOf(catalog.faces[key], `face:${key}`)] as const)).then((entries) => Object.fromEntries(entries) as Record<CardKey, Texture | null>),
        pictureOf(catalog.backUrl, "back"),
        Promise.all(MISSION_KEYS.map(async (key) => [key, await pictureOf(catalog.missions[key].face, `mission:${key}`)] as const)).then((entries) => Object.fromEntries(entries) as Record<MissionKey, Texture | null>),
        pictureOf(catalog.missionBackUrl, "mission-back"),
        plainOf(catalog.piliUrl),
      ])
      return { faces, back, missions, missionBack, pili }
    })()
    loading.set(id, promise)
  }
  return promise
}

export type Faces = {
  /** The face of a card by its key in the engine's catalogue: its picture from Sanity, or a stand-in that prints its number (the Joker's name) in its corners and says what picture is missing */
  face: (key: CardKey) => Texture
  /** The back of the cards: the picture of the `game` document, or a stand-in */
  back: Texture
  /** The face of a Mission card by its key, or a stand-in that writes its name */
  mission: (key: MissionKey) => Texture
  /** The back of the Mission cards, what a Mission card held up to be read shows on its other side */
  missionBack: Texture
  /** One Pili, the chili the plates draw once per Pili; null while Sanity has none: the plates then write the count */
  pili: Texture | null
}

/**
 * The faces and the backs, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn. Every card Sanity does not have shows as a
 * stand-in: a numbered card with its number in its corners, so that a hand can be played before the art is uploaded, and the key of the missing picture across its middle, so that the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const pictures = use(load(catalog))
  const { words } = catalog
  return {
    face: (key) => pictures.faces[key] ?? standIn(key, CARD_SIZE, { label: missing(key), corner: numberOf(key)?.toString() ?? words.joker }),
    back: pictures.back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
    mission: (key) => pictures.missions[key] ?? standIn(`mission:${key}`, CARD_SIZE, { label: catalog.missions[key].name }),
    missionBack: pictures.missionBack ?? standIn("mission-back", CARD_SIZE, { label: missing("missionBack") }),
    pili: pictures.pili,
  }
}
