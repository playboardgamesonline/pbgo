import { catalogBggIds } from "@pbgo/catalog/server"
import * as core from "@pbgo/core/routes/api/hub/bgg/route"

// The games of BoardGameGeek under the results of the search: it reads the address of the request, so never static. Which games the platform has comes from the hub's catalog, which core cannot read
export const dynamic = "force-dynamic"

export const GET = core.getBggGames(catalogBggIds)
