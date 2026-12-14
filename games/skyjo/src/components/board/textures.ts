"use client"

import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, faceResolution, gameCloth, standIn, type SurfaceProps } from "@pbgo/table"
import { use } from "react"
import { CanvasTexture, SRGBColorSpace, type Texture } from "three"
import { CARDS, type CardKey } from "@skyjo/engine"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

/** Width and height of a card in world units: the same for every card of the game (the faces of Sanity are 296 by 476) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face. The faces are SVG files, drawn at this size, so a card stays sharp however big it is on the screen, and the memory it costs stays small */
const ACROSS = 640

/** A picture of Sanity painted on a canvas, null when it cannot be loaded: the card then shows a stand-in with the key of what is missing, never a blank. */
async function paint(url: string): Promise<Texture | null> {
  try {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.src = url
    await image.decode()
    const { width, height } = faceResolution(CARD_SIZE, ACROSS)
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    canvas.getContext("2d")!.drawImage(image, 0, 0, width, height)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    return texture
  } catch (error) {
    console.error(`[textures] ${url} could not be loaded`, error)
    return null
  }
}

type Pictures = { faces: Record<string, Texture | null>; back: Texture | null }

const loading = new Map<string, Promise<Pictures>>()

/** The pictures of a catalog, loaded once for the page: the same catalog asked for again gets the promise it had. */
function load({ faces, backUrl }: ClientCatalog): Promise<Pictures> {
  const key = JSON.stringify([faces, backUrl])
  let promise = loading.get(key)
  if (!promise) {
    promise = (async () => {
      const entries = await Promise.all(Object.entries(faces).map(async ([card, url]) => [card, url ? await paint(url) : null] as const))
      return { faces: Object.fromEntries(entries), back: backUrl ? await paint(backUrl) : null }
    })()
    loading.set(key, promise)
  }
  return promise
}

export type Faces = {
  /** The texture of the face of a card, by its key in the engine's catalogue: its picture from Sanity, or a stand-in that says `[missing: <key>]` */
  face: (key: string) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in that says `[missing: card back]` */
  back: Texture
}

/**
 * The faces and the back of the cards, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half drawn.
 * Every picture Sanity does not have shows as a stand-in with its key on it, so the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const pictures = use(load(catalog))
  return {
    face: (key) => pictures.faces[key] ?? standIn(key, CARD_SIZE, { label: missing(key) }),
    back: pictures.back ?? standIn("back", CARD_SIZE, { label: missing("card back") }),
  }
}

/** The faces of the wheel of the box, in its order round the circle from the top, clockwise: the -2 at the top, then the blues, the greens, the yellows and the reds */
export const WHEEL_ORDER = Object.keys(CARDS) as CardKey[]

/**
 * The table (the owner, 2026-12-14: "cards, as on the box and the cover"): the turquoise of the box made darker, and the wheel of the cards that the box and the cover show, the game's own faces each once round a circle, laid large and faint over the
 * whole table in rows slid by half a wheel, so that it reads as a print of the cloth and never as cards in play; under the felt and the wear of every game's table (`gameCloth`). The wheel waits for every face, so the table is baked once with it. The screen
 * vignette goes on the `Table`
 */
export function skyjoSurface(faces: readonly (HTMLImageElement | null)[]): SurfaceProps {
  const all = faces.every((face): face is HTMLImageElement => face !== null) && faces.length > 0
  return gameCloth(TABLE_COLOR, all && { kind: "motif", picture: faces as HTMLImageElement[], colours: true, wheel: { size: 0.32 }, across: 1, scale: 0.82, opacity: WHEEL_OPACITY })
}

/** The colour of the table: the turquoise of the box, darker */
const TABLE_COLOR = "#06726c"

/** How much of the wheel shows: low, so that the cards in play stay the only bright ones */
const WHEEL_OPACITY = 0.13
