import { catalogGameNames } from "@pbgo/catalog/server"
import * as core from "@pbgo/core/routes/api/hub/game-alerts/guest/route"

// A guest's request for the e-mail of a launch, sent to Loops: never static
export const dynamic = "force-dynamic"

export const POST = core.postGuestGameAlert(catalogGameNames)
