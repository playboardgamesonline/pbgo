import { CATALOGUE, type CardId } from "@schadenfreude/engine"
import { MISSING_WORDS, type Words } from "./words"

export type MarkerName = "archer" | "witch" | "knight" | "queen" | "viking"

/** The pictures of the board by their address: null for one that Sanity does not have, which the table shows as the kit's mark of a missing picture */
export type Pictures = {
  faces: Record<CardId, string | null>
  back: string | null
  track: string | null
  markers: Record<MarkerName, string | null>
  /** The reference card of each marker's player, its side for four and five players */
  aids: Record<MarkerName, string | null>
  /** One repeat of the pattern of the cloth */
  motif: string | null
}

/** What the server gives the board (`loadGameData`) */
export type ClientCatalog = { pictures: Pictures; words: Words }

/** With no Sanity project, or when it cannot be read: every card is the kit's mark of a missing picture, which can still be played */
export const MISSING_CATALOG: ClientCatalog = {
  pictures: {
    faces: Object.fromEntries(CATALOGUE.map(({ id }) => [id, null])) as Record<CardId, null>,
    back: null,
    track: null,
    markers: { archer: null, witch: null, knight: null, queen: null, viking: null },
    aids: { archer: null, witch: null, knight: null, queen: null, viking: null },
    motif: null,
  },
  words: MISSING_WORDS,
}
