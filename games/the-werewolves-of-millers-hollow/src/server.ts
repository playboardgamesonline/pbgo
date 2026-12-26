import "server-only"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { getClientCatalog } from "./sanity/catalog-client"

/**
 * The game for @pbgo/core, server side. Optional exports: `loadSetupData` (data given to `GAME.setup`),
 * `loadGameData` (`data` prop of the board), `ROUTES` (the game's own API routes, under /api/<slug>/games/<code>/<route>).
 */
export * from "./index"

/** The catalog given to the board: the faces of the characters and the back of the cards, from the game's Sanity project. */
export const loadGameData = (ctx: LoaderContext) => getClientCatalog(ctx)
