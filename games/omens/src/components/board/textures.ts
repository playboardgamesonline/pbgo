"use client"

import { CARD_KEYS, type CardKey } from "@omens/engine"
import { useTexture } from "@react-three/drei"
import { type CardSize, paintFace } from "@pbgo/table"
import { useMemo } from "react"
import type { Texture } from "three"
import back from "./art/back.jpg"
import cards from "./art/cards.jpg"
import teams from "./art/teams.png"
import { CARD } from "./layout"

/** The pictures of the game are those of the edition on sale, put side by side in three files that this cuts. Nothing is drawn here. `CLAUDE.md` says where they come from */

export const CARD_SIZE: CardSize = CARD
const FILES = [cards.src, back.src, teams.src]

/** The picture at `column` and `row` of a file of `columns` across and `rows` down */
function cut(key: string, size: CardSize, file: HTMLImageElement, [column, row]: readonly [number, number], [columns, rows]: readonly [number, number], across: number): Texture {
  const [w, h] = [file.naturalWidth / columns, file.naturalHeight / rows]
  return paintFace(`omens:${key}:${column}:${row}`, size, (g, width, height) => g.drawImage(file, column * w, row * h, w, h, 0, 0, width, height), across)
}

export type Faces = {
  face: (key: CardKey) => Texture
  back: Texture
  /** The disc of a team (`symbolOf`), plain, or in its laurels once the team has won a round: the two sides of its aid cards */
  team: (symbol: number, laurels: boolean) => Texture
}

/** The faces of the cards, their back and the symbols of the teams. It suspends until the files are in */
export function useFaces(): Faces {
  const files = useTexture(FILES)
  return useMemo(() => {
    const [cardFile, backFile, teamFile] = files.map(({ image }) => image as HTMLImageElement) as [HTMLImageElement, HTMLImageElement, HTMLImageElement]
    return {
      face: (key) => {
        const at = CARD_KEYS.indexOf(key)
        return cut("card", CARD_SIZE, cardFile, [at % 7, Math.floor(at / 7)], [7, 5], 500)
      },
      back: cut("back", CARD_SIZE, backFile, [0, 0], [1, 1], 500),
      team: (symbol, laurels) => cut("team", { width: 1, height: 1 }, teamFile, [symbol, laurels ? 1 : 0], [3, 2], 256),
    }
  }, [files])
}
