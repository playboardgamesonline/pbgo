import * as core from "@pbgo/core/routes/api/hub/newsletter/route"

// Whether a signed-in member gets the newsletter, and the switch of it: they read the visitor's session and the database, so never static
export const dynamic = "force-dynamic"

export const GET = core.GET
export const POST = core.POST
