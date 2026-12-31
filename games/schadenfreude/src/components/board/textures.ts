"use client"

import { type Card, CATALOGUE } from "@schadenfreude/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, loadEach, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { Pictures } from "../../lib/catalog"
import { figure, type Words } from "../../lib/words"
import { CARD } from "./layout"
import { MARKERS } from "./markers"

/** Width and height of a card in world units: the same for every card of the game */
export const CARD_SIZE: CardSize = CARD

/** A reference card lies on its side: as wide as a card is high */
export const AID_SIZE: CardSize = { width: CARD.height, height: CARD.width }

/** Pixels across a face: twice what the pictures have, so that they stay smooth on a card held up */
const ACROSS = 420

const load = pictureLoader(async ({ faces, back }: Pick<Pictures, "faces" | "back">) => {
  const [facePictures, backPicture] = await Promise.all([
    loadEach(
      CATALOGUE.map((card) => card.id),
      (id) => cardPicture(faces[id], CARD_SIZE, ACROSS),
    ),
    cardPicture(back, CARD_SIZE, ACROSS),
  ])
  return { faces: facePictures, back: backPicture }
})

const loadAids = pictureLoader(async (aids: Pictures["aids"]) => loadEach(MARKERS, (name) => cardPicture(aids[name], AID_SIZE, 1000)))

/** The reference card of the player of `seat`, in the colour of their marker, or the kit's mark of a picture that is missing */
export function useAids(aids: Pictures["aids"]): (seat: number) => Texture {
  const pictures = use(loadAids(aids))
  return (seat) => {
    const name = MARKERS[seat % MARKERS.length]!
    return pictures[name] ?? standIn(`aid:${name}`, AID_SIZE, { label: missing(`aid ${name}`) })
  }
}

export type Faces = {
  /** The picture of a card, or the kit's mark of one that could not be loaded: its value and its suit in plain words, so that the game can be played, and `[missing: <id>]` */
  face: (card: Card) => Texture
  back: Texture
}

/** The pictures of the cards. It suspends until they are all in, so nothing shows a card half drawn */
export function useFaces(words: Words, pictures: Pictures): Faces {
  const { faces, back } = use(load({ faces: pictures.faces, back: pictures.back }))
  return {
    face: (card) => faces[card.id] ?? standIn(card.id, CARD_SIZE, { label: missing(card.id), corner: card.suit ? `${figure(card.value)} ${words[card.suit]}` : figure(card.value) }),
    back: back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
  }
}
