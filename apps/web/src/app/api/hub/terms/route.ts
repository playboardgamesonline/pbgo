import * as core from "@pbgo/core/routes/api/hub/terms/route"

// Whether a signed-in member is asked to accept the terms in force, and their answer: they read the visitor's session and the database, so never static
export const dynamic = "force-dynamic"

export const GET = core.GET
export const POST = core.POST
