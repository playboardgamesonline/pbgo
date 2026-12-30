"use client"

import { PILES, type Signal, TOTAL, valueOf, type Way } from "@the-game/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, loadEach, paintFace, pictureLoader, standIn, TABLE_ICONS } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

export const CARD_SIZE: CardSize = CARD

/** Pixels across a card: the numbers stay sharp when a card is held near */
const ACROSS = 640

const VALUES = Array.from({ length: TOTAL }, (_, i) => i + 2)
const WAYS = [...new Set(PILES)]

const pictures = pictureLoader(async ({ faces, starts, back }: ClientCatalog) => {
  const [cards, ends, behind] = await Promise.all([
    loadEach(VALUES, (value) => cardPicture(faces[value] ?? null, CARD_SIZE, ACROSS)),
    loadEach(WAYS, (way) => cardPicture(starts[way], CARD_SIZE, ACROSS)),
    cardPicture(back, CARD_SIZE, ACROSS),
  ])
  return { cards, ends, behind }
})

export type Faces = { face: (card: number) => Texture; start: (way: Way) => Texture; back: Texture }

/** The pictures of the cards. It suspends until they are all in; one that Sanity does not have shows its key in its place */
export function useFaces(catalog: ClientCatalog): Faces {
  const { cards, ends, behind } = use(pictures(catalog))
  const gap = (key: string) => standIn(key, CARD_SIZE, { label: missing(key) })
  return {
    face: (card) => cards[valueOf(card)] ?? gap(`cards.${valueOf(card)}.image`),
    start: (way) => ends[way] ?? gap(way === "up" ? "game.startUp" : "game.startDown"),
    back: behind ?? gap("game.cardBack"),
  }
}

/** What the others ask of a pile: an open hand (leave it alone) and a short step that stops at a wall (no big step), on the 24 by 24 grid of the platform's icons */
const SIGNAL_ICONS: Record<Signal, readonly string[]> = { leave: TABLE_ICONS.stay, small: ["M4 12h9", "m9 8 4 4-4 4", "M18 5v14"] }

/** The marker of a player beside a pile: a disc of their colour with what they ask */
export const signalFace = (signal: Signal, color: string): Texture =>
  paintFace(
    `the-game:signal:${signal}:${color}`,
    { width: 1, height: 1 },
    (g, w) => {
      g.fillStyle = "#120a06"
      g.beginPath()
      g.arc(w / 2, w / 2, w * 0.49, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = color
      g.beginPath()
      g.arc(w / 2, w / 2, w * 0.45, 0, Math.PI * 2)
      g.fill()
      g.translate(w * 0.22, w * 0.22)
      g.scale((w * 0.56) / 24, (w * 0.56) / 24)
      Object.assign(g, { strokeStyle: "#120a06", lineWidth: 2.4, lineCap: "round", lineJoin: "round" })
      for (const path of SIGNAL_ICONS[signal]) g.stroke(new Path2D(path))
    },
    160,
  )

