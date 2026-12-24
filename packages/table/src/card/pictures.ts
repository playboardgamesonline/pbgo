import { CanvasTexture, SRGBColorSpace, type Texture } from "three"
import { paintFace } from "./face"
import type { CardSize } from "./geometry"

/** How many times a picture is asked for before the board does without it, and how long it waits between two tries, in ms: a connection that drops for a moment does not leave a stand-in on the table for a whole game */
const TRIES = 2
const RETRY_AFTER = 600

/**
 * A picture of the game's Sanity project decoded, ready to be drawn on a canvas: `null` for no address, and for a picture that cannot be loaded (said in the console). The board then shows a stand-in with the key of what is missing, never a blank.
 */
export async function decodePicture(url: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!url) return null
  for (let tries = 1; ; tries++) {
    try {
      const image = new Image()
      image.crossOrigin = "anonymous"
      image.src = url
      await image.decode()
      return image
    } catch (error) {
      if (tries >= TRIES) {
        console.error(`[pictures] ${url} could not be loaded`, error)
        return null
      }
      await new Promise((resolve) => setTimeout(resolve, RETRY_AFTER))
    }
  }
}

/** A picture painted whole over a face of `size`, `across` pixels wide (the card's shape cuts the corners), painted once for its address: `null` when there is none or it cannot be loaded */
export async function cardPicture(url: string | null | undefined, size: CardSize, across?: number): Promise<Texture | null> {
  const image = await decodePicture(url)
  return image && paintFace(`picture:${url}`, size, (g, width, height) => g.drawImage(image, 0, 0, width, height), across)
}

/** A picture that is no card (a sticker, a pictogram, a mat), at its own proportions with nothing behind it. `aspect` is its width over its height */
export type FlatPicture = { texture: Texture; aspect: number }

/** An SVG has no pixels of its own: it is as sharp as the canvas it is drawn on */
const isVector = (url: string) => url.split("?")[0]!.endsWith(".svg")

/** A picture at its own proportions, `across` pixels wide at the most: a picture made of pixels is never enlarged, an SVG is drawn at `across`. `null` when there is none or it cannot be loaded */
export async function flatPicture(url: string | null | undefined, across: number): Promise<FlatPicture | null> {
  const image = await decodePicture(url)
  if (!image || image.naturalWidth <= 0 || image.naturalHeight <= 0) return null
  const aspect = image.naturalWidth / image.naturalHeight
  const canvas = document.createElement("canvas")
  canvas.width = isVector(url!) ? across : Math.min(across, image.naturalWidth)
  canvas.height = Math.round(canvas.width / aspect)
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return { texture, aspect }
}

/** What `load` gives for each key, by key, all loaded side by side: the faces of a catalogue, the pictograms of the actions */
export async function loadEach<K extends string | number, T>(keys: readonly K[], load: (key: K) => Promise<T>): Promise<Record<K, T>> {
  return Object.fromEntries(await Promise.all(keys.map(async (key) => [key, await load(key)] as const))) as Record<K, T>
}

/**
 * The pictures of a board, loaded once for the page: `load` is given what they are made from (the addresses, and whatever else is painted on them), and the same content asked for again gets the promise it had, whatever object holds it. The scene reads it with
 * `use`, so it suspends until the pictures are all in and nothing shows a card half drawn.
 */
export function pictureLoader<From, Pictures>(load: (from: From) => Promise<Pictures>): (from: From) => Promise<Pictures> {
  const loading = new Map<string, Promise<Pictures>>()
  return (from) => {
    const id = JSON.stringify(from)
    let promise = loading.get(id)
    if (!promise) loading.set(id, (promise = load(from)))
    return promise
  }
}
