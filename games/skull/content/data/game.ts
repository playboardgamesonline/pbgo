import type { SeedDoc } from "@pbgo/content-kit"

export const GAME_ID = "game"

/** The `game` singleton holds pictures only, which come with the art: the seed creates it empty, for the slots to fill */
export const buildGame = (): SeedDoc => ({ _id: GAME_ID, _type: "game" })
