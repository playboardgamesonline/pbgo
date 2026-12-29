"use client"

import { CARD_KEYS, type CardKey } from "@omens/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, loadEach, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog, TeamMark } from "../../lib/catalog"
import { CARD } from "./layout"

/** The size of a card of the game in world units: the same for every card */
export const CARD_SIZE: CardSize = CARD

/** The mark of a team is painted on a square, whatever the size it is laid at */
const MARK: CardSize = { width: 1, height: 1 }

/** Pixels across a face and the back (the width of the pictures), and across a mark */
const ACROSS = 500
const MARK_ACROSS = 256

type Pictures = { faces: ClientCatalog["faces"]; back: string | null; teams: readonly TeamMark[] }

const pictures = pictureLoader(async ({ faces, back, teams }: Pictures) => {
  const mark = (url: string | null) => cardPicture(url, MARK, MARK_ACROSS)
  const [facePictures, backPicture, plain, laurels] = await Promise.all([
    loadEach(CARD_KEYS, (key) => cardPicture(faces[key], CARD_SIZE, ACROSS)),
    cardPicture(back, CARD_SIZE, ACROSS),
    Promise.all(teams.map((team) => mark(team.plain))),
    Promise.all(teams.map((team) => mark(team.laurels))),
  ])
  return { faces: facePictures, back: backPicture, plain, laurels }
})

export type Faces = {
  /** The face of a card: its picture from Sanity, or a stand-in that says `[missing: card-<key>]` */
  face: (key: CardKey) => Texture
  /** The back of every card, or a stand-in that says `[missing: cardBack]` */
  back: Texture
  /** The disc of a team (`symbolOf`), plain, or in its laurels once the team has won a round: the two sides of its aid cards */
  team: (symbol: number, laurels: boolean) => Texture
}

/** The pictures of the board, from the catalog. It suspends until they are all in, so the `Table` reports itself loaded once the cards can be drawn. A picture Sanity does not have shows as a stand-in with its key on it, never a picture made here */
export function useFaces(catalog: ClientCatalog): Faces {
  const { faces, back, plain, laurels } = use(pictures({ faces: catalog.faces, back: catalog.backUrl, teams: catalog.teams }))
  return {
    face: (key) => faces[key] ?? standIn(`card-${key}`, CARD_SIZE, { label: missing(`card-${key}`) }),
    back: back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
    team: (symbol, won) => (won ? laurels : plain)[symbol] ?? standIn(`team-${symbol}-${won}`, MARK, { label: missing("team") }),
  }
}
