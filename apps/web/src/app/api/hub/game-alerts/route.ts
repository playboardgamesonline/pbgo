import { catalogGameNames } from "@pbgo/catalog/server"
import { memberLocale } from "@/lib/i18n/member-locale"
import * as core from "@pbgo/core/routes/api/hub/game-alerts/route"

// The games a member asked to be told about by e-mail when they go live: they read the visitor's session and the database, so never static. The game's name and whether it is live come from the hub's catalog, which core cannot read
export const dynamic = "force-dynamic"

export const GET = core.getGameAlerts(async (slugs) => catalogGameNames(slugs, await memberLocale()))
export const POST = core.postGameAlert(catalogGameNames)
