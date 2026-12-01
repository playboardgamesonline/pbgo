import "server-only"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { getClientCatalog } from "./sanity/catalog-client"

/** The game for @pbgo/core, server side: the shared part and the data loader. */
export * from "./index"

/** The catalog given to the board: the faces and the backs of the cards, the wire cutters token, the mat, the names of the teams and of the wire cards and the words of the board, from the game's Sanity project. */
export const loadGameData = (ctx: LoaderContext) => getClientCatalog(ctx)
