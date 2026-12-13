import * as core from "@pbgo/core/routes/gamemaster/feedback/route"
import { gamemasterRoute } from "@pbgo/games"
import { feedbackFixedMail } from "@/lib/feedback-fixed-mail"

export const GET = gamemasterRoute(core.GET)
export const PATCH = gamemasterRoute(core.patchFeedback(feedbackFixedMail))
export const DELETE = gamemasterRoute(core.DELETE)
