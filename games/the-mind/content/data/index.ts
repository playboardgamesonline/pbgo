import type { SeedDoc } from "@pbgo/content-kit"
import { buildGame } from "./game.ts"
import { buildLevels } from "./levels.ts"
import { buildSettings } from "./settings.ts"
import { buildTexts } from "./texts.ts"

/** Every document the seed of The Mind manages, as fresh objects */
export const buildSeedDocs = (): SeedDoc[] => [...buildLevels(), buildGame(), buildSettings(), buildTexts()]
