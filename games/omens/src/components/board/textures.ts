"use client"

import { CARD_KEYS, type CardKey } from "@omens/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, loadEach, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog, TeamCard } from "../../lib/catalog"
import { CARD } from "./layout"

/** The size of a card of the game in world units: the same for every card */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face, a back and the card of a team: the width of the pictures of the cards */
const ACROSS = 500

type Pictures = { faces: ClientCatalog["faces"]; back: string | null; teams: readonly TeamCard[] }

const pictures = pictureLoader(async ({ faces, back, teams }: Pictures) => {
  const side = (url: string | null) => cardPicture(url, CARD_SIZE, ACROSS)
  const [facePictures, backPicture, plain, laurels] = await Promise.all([
    loadEach(CARD_KEYS, (key) => cardPicture(faces[key], CARD_SIZE, ACROSS)),
    cardPicture(back, CARD_SIZE, ACROSS),
    Promise.all(teams.map((team) => side(team.plain))),
    Promise.all(teams.map((team) => side(team.laurels))),
  ])
  return { faces: facePictures, back: backPicture, plain, laurels }
})

export type Faces = {
  /** The face of a card: its picture from Sanity, or a stand-in that says `[missing: card-<key>]` */
  face: (key: CardKey) => Texture
  /** The back of every card, or a stand-in that says `[missing: cardBack]` */
  back: Texture
  /** A side of the card of a team (`symbolOf`): the plain one, or the one in its laurels, which is turned up once the team has won a round */
  team: (symbol: number, laurels: boolean) => Texture
}

/** The pictures of the board, from the catalog. It suspends until they are all in, so the `Table` reports itself loaded once the cards can be drawn. A picture Sanity does not have shows as a stand-in with its key on it, never a picture made here */
export function useFaces(catalog: ClientCatalog): Faces {
  const { faces, back, plain, laurels } = use(pictures({ faces: catalog.faces, back: catalog.backUrl, teams: catalog.teams }))
  return {
    face: (key) => faces[key] ?? standIn(`card-${key}`, CARD_SIZE, { label: missing(`card-${key}`) }),
    back: back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
    team: (symbol, won) => (won ? laurels : plain)[symbol] ?? standIn(`team-${symbol}-${won}`, CARD_SIZE, { label: missing("team") }),
  }
}
