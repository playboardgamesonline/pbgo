"use client"

import { LEVELS, valueOf } from "@the-mind/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, decodePicture, flatPicture, loadEach, paintFace, pictureLoader, standIn, TABLE_ICONS, type TurnMarker } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

/** The levels, the lives, the stars and the back are the publishers' own cards. The number cards are put together from pieces of real ones: their ground with the numbers taken off, and the ten digits */

export const CARD_SIZE: CardSize = CARD

/** Pixels across a card: the numbers stay sharp when a card is held near */
const ACROSS = 480
/** Pixels across the star of the button */
const STAR_ACROSS = 320

const LEVEL_CARDS = Array.from({ length: LEVELS[2]! }, (_, i) => i + 1)

/** The digits are placed on a card measured in the pixels its pieces were straightened to */
const FRAME = { width: 900, height: 1390 }
/** The sheet of the digits: a column each, the large ones over the small ones of the corners, standing on the foot of their row, with a rim of `RIM` pixels. The widths are those of the ink */
const DIGITS = "0123456789."
const CELL = { width: 250, large: 540, small: 160 }
const RIM = { large: 6, small: 3 }
const LARGE_INK = [205, 133, 211, 205, 212, 205, 206, 209, 211, 221, 36]
const SMALL_INK = [62, 38, 64, 60, 71, 60, 68, 57, 64, 63, 17]

/** Lays the digits of `text` from `left`, their ink standing on `foot` */
const write = (g: CanvasRenderingContext2D, sheet: HTMLImageElement, text: string, size: "large" | "small", left: number, foot: number, gap: number) => {
  const [ink, height, top] = size === "large" ? [LARGE_INK, CELL.large, 0] : [SMALL_INK, CELL.small, CELL.large]
  let x = left
  for (const digit of text) {
    const at = DIGITS.indexOf(digit)
    const width = ink[at]! + 2 * RIM[size]
    g.drawImage(sheet, at * CELL.width, top, width, height, x - RIM[size], foot - height + RIM[size], width, height)
    x += ink[at]! + gap
  }
}
const widthOf = (text: string, ink: readonly number[], gap: number) => [...text].reduce((sum, digit) => sum + ink[DIGITS.indexOf(digit)]!, gap * (text.length - 1))

/** A number that reads as another one upside down carries a dot, as on the printed 98 */
const dotted = (value: number) => /^[689]+$/.test(String(value)) && /[69]/.test(String(value))

const numberFace = (ground: HTMLImageElement, sheet: HTMLImageElement, card: number): Texture => {
  const value = valueOf(card)
  const text = String(value)
  const small = dotted(value) ? `${text}.` : text
  return paintFace(
    `the-mind:number:${value}`,
    CARD_SIZE,
    (g, w, h) => {
      g.drawImage(ground, 0, 0, w, h)
      g.scale(w / FRAME.width, h / FRAME.height)
      const [gap, foot] = [36, 938]
      const left = (FRAME.width - widthOf(text, LARGE_INK, gap)) / 2
      // The light that comes through around the number, as on the printed cards
      for (const blur of [34, 12]) {
        Object.assign(g, { shadowColor: "#ffffff", shadowBlur: (blur * w) / FRAME.width })
        write(g, sheet, small, "large", left, foot, gap)
      }
      g.shadowColor = "transparent"
      for (let turn = 0; turn < 2; turn++) {
        write(g, sheet, small, "small", 40, 172, 7)
        write(g, sheet, small, "small", FRAME.width - 40 - widthOf(small, SMALL_INK, 7), 172, 7)
        g.translate(FRAME.width, FRAME.height)
        g.rotate(Math.PI)
      }
    },
    ACROSS,
  )
}

const pictures = pictureLoader(async ({ levels, ground, digits, life, star, shuriken, back }: ClientCatalog) => {
  const card = (url: string | null | undefined) => cardPicture(url, CARD_SIZE, ACROSS)
  const [byLevel, under, sheet, lifeCard, starCard, cut, behind] = await Promise.all([loadEach(LEVEL_CARDS, (level) => card(levels[level])), decodePicture(ground), decodePicture(digits), card(life), card(star), flatPicture(shuriken, STAR_ACROSS), card(back)])
  return { byLevel, under, sheet, lifeCard, starCard, cut, behind }
})

export type Faces = { number: (card: number) => Texture; level: (level: number) => Texture; life: Texture; star: Texture; back: Texture; shuriken: Texture | null }

/** The pictures of the cards. It suspends until they are all in; one that Sanity does not have shows its key in its place */
export function useFaces(catalog: ClientCatalog): Faces {
  const { byLevel, under, sheet, lifeCard, starCard, cut, behind } = use(pictures(catalog))
  const gap = (key: string) => standIn(key, CARD_SIZE, { label: missing(key) })
  return {
    number: (card) => (under && sheet ? numberFace(under, sheet, card) : gap(`${under ? "game.digits" : "game.ground"} (${valueOf(card)})`)),
    level: (level) => byLevel[level] ?? gap(`level-${level}.image`),
    life: lifeCard ?? gap("game.life"),
    star: starCard ?? gap("game.star"),
    back: behind ?? gap("game.cardBack"),
    shuriken: cut?.texture ?? null,
  }
}

/** The hand a player raises for a star, in their colour: the icon of the platform, filled and outlined, over their picture where another game has the crown of the turn */
export const raisedHand = (color: string): TurnMarker => ({
  aspect: 1,
  texture: paintFace(
    `the-mind:raised:${color}`,
    { width: 1, height: 1 },
    (g, w) => {
      g.clearRect(0, 0, w, w)
      g.scale(w / 25, w / 25)
      Object.assign(g, { lineCap: "round", lineJoin: "round", fillStyle: color })
      const paths = TABLE_ICONS.stay.map((path) => new Path2D(path))
      for (const [strokeStyle, lineWidth] of [["#04050d", 3.4], [color, 1.6]] as const) {
        Object.assign(g, { strokeStyle, lineWidth })
        for (const path of paths) g.stroke(path)
      }
      g.fill(new Path2D("M6 11V6a2 2 0 0 1 4 0V4a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L6 15z"))
      Object.assign(g, { strokeStyle: "#04050d", lineWidth: 0.9 })
      for (const path of ["M10 6v5", "M14 6v4.5", "M18 8v3"]) g.stroke(new Path2D(path))
    },
    192,
  ),
})
