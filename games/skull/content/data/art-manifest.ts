import type { ArtSlot } from "@pbgo/content-kit"
import { setField } from "@pbgo/content-kit"
import { SETS } from "../../src/lib/sets.ts"
import { setId } from "./disc-sets.ts"
import { GAME_ID } from "./game.ts"
import { SETTINGS_ID } from "./settings.ts"

/** The five pictures of a set: the end of the file's name, the field, what it is */
const SIDES = [
  ["back", "back", "Back of the discs"],
  ["flower", "flower", "Flower"],
  ["skull", "skull", "Skull"],
  ["mat", "mat", "Mat"],
  ["mat-flower", "matFlower", "Mat, flower side"],
] as const

/** Every image of the content, a file named after its slot (`rose-back.webp`, `lotus-mat-flower.webp`, `disc.webp`, `motif.webp`, `logo.webp`). The art folder is outside the repo, passed with an absolute `--art-dir` */
export const ART_SLOTS: ArtSlot[] = [
  ...SETS.flatMap(({ key, title }) => SIDES.map(([file, field, label]): ArtSlot => ({ name: `${key}-${file}`, label: `${title} · ${label}`, ratio: [1, 1], maxSize: 1400, docId: setId(key), place: setField(field) }))),
  { name: "disc", label: "Small disc of the round", ratio: [1, 1], maxSize: 512, docId: GAME_ID, place: setField("disc") },
  { name: "motif", label: "Pattern of the cloth", ratio: [1, 1], maxSize: 2048, docId: GAME_ID, place: setField("motif") },
  { name: "logo", label: "Logo", maxSize: 1400, docId: SETTINGS_ID, place: setField("logo") },
]
