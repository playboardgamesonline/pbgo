"use client"

import type { TeamKey, WireKey } from "@timebomb/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, type FlatPicture, flatPicture, loadEach, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import { type ClientCatalog, type RoleKey, roleKey } from "../../lib/catalog"
import { CARD } from "./layout"

/** Width and height of a card in world units: the same for every card of the game (the faces and the backs of Sanity are 330 by 600) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face: the size of the pictures, so that a card is as sharp as its picture and costs no more memory than it needs */
const ACROSS = 330

/** Pixels across the wire cutters token at the most */
const TOKEN_ACROSS = 512

const pictures = pictureLoader(async ({ roles, wires, roleBack, wireBack, cutters }: { roles: ClientCatalog["roles"]; wires: ClientCatalog["wires"]; roleBack: string | null; wireBack: string | null; cutters: string | null }) => {
  const [rolePictures, wirePictures, roleBackPicture, wireBackPicture, cuttersPicture] = await Promise.all([
    loadEach(Object.keys(roles) as RoleKey[], (key) => cardPicture(roles[key], CARD_SIZE, ACROSS)),
    loadEach(Object.keys(wires) as WireKey[], (key) => cardPicture(wires[key], CARD_SIZE, ACROSS)),
    cardPicture(roleBack, CARD_SIZE, ACROSS),
    cardPicture(wireBack, CARD_SIZE, ACROSS),
    flatPicture(cutters, TOKEN_ACROSS),
  ])
  return { roles: rolePictures, wires: wirePictures, roleBack: roleBackPicture, wireBack: wireBackPicture, cutters: cuttersPicture }
})

export type Faces = {
  /** The face of a role card, by its team and face: its picture from Sanity, or a stand-in that says `[missing: <key>]` */
  role: (team: TeamKey, face: number) => Texture
  /** The face of a kind of wire card: its picture from Sanity, or a stand-in */
  wire: (kind: WireKey) => Texture
  /** The backs of the role cards and of the wire cards: the pictures of the `game` document, or stand-ins */
  roleBack: Texture
  wireBack: Texture
  /** The wire cutters token, null while the `game` document has none: a plain placeholder is drawn then */
  cutters: FlatPicture | null
}

/**
 * The faces and the backs of the cards and the token, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half drawn. Every
 * card picture Sanity does not have shows as a stand-in with its key on it, so the gap stays in sight; the game reads what is published, so a picture that is still a draft is missing too.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const { roles, wires, roleBack, wireBack, cutters } = use(pictures({ roles: catalog.roles, wires: catalog.wires, roleBack: catalog.roleBackUrl, wireBack: catalog.wireBackUrl, cutters: catalog.wireCuttersUrl }))
  return {
    role: (team, face) => roles[roleKey(team, face)] ?? standIn(`role-${team}-${face}`, CARD_SIZE, { label: missing(`roleCards.${team}-${face}.image`) }),
    wire: (kind) => wires[kind] ?? standIn(`wire-${kind}`, CARD_SIZE, { label: missing(`wireCards.${kind}.image`) }),
    roleBack: roleBack ?? standIn("role-back", CARD_SIZE, { label: missing("game.roleCardBack") }),
    wireBack: wireBack ?? standIn("wire-back", CARD_SIZE, { label: missing("game.wireCardBack") }),
    cutters,
  }
}
