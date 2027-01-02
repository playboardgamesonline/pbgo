import * as core from "@pbgo/core/routes/api/hub/wishes/route"

// The games a visitor would like to play here: they read the session and the database, so never static
export const dynamic = "force-dynamic"

export const GET = core.GET
export const POST = core.POST
