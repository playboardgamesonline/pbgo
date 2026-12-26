import * as core from "@pbgo/core/routes/api/games/[code]/kick/route"
import { gameRoute } from "@pbgo/games"

export const POST = gameRoute(core.POST)
