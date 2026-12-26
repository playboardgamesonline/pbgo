import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { GAME_ID } from "./game.ts"

// Every image the Yam's content can take, and where it goes: a mat, optional. The dice are the kit's and the sheet is drawn by the table, so the game needs no picture. See docs/content-pipeline.md.
export const ART_SLOTS: ArtSlot[] = [{ name: "mat", label: "Table mat (optional)", maxSize: 2400, docId: GAME_ID, place: setField("mat") }]
