import { checkCatalogSlugs } from "@pbgo/catalog/server"
import * as core from "@pbgo/core/routes/api/hub/favorites/route"

// The games a member starred: they read the visitor's session and the database, so never static. A game is checked against the hub's catalog, which core cannot read
export const dynamic = "force-dynamic"

export const GET = core.GET
export const POST = core.postFavorite(checkCatalogSlugs)
