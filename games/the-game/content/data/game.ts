import type { SeedDoc } from "@pbgo/content-kit"

export const GAME_ID = "game"

/** It holds pictures only, which come with the art */
export const buildGame = (): SeedDoc => ({ _id: GAME_ID, _type: "game" })
