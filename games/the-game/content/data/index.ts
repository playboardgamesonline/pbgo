import type { SeedDoc } from "@pbgo/content-kit"
import { buildCards } from "./cards.ts"
import { buildGame } from "./game.ts"
import { buildSettings } from "./settings.ts"
import { buildTexts } from "./texts.ts"

/** Every document the seed of The Game manages, as fresh objects */
export const buildSeedDocs = (): SeedDoc[] => [...buildCards(), buildGame(), buildSettings(), buildTexts()]
