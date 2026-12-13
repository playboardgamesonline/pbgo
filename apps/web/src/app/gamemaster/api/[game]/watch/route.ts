import * as core from "@pbgo/core/routes/gamemaster/watch/route"
import { gamemasterRoute } from "@pbgo/games"

export const dynamic = "force-dynamic"

export const GET = gamemasterRoute(core.GET)
