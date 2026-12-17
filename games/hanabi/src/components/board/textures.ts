"use client"

import { BONUS_TILES, type BonusTile, COLORS, type Color, type Face, FACES, type Notes, partsOf } from "@hanabi/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, paintFace, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { numeralCanvas } from "../game/numerals"
import { CARD, MISTAKES_ASPECT } from "./layout"

/** The size of a card of the game in world units: the same for every card (the owner's faces are 350 by 1000) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face: twice the width a card of the hand on the screen has in a big window, so that the faces are as sharp as the vector pictures they are painted from */
const ACROSS = 300

/** A picture of Sanity decoded, null when it cannot be loaded: the table then shows a stand-in with the key of what is missing, never a blank. */
async function decode(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return null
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

/** The colours of the notes painted on a card: the ink of what is not a colour of the game, and the font of the values when the numerals of the cards cannot be cut from their white faces */
export type NoteStyle = { ink: string; font: string }

type Images = {
  faces: Record<Face, HTMLImageElement | null>
  back: HTMLImageElement | null
  clueToken: HTMLImageElement | null
  mistakes: HTMLImageElement | null
  pictograms: Record<Color, HTMLImageElement | null>
  bursts: Record<Color, HTMLImageElement | null>
  tiles: Record<BonusTile, HTMLImageElement | null>
}

const loading = new Map<string, Promise<Images>>()

/** The pictures of a catalog, decoded once for the page: the same catalog asked for again gets the promise it had. */
function load(catalog: ClientCatalog): Promise<Images> {
  const id = hashOf(JSON.stringify([catalog.faces, catalog.back, catalog.clueToken, catalog.mistakes, COLORS.map((color) => [catalog.suits[color].pictogram, catalog.suits[color].firework]), BONUS_TILES.map((tile) => catalog.tiles[tile].icon)]))
  let promise = loading.get(id)
  if (!promise) {
    promise = (async () => {
      const [faces, back, clueToken, mistakes, pictograms, bursts, tiles] = await Promise.all([
        Promise.all(FACES.map(async (face) => [face, await decode(catalog.faces[face])] as const)),
        decode(catalog.back),
        decode(catalog.clueToken),
        decode(catalog.mistakes),
        Promise.all(COLORS.map(async (color) => [color, await decode(catalog.suits[color].pictogram)] as const)),
        Promise.all(COLORS.map(async (color) => [color, await decode(catalog.suits[color].firework)] as const)),
        Promise.all(BONUS_TILES.map(async (tile) => [tile, await decode(catalog.tiles[tile].icon)] as const)),
      ])
      return {
        faces: Object.fromEntries(faces) as Images["faces"],
        back,
        clueToken,
        mistakes,
        pictograms: Object.fromEntries(pictograms) as Images["pictograms"],
        bursts: Object.fromEntries(bursts) as Images["bursts"],
        tiles: Object.fromEntries(tiles) as Images["tiles"],
      }
    })()
    loading.set(id, promise)
  }
  return promise
}

/** A picture drawn over the whole of a texture of `size`, keyed by its address: the owner's file as it is, never cut */
const painted = (key: string, size: CardSize, image: HTMLImageElement, across: number) => paintFace(key, size, (g, width, height) => g.drawImage(image, 0, 0, width, height), across)

/** A size of the proportions of a picture, for `paintFace` */
const sizeOf = (aspect: number): CardSize => ({ width: aspect, height: 1 })

/** The share of a card's height the notes take: one line, the colour and the value a piece of information pointed out */
const NOTE_LINE = 0.15
const NOTE_TOLD = 1.25

/** What the notes of a card show: the colour and the value a piece of information pointed out, and nothing of what it was told it is not */
export type NotesPlan = { color: Color | null; value: number | null }

/** The notes of a card as the table draws them, or `null` when no piece of information pointed it out: only what it was told it is, its colour, its value or both */
export function notesPlan(notes: Notes | null): NotesPlan | null {
  if (!notes || (notes.color === null && notes.value === null)) return null
  return { color: notes.color, value: notes.value }
}

/** How tall the notes are, as a share of a card's height */
export const notesHeight = (): number => (NOTE_TOLD + 0.3) * NOTE_LINE

export type Art = {
  /** The texture of a face, by its key (`red-3`): the owner's picture from Sanity, or a stand-in that says `[missing: …]` */
  face: (face: Face) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in */
  back: Texture
  /** The blue token seen from above, `null` while Sanity has none (the token is then its colour) */
  clueToken: Texture | null
  /** The Error tiles as they stand after `mistakes` mistakes (0 to 3): one of the four bands of the owner's picture, `null` while Sanity has none */
  mistakes: (mistakes: number) => Texture | null
  /** The burst of a colour, laid above its firework when it is complete; `null` while Sanity has none */
  burst: (color: Color) => Texture | null
  /** The picture of a bonus tile of 5 Flamboyants, face up; `null` while Sanity has none */
  tile: (tile: BonusTile) => Texture | null
  /** The notes of a card painted, with the width and the height they take on a card of the kit, or `null` when nothing was told about it */
  notes: (plan: NotesPlan | null) => { texture: Texture; height: number } | null
}

/** One state of the Error tiles: the band `mistakes` of the four the owner's picture stacks, from 0 mistakes at the top to 3 at the bottom */
function mistakesBand(image: HTMLImageElement, mistakes: number): Texture {
  const band = Math.min(3, Math.max(0, mistakes))
  return paintFace(`mistakes:${image.src}:${band}`, sizeOf(MISTAKES_ASPECT), (g, width, height) => g.drawImage(image, 0, (image.naturalHeight * band) / 4, image.naturalWidth, image.naturalHeight / 4, 0, 0, width, height), 600)
}

/** A pictogram in a box of `size` pixels centred on (x, y), in the colour of its colour when Sanity has one: the owner's outline filled with that colour, as the values are printed in it on the faces. Without a pictogram, a disc of the colour */
function pictogram(g: CanvasRenderingContext2D, image: HTMLImageElement | null, color: string | null, x: number, y: number, size: number, fallback: string) {
  const tint = color ?? fallback
  if (!image) {
    g.fillStyle = tint
    g.beginPath()
    g.arc(x, y, size * 0.32, 0, Math.PI * 2)
    g.fill()
    return
  }
  const fit = Math.min(size / image.naturalWidth, size / image.naturalHeight)
  const w = image.naturalWidth * fit
  const h = image.naturalHeight * fit
  const layer = document.createElement("canvas")
  layer.width = Math.max(1, Math.ceil(w))
  layer.height = Math.max(1, Math.ceil(h))
  const l = layer.getContext("2d")!
  l.drawImage(image, 0, 0, w, h)
  if (color) {
    l.globalCompositeOperation = "source-in"
    l.fillStyle = color
    l.fillRect(0, 0, layer.width, layer.height)
  }
  g.drawImage(layer, x - w / 2, y - h / 2)
}

/** A white picture (a numeral of the cards) `height` pixels tall, centred on (x, y), in `color` */
function tinted(g: CanvasRenderingContext2D, source: HTMLCanvasElement, color: string, x: number, y: number, height: number) {
  const w = (source.width * height) / source.height
  const layer = document.createElement("canvas")
  layer.width = Math.max(1, Math.ceil(w))
  layer.height = Math.max(1, Math.ceil(height))
  const l = layer.getContext("2d")!
  l.drawImage(source, 0, 0, layer.width, layer.height)
  l.globalCompositeOperation = "source-in"
  l.fillStyle = color
  l.fillRect(0, 0, layer.width, layer.height)
  g.drawImage(layer, x - layer.width / 2, y - layer.height / 2)
}

/** The notes of a card, painted on a canvas as wide as a card and as tall as `notesHeight` says, straight on the table with nothing behind them (the owner's call, 2026-12-07) */
function paintNotes(plan: NotesPlan, images: Images, catalog: ClientCatalog, style: NoteStyle): Texture {
  const key = `notes:${hashOf(JSON.stringify([plan, style, COLORS.map((color) => [catalog.suits[color].color, catalog.suits[color].pictogram])]))}`
  const share = notesHeight()
  const size: CardSize = { width: CARD.width, height: CARD.height * share }
  return paintFace(
    key,
    size,
    (g, width, height) => {
      const unit = (CARD.height * NOTE_LINE * width) / CARD.width
      const pad = unit * 0.15
      g.clearRect(0, 0, width, height)
      const y = pad
      const colorOf = (color: Color) => catalog.suits[color].color
      if (plan.color !== null || plan.value !== null) {
        const line = unit * NOTE_TOLD
        const middle = y + line / 2
        const both = plan.color !== null && plan.value !== null
        const big = line * 0.86
        if (plan.color !== null) pictogram(g, images.pictograms[plan.color], colorOf(plan.color), both ? width * 0.3 : width / 2, middle, big, style.ink)
        const numeral = plan.value !== null ? images.faces[`white-${plan.value}` as Face] : null
        const cut = numeral ? numeralCanvas(numeral) : null
        if (plan.value !== null && cut) tinted(g, cut, plan.color !== null ? (colorOf(plan.color) ?? style.ink) : style.ink, both ? width * 0.72 : width / 2, middle, big)
        else if (plan.value !== null) {
          g.fillStyle = plan.color !== null ? (colorOf(plan.color) ?? style.ink) : style.ink
          g.font = `800 ${big}px ${style.font}`
          g.textAlign = "center"
          g.textBaseline = "middle"
          g.fillText(String(plan.value), both ? width * 0.72 : width / 2, middle + big * 0.04)
        }
      }
    },
    240,
  )
}

/**
 * The pictures of the table, from the catalog of Sanity: the faces, the back, the blue token, the Error tiles, the bursts, and the notes of the cards painted with the pictograms. It suspends until the pictures are all in, so the `Table` reports itself
 * loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half drawn. Every picture Sanity does not have shows as a stand-in with its key on it, or as the plain colour of what it lies on, so the gap stays in sight.
 */
export function useArt(catalog: ClientCatalog, style: NoteStyle): Art {
  const images = use(load(catalog))
  const face = (key: Face) => {
    const image = images.faces[key]
    return image ? painted(`face:${image.src}`, CARD_SIZE, image, ACROSS) : standIn(key, CARD_SIZE, { label: missing(`cards.card-${partsOf(key).color}-${partsOf(key).value}.card`) })
  }
  return {
    face,
    back: images.back ? painted(`back:${images.back.src}`, CARD_SIZE, images.back, ACROSS) : standIn("back", CARD_SIZE, { label: missing("game.cardBack") }),
    clueToken: images.clueToken ? painted(`token:${images.clueToken.src}`, sizeOf(1), images.clueToken, 256) : null,
    mistakes: (mistakes) => (images.mistakes ? mistakesBand(images.mistakes, mistakes) : null),
    burst: (color) => {
      const image = images.bursts[color]
      return image ? painted(`burst:${image.src}`, sizeOf(image.naturalWidth / image.naturalHeight), image, 256) : null
    },
    tile: (tile) => {
      const image = images.tiles[tile]
      return image ? painted(`tile:${image.src}`, sizeOf(1), image, 256) : null
    },
    notes: (plan) => (plan ? { texture: paintNotes(plan, images, catalog, style), height: notesHeight() } : null),
  }
}
