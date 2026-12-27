import type { SeedDoc } from "@pbgo/content-kit"
import { buildCards } from "./cards.ts"
import { buildSettings } from "./settings.ts"
import { buildTexts } from "./texts.ts"

export const GAME_ID = "game"

/** Every document the seed manages, as fresh objects. The `game` document holds pictures only, which come with the art */
export const buildSeedDocs = (): SeedDoc[] => [...buildCards(), { _id: GAME_ID, _type: "game" }, buildSettings(), buildTexts()]
