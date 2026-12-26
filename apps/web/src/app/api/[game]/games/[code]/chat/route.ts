import * as core from "@pbgo/core/routes/api/games/[code]/chat/route"
import { gameRoute } from "@pbgo/games"

export const POST = gameRoute(core.POST)
export const GET = gameRoute(core.GET)
