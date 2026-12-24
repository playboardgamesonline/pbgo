import { isDemoAccount } from "@pbgo/accounts/demo"
import { isPlatformLanguage } from "@pbgo/accounts/language"
import { getAccount } from "@pbgo/accounts/server"
import { TERMS_VERSION, termsAsk } from "../../../../lib/terms"
import { ApiError, assertSameOrigin, handle, readJson } from "../../../../server/api"
import { isMissingTable } from "../../../../server/db-error"
import { rateLimit } from "../../../../server/rate-limit"
import { acceptTerms, hasAcceptedTerms } from "../../../../server/terms"

const NOTHING = { version: TERMS_VERSION, due: false, required: false }

/**
 * `GET /api/hub/terms`: whether the signed-in member is asked to accept the terms in force, `{ "version": "2026-12-28", "due": true, "required": false }`. `required`: they cannot put it off any more. 401 `NOT_SIGNED_IN`; the demo account is asked nothing, and neither is anybody where migration 0038 is not applied, since no answer could be kept.
 */
export const GET = handle(async (request: Request) => {
  await rateLimit(null, request, "termsRead")
  const account = await getAccount()
  if (!account) throw new ApiError("NOT_SIGNED_IN", 401)
  if (isDemoAccount(account)) return NOTHING
  // Most visits end here, with no read of the database
  if (!termsAsk({ createdAt: account.createdAt, accepted: false }, Date.now()).due) return NOTHING
  try {
    const ask = termsAsk({ createdAt: account.createdAt, accepted: await hasAcceptedTerms(account.id) }, Date.now())
    if (!ask.due) return NOTHING
    return { version: TERMS_VERSION, ...ask }
  } catch (error) {
    if (isMissingTable(error as { code?: string })) return NOTHING
    throw error
  }
})

/**
 * `POST /api/hub/terms` `{ "version": "2026-12-28", "locale": "fr" }`: the member accepts the version they read, which must be the one in force (409 `TERMS_OUTDATED`: a tab left open). It never subscribes them to the newsletter. Origin
 * check, 401 `NOT_SIGNED_IN`, 503 `TERMS_UNAVAILABLE` where migration 0038 is not applied; the demo account writes nothing.
 */
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  await rateLimit(null, request, "termsAccept")
  const account = await getAccount()
  if (!account) throw new ApiError("NOT_SIGNED_IN", 401)
  const { version, locale } = await readJson<{ version?: unknown; locale?: unknown }>(request)
  if (typeof version !== "string") throw new ApiError("TERMS_INVALID")
  if (version !== TERMS_VERSION) throw new ApiError("TERMS_OUTDATED", 409)
  if (isDemoAccount(account)) return { accepted: true }
  try {
    await acceptTerms(account.id, isPlatformLanguage(locale) ? locale : "en")
  } catch (error) {
    if (isMissingTable(error as { code?: string })) throw new ApiError("TERMS_UNAVAILABLE", 503)
    throw error
  }
  return { accepted: true }
})
