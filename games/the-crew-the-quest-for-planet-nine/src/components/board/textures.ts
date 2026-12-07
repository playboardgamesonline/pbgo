"use client"

import { CATALOGUE, type CardKey, type Color, COLORS, isRocket, suitOf, TASK_KEYS, type TaskKey, type Token, TOKENS, valueOf } from "@the-crew-the-quest-for-planet-nine/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, type MatLayer, paintFace, standIn, type SurfaceProps } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD, TASK_CARD } from "./layout"

/** The size of a playing card and of a task card of the game in world units: the faces and the backs of Sanity are drawn over them whole */
export const CARD_SIZE: CardSize = CARD
export const TASK_SIZE: CardSize = TASK_CARD

/** The face of a token, a square that the round radio token cuts to a disc */
const TOKEN_FACE: CardSize = { width: 1, height: 1 }

/** Pixels across a card's face and a token's: sharp at the size they have on screen, light on memory */
const ACROSS = 360
const TOKEN_ACROSS = 128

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
  tasks: Record<TaskKey, Texture | null>
  taskBack: Texture | null
  tokens: Record<Token, Texture | null>
  radioGreen: Texture | null
  radioRed: Texture | null
  pictograms: Record<Color, HTMLImageElement | null>
}

const loading = new Map<string, Promise<Pictures>>()

/** A picture painted whole over a texture of `size`, `across` pixels wide, once for its address */
async function pictureOf(url: string | null, key: string, size: CardSize, across: number): Promise<Texture | null> {
  const image = url ? await decode(url) : null
  return image ? paintFace(`${key}:${hashOf(url!)}`, size, (g, width, height) => g.drawImage(image, 0, 0, width, height), across) : null
}

/** Every value of `keys`, loaded together, by key */
const allOf = async <K extends string, T>(keys: readonly K[], make: (key: K) => Promise<T>) => Object.fromEntries(await Promise.all(keys.map(async (key) => [key, await make(key)] as const))) as Record<K, T>

/** The pictures of a catalog, loaded once for the page: the same catalog asked for again gets the promise it had. */
function load(catalog: ClientCatalog): Promise<Pictures> {
  const id = hashOf(JSON.stringify([catalog.faces, catalog.backUrl, catalog.tasks, catalog.taskBackUrl, catalog.tokens, catalog.radio, COLORS.map((color) => catalog.colors[color].pictogram)]))
  let promise = loading.get(id)
  if (!promise) {
    promise = (async () => {
      const [faces, back, tasks, taskBack, tokens, radioGreen, radioRed, pictograms] = await Promise.all([
        allOf(CATALOGUE, (key) => pictureOf(catalog.faces[key], `face:${key}`, CARD_SIZE, ACROSS)),
        pictureOf(catalog.backUrl, "back", CARD_SIZE, ACROSS),
        allOf(TASK_KEYS, (key) => pictureOf(catalog.tasks[key], `task:${key}`, TASK_SIZE, ACROSS)),
        pictureOf(catalog.taskBackUrl, "task-back", TASK_SIZE, ACROSS),
        allOf(TOKENS, (key) => pictureOf(catalog.tokens[key], `token:${key}`, TOKEN_FACE, TOKEN_ACROSS)),
        pictureOf(catalog.radio.green, "radio-green", TOKEN_FACE, TOKEN_ACROSS),
        pictureOf(catalog.radio.red, "radio-red", TOKEN_FACE, TOKEN_ACROSS),
        allOf(COLORS, async (color) => (catalog.colors[color].pictogram ? decode(catalog.colors[color].pictogram!) : null)),
      ])
      return { faces, back, tasks, taskBack, tokens, radioGreen, radioRed, pictograms }
    })()
    loading.set(id, promise)
  }
  return promise
}

/** The two inks of the game's settings that a stand-in writes with: the light one (`foreground`) and the dark one (`background`), whichever reads on its paint */
export type Inks = { light: string; dark: string }

/** How light a colour `#RRGGBB` is, 0 to 1 (the relative luminance of sRGB); the kit's paper, when Sanity has no colour, is light */
function lightnessOf(color: string | null): number {
  if (!color) return 1
  const channel = (at: number) => {
    const c = parseInt(color.slice(at, at + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

/** The ink that reads on a paint: the dark one on a light colour, the light one on a dark colour (the rockets) */
const inkOn = (paint: string | null, inks: Inks) => (lightnessOf(paint) > 0.3 ? inks.dark : inks.light)

/** The slot of the seed a picture fills, as the art folder names it: what a stand-in says is missing */
const cardSlot = (key: CardKey) => (isRocket(key) ? `rocket-card-${valueOf(key)}` : `color-card-${key}`)
const taskSlot = (key: TaskKey) => `task-card-${key}`
const tokenSlot = (key: Token) => `task-token-${key}`

/**
 * What a card shows while its picture is missing: the kit's stand-in in the colour of the card (its color's, from Sanity, or the rockets'; the kit's paper while Sanity has none), its value in two corners as the cards print it and once more big above the
 * middle, so that a card across the table is read, the pictogram of its color under the corner value once Sanity has it (the rulebook's symbols, p. 3), and `[missing: <slot>]` across the middle in the ink that reads on it. Nothing else of the face is drawn.
 */
function cardStandIn(slot: string, size: CardSize, value: number, paint: string | null, pictogram: HTMLImageElement | null, inks: Inks): Texture {
  const ink = inkOn(paint, inks)
  return paintFace(`stand-in:${slot}:${paint ?? "paper"}:${ink}:${pictogram ? hashOf(pictogram.src) : "-"}`, size, (g, width, height) => {
    g.drawImage(standIn(slot, size, paint ? { color: paint } : {}).image as HTMLCanvasElement, 0, 0, width, height)
    g.fillStyle = ink
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.font = `700 ${Math.round(width * 0.2)}px system-ui, sans-serif`
    const corner = { x: width * 0.16, y: width * 0.16 }
    g.fillText(String(value), corner.x, corner.y)
    g.save()
    g.translate(width - corner.x, height - corner.y)
    g.rotate(Math.PI)
    g.fillText(String(value), 0, 0)
    g.restore()
    if (pictogram) g.drawImage(pictogram, corner.x - width * 0.07, corner.y + width * 0.11, width * 0.14, width * 0.14)
    // the value once more, big, above the middle: a card seen from across the table is read by it
    g.font = `800 ${Math.round(width * 0.5)}px system-ui, sans-serif`
    g.fillText(String(value), width / 2, height * 0.34)
    const label = missing(slot)
    let font = width / 11
    g.font = `700 ${font}px system-ui, sans-serif`
    const fit = (width * 0.86) / g.measureText(label).width
    if (fit < 1) {
      font *= fit
      g.font = `700 ${font}px system-ui, sans-serif`
    }
    g.fillText(label, width / 2, height * 0.64)
  }, ACROSS)
}

/** A back, or a token's face, while its picture is missing: the kit's stand-in with the key of the slot across it */
const plainStandIn = (slot: string, size: CardSize) => standIn(slot, size, { label: missing(slot) })

/**
 * What a task token shows while its picture is missing: the kit's paper with the figure the token prints (1 to 5, Ω, one to four chevrons: p. 14) in the dark ink, and its slot under it. The figure is the token's own sign, not a word
 */
function tokenStandIn(key: Token, inks: Inks): Texture {
  const figure = key === "omega" ? "Ω" : key.startsWith("number-") ? key.slice("number-".length) : "›".repeat(Number(key.slice("arrow-".length)))
  return paintFace(`stand-in:${tokenSlot(key)}:${inks.dark}`, TOKEN_FACE, (g, width, height) => {
    g.drawImage(standIn(tokenSlot(key), TOKEN_FACE).image as HTMLCanvasElement, 0, 0, width, height)
    g.fillStyle = inks.dark
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.font = `700 ${Math.round(height * 0.5)}px system-ui, sans-serif`
    g.fillText(figure, width / 2, height * 0.44)
    const label = missing(tokenSlot(key))
    let font = height * 0.1
    g.font = `600 ${font}px system-ui, sans-serif`
    const fit = (width * 0.9) / g.measureText(label).width
    if (fit < 1) {
      font *= fit
      g.font = `600 ${font}px system-ui, sans-serif`
    }
    g.fillText(label, width / 2, height * 0.82)
  }, TOKEN_ACROSS)
}

export type Faces = {
  /** The texture of the face of a playing card, by its key: its picture from Sanity, or a stand-in in its colour with its value and `[missing: <slot>]` */
  face: (key: CardKey) => Texture
  /** The back of the 40 playing cards: the picture of the `game` document, or a stand-in that says `[missing: card-back]` */
  back: Texture
  /** The face of a task card, by its key, and their back */
  task: (key: TaskKey) => Texture
  taskBack: Texture
  /** The picture of a task token, by its key, or a stand-in with its figure */
  token: (key: Token) => Texture
  /** The two sides of the radio communication token: the pictures of the `game` document, or stand-ins that say which is missing (the kit's paper both: their colours are the pictures') */
  radioGreen: Texture
  radioRed: Texture
}

/**
 * The faces and the backs of the cards and the pictures of the tokens, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half drawn. Every
 * picture Sanity does not have shows as a stand-in with the slot it fills on it, so the gap stays in sight; `inks` are the two colours of the settings the stand-ins write with.
 */
export function useFaces(catalog: ClientCatalog, inks: Inks): Faces {
  const pictures = use(load(catalog))
  const pictogramOf = (key: CardKey) => (isRocket(key) ? null : pictures.pictograms[suitOf(key) as Color])
  return {
    face: (key) => pictures.faces[key] ?? cardStandIn(cardSlot(key), CARD_SIZE, valueOf(key), catalog.inks[key], pictogramOf(key), inks),
    back: pictures.back ?? plainStandIn("card-back", CARD_SIZE),
    task: (key) => pictures.tasks[key] ?? cardStandIn(taskSlot(key), TASK_SIZE, valueOf(key), catalog.inks[key], pictogramOf(key), inks),
    taskBack: pictures.taskBack ?? plainStandIn("task-card-back", TASK_SIZE),
    token: (key) => pictures.tokens[key] ?? tokenStandIn(key, inks),
    radioGreen: pictures.radioGreen ?? plainStandIn("radio-token-green", TOKEN_FACE),
    radioRed: pictures.radioRed ?? plainStandIn("radio-token-red", TOKEN_FACE),
  }
}

/** What lies on the colour of the mat: a felt, its fibres lit from the far left of the table (Skyjo's, pull request 399). The table bakes it once into the picture that repeats over it */
const MAT_LAYERS: readonly MatLayer[] = [{ kind: "felt", strength: 0.75, fibre: 18 }]

/**
 * The mat the table lies on, as data for the shared `Table`: the felt in the night of the backs (`surfaceDark` of the game's settings), lit in the middle by a pool of `surface`, so that the table goes from that blue to the night as it moves away from the trick.
 * The colours are the settings', so changing them in the gamemaster changes the mat. The box has no mat: this is the kit's felt, not a picture of the game's
 */
export const matOf = ({ surface, surfaceDark }: { surface: string; surfaceDark: string }): SurfaceProps => ({
  color: surfaceDark,
  layers: MAT_LAYERS,
  resolution: 1024,
  tile: 4,
  light: { center: surface, radius: 14 },
})
