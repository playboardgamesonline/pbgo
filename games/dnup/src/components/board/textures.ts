"use client"

import type { CardKey } from "@dnup/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, faceResolution, standIn } from "@pbgo/table"
import { use } from "react"
import { CanvasTexture, SRGBColorSpace, type Texture } from "three"
import { ACTION_FIELDS, ACTIONS, type ActionKey, CARD_KEYS, type ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

/** Width and height of a card in world units: the same for every card of the game (the faces and the back of Sanity are 192 by 296) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face. The faces are SVG files that hold a picture of 192 by 296, drawn at twice that, so that a card is as sharp as its picture on a big screen and costs no more memory than it needs */
const ACROSS = 384

/** The proportions of a pictogram of an action, the owner's files: 152 by 65 */
export const ACTION_ASPECT = 152 / 65

/** A picture of Sanity decoded, null when it cannot be loaded: the table then shows a stand-in with the key of what is missing, never a blank. */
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

/** A texture of the colours of a canvas */
function textureOf(canvas: HTMLCanvasElement): Texture {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** A card's picture painted at the size of a face: the picture over the whole rectangle (the card's shape cuts the corners, which the owner's files leave transparent), as the sheet draws the card, its top value at the top */
async function paintCard(url: string): Promise<Texture | null> {
  const image = await decode(url)
  if (!image) return null
  const { width, height } = faceResolution(CARD_SIZE, ACROSS)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  canvas.getContext("2d")!.drawImage(image, 0, 0, width, height)
  return textureOf(canvas)
}

/** A picture that is no card, painted at its own proportions with nothing behind it: a pictogram of an action, the mat. `aspect` is its width over its height */
export type FlatPicture = { texture: Texture; aspect: number }

/** A flat picture of Sanity at its own proportions, `across` pixels wide at the most (an SVG, which has no pixels of its own, at `across`), null when it cannot be loaded */
async function paintFlat(url: string, across: number): Promise<FlatPicture | null> {
  const image = await decode(url)
  if (!image || image.naturalWidth <= 0 || image.naturalHeight <= 0) return null
  const aspect = image.naturalWidth / image.naturalHeight
  const canvas = document.createElement("canvas")
  canvas.width = url.split("?")[0]!.endsWith(".svg") ? across : Math.min(across, image.naturalWidth)
  canvas.height = Math.round(canvas.width / aspect)
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return { texture: textureOf(canvas), aspect }
}

type Pictures = { faces: Partial<Record<CardKey, Texture | null>>; back: Texture | null; mat: FlatPicture | null; actions: Partial<Record<ActionKey, FlatPicture | null>> }

const loading = new Map<string, Promise<Pictures>>()

/** The pictures of a catalog, loaded once for the page: the same catalog asked for again gets the promise it had. */
function load({ faces, backUrl, matUrl, actions }: ClientCatalog): Promise<Pictures> {
  const key = JSON.stringify([faces, backUrl, matUrl, actions])
  let promise = loading.get(key)
  if (!promise) {
    promise = (async () => {
      const [cardFaces, back, mat, pictograms] = await Promise.all([
        Promise.all(CARD_KEYS.map(async (card) => [card, faces[card] ? await paintCard(faces[card]) : null] as const)),
        backUrl ? paintCard(backUrl) : null,
        // the mat is seen whole and big: its picture is kept at a size a big screen shows sharp
        matUrl ? paintFlat(matUrl, 2400) : null,
        Promise.all(ACTIONS.map(async (action) => [action, actions[action] ? await paintFlat(actions[action], 456) : null] as const)),
      ])
      return { faces: Object.fromEntries(cardFaces), back, mat, actions: Object.fromEntries(pictograms) }
    })()
    loading.set(key, promise)
  }
  return promise
}

export type Faces = {
  /** The face of a card, by its key in the engine's catalogue: its picture from Sanity, drawn as the sheet draws it (a card held the other way up is turned by its pose), or a stand-in that says `[missing: cards.<key>.image]` */
  face: (key: CardKey) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in that says `[missing: game.cardBack]` */
  back: Texture
  /** The pictogram of each action, A to D: the picture of the `game` document, or a stand-in of its proportions that says `[missing: game.<field>]` */
  action: (key: ActionKey) => FlatPicture
  /** The mat, null while the `game` document has none: a plain mat of the settings' colours is laid then */
  mat: FlatPicture | null
}

/**
 * The faces and the back of the cards, the pictograms of the actions and the mat, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half
 * drawn. Every picture Sanity does not have shows as a stand-in with its key on it, so the gap stays in sight; the game reads what is published, so a picture that is still a draft is missing too.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const pictures = use(load(catalog))
  return {
    face: (key) => pictures.faces[key] ?? standIn(`card-${key}`, CARD_SIZE, { label: missing(`cards.${key}.image`) }),
    back: pictures.back ?? standIn("card-back", CARD_SIZE, { label: missing("game.cardBack") }),
    action: (key) => pictures.actions[key] ?? { texture: standIn(`action-${key}`, { width: ACTION_ASPECT, height: 1 }, { label: missing(`game.${ACTION_FIELDS[key]}`) }), aspect: ACTION_ASPECT },
    mat: pictures.mat,
  }
}
