import type { SeedDoc } from "@pbgo/content-kit"
import { buildSets } from "./disc-sets.ts"
import { buildGame } from "./game.ts"
import { buildSettings } from "./settings.ts"
import { buildTexts } from "./texts.ts"

/** Every document the Skull seed manages, as fresh objects: a run clones and completes them. */
export const buildSeedDocs = (): SeedDoc[] => [...buildSets(), buildGame(), buildSettings(), buildTexts()]
