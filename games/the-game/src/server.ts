import "server-only"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { getClientCatalog } from "./sanity/catalog-client"

/** The game for @pbgo/core, server side: the shared part and the data loader. */
export * from "./index"

/** The pictures and the words given to the board, from the game's Sanity project */
export const loadGameData = (ctx: LoaderContext) => getClientCatalog(ctx)
