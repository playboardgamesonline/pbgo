"use client"

import type { TeamKey, WireKey } from "@time-bomb/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, faceResolution, standIn } from "@pbgo/table"
import { use } from "react"
import { CanvasTexture, SRGBColorSpace, type Texture } from "three"
import { type ClientCatalog, type RoleKey, roleKey } from "../../lib/catalog"
import { CARD } from "./layout"

/** Width and height of a card in world units: the same for every card of the game (the faces and the backs of Sanity are 330 by 600) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face: the size of the pictures, so that a card is as sharp as its picture and costs no more memory than it needs */
const ACROSS = 330

/** A picture of Sanity decoded, null when it cannot be loaded: the table then shows a stand-in with the key of what is missing, never a blank. */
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

/** A texture of the colours of a picture */
function textureOf(canvas: HTMLCanvasElement): Texture {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** A card's picture painted at the size of a face: the picture over the whole rectangle (the card's shape cuts the corners, which the owner's files leave transparent) */
async function paintCard(url: string): Promise<Texture | null> {
  const image = await decode(url)
  if (!image) return null
  const { width, height } = faceResolution(CARD_SIZE, ACROSS)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  canvas.getContext("2d")!.drawImage(image, 0, 0, width, height)
  return textureOf(canvas)
}

/** A picture that is no card, painted at its own proportions with nothing behind it: the wire cutters token and the mat. `aspect` is its width over its height */
export type FlatPicture = { texture: Texture; aspect: number }

/** A flat picture of Sanity at its own proportions, `across` pixels wide at the most, null when it cannot be loaded: a plain placeholder is drawn then */
async function paintFlat(url: string, across: number): Promise<FlatPicture | null> {
  const image = await decode(url)
  if (!image || image.naturalWidth <= 0 || image.naturalHeight <= 0) return null
  const aspect = image.naturalWidth / image.naturalHeight
  const canvas = document.createElement("canvas")
  canvas.width = Math.min(across, image.naturalWidth)
  canvas.height = Math.round(canvas.width / aspect)
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return { texture: textureOf(canvas), aspect }
}

type Pictures = {
  roles: Partial<Record<RoleKey, Texture | null>>
  wires: Partial<Record<WireKey, Texture | null>>
  roleBack: Texture | null
  wireBack: Texture | null
  cutters: FlatPicture | null
  mat: FlatPicture | null
}

const loading = new Map<string, Promise<Pictures>>()

/** The pictures of a catalog, loaded once for the page: the same catalog asked for again gets the promise it had. */
function load({ roles, wires, roleBackUrl, wireBackUrl, wireCuttersUrl, matUrl }: ClientCatalog): Promise<Pictures> {
  const key = JSON.stringify([roles, wires, roleBackUrl, wireBackUrl, wireCuttersUrl, matUrl])
  let promise = loading.get(key)
  if (!promise) {
    promise = (async () => {
      const [roleFaces, wireFaces, roleBack, wireBack, cutters, mat] = await Promise.all([
        Promise.all(Object.entries(roles).map(async ([card, url]) => [card, url ? await paintCard(url) : null] as const)),
        Promise.all(Object.entries(wires).map(async ([card, url]) => [card, url ? await paintCard(url) : null] as const)),
        roleBackUrl ? paintCard(roleBackUrl) : null,
        wireBackUrl ? paintCard(wireBackUrl) : null,
        wireCuttersUrl ? paintFlat(wireCuttersUrl, 512) : null,
        // the mat is seen whole and big: its picture is kept at its own size, the rulebook's double page
        matUrl ? paintFlat(matUrl, 2400) : null,
      ])
      return { roles: Object.fromEntries(roleFaces), wires: Object.fromEntries(wireFaces), roleBack, wireBack, cutters, mat }
    })()
    loading.set(key, promise)
  }
  return promise
}

export type Faces = {
  /** The face of a role card, by its team and face: its picture from Sanity, or a stand-in that says `[missing: <key>]` */
  role: (team: TeamKey, face: number) => Texture
  /** The face of a kind of wire card: its picture from Sanity, or a stand-in */
  wire: (kind: WireKey) => Texture
  /** The backs of the role cards and of the wire cards: the pictures of the `game` document, or stand-ins */
  roleBack: Texture
  wireBack: Texture
  /** The wire cutters token and the mat, each null while the `game` document has none: a plain placeholder is drawn then */
  cutters: FlatPicture | null
  mat: FlatPicture | null
}

/**
 * The faces and the backs of the cards, the token and the mat, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half drawn. Every
 * card picture Sanity does not have shows as a stand-in with its key on it, so the gap stays in sight; the game reads what is published, so a picture that is still a draft is missing too.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const pictures = use(load(catalog))
  return {
    role: (team, face) => pictures.roles[roleKey(team, face)] ?? standIn(`role-${team}-${face}`, CARD_SIZE, { label: missing(`roleCards.${team}-${face}.image`) }),
    wire: (kind) => pictures.wires[kind] ?? standIn(`wire-${kind}`, CARD_SIZE, { label: missing(`wireCards.${kind}.image`) }),
    roleBack: pictures.roleBack ?? standIn("role-back", CARD_SIZE, { label: missing("game.roleCardBack") }),
    wireBack: pictures.wireBack ?? standIn("wire-back", CARD_SIZE, { label: missing("game.wireCardBack") }),
    cutters: pictures.cutters,
    mat: pictures.mat,
  }
}
