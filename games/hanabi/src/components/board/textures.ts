"use client"

import { COLORS, type Color, type Face, FACES, type Notes, partsOf, VALUES } from "@hanabi/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, paintFace, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD, MAT_ASPECT, MISTAKES_ASPECT } from "./layout"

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

/** The colours of the notes painted on a card: the night they lie on, the ink of what is not a colour of the game, and the font of the values */
export type NoteStyle = { night: string; ink: string; font: string }

type Images = {
  faces: Record<Face, HTMLImageElement | null>
  back: HTMLImageElement | null
  mat: HTMLImageElement | null
  clueToken: HTMLImageElement | null
  mistakes: HTMLImageElement | null
  pictograms: Record<Color, HTMLImageElement | null>
  bursts: Record<Color, HTMLImageElement | null>
}

const loading = new Map<string, Promise<Images>>()

/** The pictures of a catalog, decoded once for the page: the same catalog asked for again gets the promise it had. */
function load(catalog: ClientCatalog): Promise<Images> {
  const id = hashOf(JSON.stringify([catalog.faces, catalog.back, catalog.mat, catalog.clueToken, catalog.mistakes, COLORS.map((color) => [catalog.suits[color].pictogram, catalog.suits[color].firework])]))
  let promise = loading.get(id)
  if (!promise) {
    promise = (async () => {
      const [faces, back, mat, clueToken, mistakes, pictograms, bursts] = await Promise.all([
        Promise.all(FACES.map(async (face) => [face, await decode(catalog.faces[face])] as const)),
        decode(catalog.back),
        decode(catalog.mat),
        decode(catalog.clueToken),
        decode(catalog.mistakes),
        Promise.all(COLORS.map(async (color) => [color, await decode(catalog.suits[color].pictogram)] as const)),
        Promise.all(COLORS.map(async (color) => [color, await decode(catalog.suits[color].firework)] as const)),
      ])
      return {
        faces: Object.fromEntries(faces) as Images["faces"],
        back,
        mat,
        clueToken,
        mistakes,
        pictograms: Object.fromEntries(pictograms) as Images["pictograms"],
        bursts: Object.fromEntries(bursts) as Images["bursts"],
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

/** The share of a card's height the notes take, for a card that has every line of them: the colour and the value it was told, then the colours and the values it was told it is not */
const NOTE_LINE = 0.15
const NOTE_LINES = { told: 1.25, colors: 0.62, values: 0.62 }

/** What the notes of a card show: the colour and the value pointed out, and, while either is not known, which of the colours or of the values a piece of information told it it is not */
export type NotesPlan = { color: Color | null; value: number | null; notColors: Color[] | null; notValues: number[] | null }

/** The notes of a card as the table draws them, or `null` when nothing was told about it: the colour and the value pointed out, and what was denied of what is not known yet (a colour known says every other one is denied, so they are not drawn) */
export function notesPlan(notes: Notes | null): NotesPlan | null {
  if (!notes) return null
  const notColors = notes.color === null && notes.notColors.length > 0 ? [...notes.notColors] : null
  const notValues = notes.value === null && notes.notValues.length > 0 ? [...notes.notValues] : null
  if (notes.color === null && notes.value === null && !notColors && !notValues) return null
  return { color: notes.color, value: notes.value, notColors, notValues }
}

/** How tall the notes of a plan are, as a share of a card's height */
export function notesHeight(plan: NotesPlan): number {
  const lines = (plan.color !== null || plan.value !== null ? NOTE_LINES.told : 0) + (plan.notColors ? NOTE_LINES.colors : 0) + (plan.notValues ? NOTE_LINES.values : 0)
  return (lines + 0.3) * NOTE_LINE
}

export type Art = {
  /** The texture of a face, by its key (`red-3`): the owner's picture from Sanity, or a stand-in that says `[missing: …]` */
  face: (face: Face) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in */
  back: Texture
  /** The game mat, `null` while Sanity has none (the mat is then its colour) */
  mat: Texture | null
  /** The blue token seen from above, `null` while Sanity has none (the token is then its colour) */
  clueToken: Texture | null
  /** The Error tiles as they stand after `mistakes` mistakes (0 to 3): one of the four bands of the owner's picture, `null` while Sanity has none */
  mistakes: (mistakes: number) => Texture | null
  /** The burst of a colour, laid above its firework when it is complete; `null` while Sanity has none */
  burst: (color: Color) => Texture | null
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

/** A slot struck through: what a piece of information told a card it is not */
function strike(g: CanvasRenderingContext2D, x: number, y: number, size: number, ink: string) {
  g.save()
  g.strokeStyle = ink
  g.lineWidth = Math.max(1.5, size * 0.09)
  g.lineCap = "round"
  g.beginPath()
  g.moveTo(x - size * 0.42, y + size * 0.42)
  g.lineTo(x + size * 0.42, y - size * 0.42)
  g.stroke()
  g.restore()
}

/** The notes of a card, painted on a canvas as wide as a card and as tall as `notesHeight` says, over the night of the faces */
function paintNotes(plan: NotesPlan, images: Images, catalog: ClientCatalog, style: NoteStyle): Texture {
  const key = `notes:${hashOf(JSON.stringify([plan, style, COLORS.map((color) => [catalog.suits[color].color, catalog.suits[color].pictogram])]))}`
  const share = notesHeight(plan)
  const size: CardSize = { width: CARD.width, height: CARD.height * share }
  return paintFace(
    key,
    size,
    (g, width, height) => {
      const unit = (CARD.height * NOTE_LINE * width) / CARD.width
      const pad = unit * 0.15
      g.clearRect(0, 0, width, height)
      g.fillStyle = style.night
      g.globalAlpha = 0.86
      g.beginPath()
      g.roundRect(pad * 0.5, pad * 0.5, width - pad, height - pad, unit * 0.28)
      g.fill()
      g.globalAlpha = 1
      let y = pad
      const colorOf = (color: Color) => catalog.suits[color].color
      if (plan.color !== null || plan.value !== null) {
        const line = unit * NOTE_LINES.told
        const middle = y + line / 2
        const both = plan.color !== null && plan.value !== null
        const big = line * 0.86
        if (plan.color !== null) pictogram(g, images.pictograms[plan.color], colorOf(plan.color), both ? width * 0.3 : width / 2, middle, big, style.ink)
        if (plan.value !== null) {
          g.fillStyle = plan.color !== null ? (colorOf(plan.color) ?? style.ink) : style.ink
          g.font = `800 ${big}px ${style.font}`
          g.textAlign = "center"
          g.textBaseline = "middle"
          g.fillText(String(plan.value), both ? width * 0.72 : width / 2, middle + big * 0.04)
        }
        y += line
      }
      const slots = <T,>(items: readonly T[], denied: readonly T[], draw: (item: T, x: number, middle: number, size: number) => void, lineShare: number) => {
        const line = unit * lineShare
        const middle = y + line / 2
        const size = Math.min(line * 0.92, (width - pad * 2) / items.length)
        items.forEach((item, i) => {
          const x = pad + ((width - pad * 2) / items.length) * (i + 0.5)
          const out = denied.includes(item)
          g.globalAlpha = out ? 0.32 : 1
          draw(item, x, middle, size)
          g.globalAlpha = 1
          if (out) strike(g, x, middle, size, style.ink)
        })
        y += line
      }
      if (plan.notColors) slots(COLORS, plan.notColors, (color, x, middle, size) => pictogram(g, images.pictograms[color], colorOf(color), x, middle, size * 0.9, style.ink), NOTE_LINES.colors)
      if (plan.notValues)
        slots(
          VALUES,
          plan.notValues,
          (value, x, middle, size) => {
            g.fillStyle = style.ink
            g.font = `700 ${size * 0.86}px ${style.font}`
            g.textAlign = "center"
            g.textBaseline = "middle"
            g.fillText(String(value), x, middle + size * 0.04)
          },
          NOTE_LINES.values,
        )
    },
    240,
  )
}

/**
 * The pictures of the table, from the catalog of Sanity: the faces, the back, the mat, the blue token, the Error tiles, the bursts, and the notes of the cards painted with the pictograms. It suspends until the pictures are all in, so the `Table` reports itself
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
    mat: images.mat ? painted(`mat:${images.mat.src}`, sizeOf(MAT_ASPECT), images.mat, 1024) : null,
    clueToken: images.clueToken ? painted(`token:${images.clueToken.src}`, sizeOf(1), images.clueToken, 256) : null,
    mistakes: (mistakes) => (images.mistakes ? mistakesBand(images.mistakes, mistakes) : null),
    burst: (color) => {
      const image = images.bursts[color]
      return image ? painted(`burst:${image.src}`, sizeOf(image.naturalWidth / image.naturalHeight), image, 256) : null
    },
    notes: (plan) => (plan ? { texture: paintNotes(plan, images, catalog, style), height: notesHeight(plan) } : null),
  }
}
