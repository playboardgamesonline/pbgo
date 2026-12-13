import * as core from "@pbgo/core/routes/gamemaster/launch-mail/route"
import { gamemasterRoute } from "@pbgo/games"
import { launchMail } from "@/lib/launch-mail"

export const GET = gamemasterRoute(core.GET)
export const POST = gamemasterRoute(core.launchMailRoute(launchMail))
