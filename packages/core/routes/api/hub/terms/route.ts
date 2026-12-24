import { hasMailbox } from "@pbgo/accounts"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { isPlatformLanguage } from "@pbgo/accounts/language"
import { getAccount } from "@pbgo/accounts/server"
import { consentIn, NEWSLETTER_CONSENTS } from "../../../../lib/consents"
import { TERMS_VERSION, termsAsk } from "../../../../lib/terms"
import { ApiError, assertSameOrigin, handle, readJson } from "../../../../server/api"
import { isMissingTable } from "../../../../server/db-error"
import { subscribeNewsletter } from "../../../../server/newsletter"
import { rateLimit } from "../../../../server/rate-limit"
import { acceptTerms, hasAcceptedTerms, newsletterUnanswered } from "../../../../server/terms"

const NOTHING = { version: TERMS_VERSION, due: false, required: false, newsletter: false }

/**
 * `GET /api/hub/terms`: whether the signed-in member is asked to accept the terms in force, `{ "version": "2026-12-28", "due": true, "required": false, "newsletter": true }`. `required`: they cannot put it off any more. `newsletter`: the
 * window offers the newsletter too (an address, and never an answer about it before). 401 `NOT_SIGNED_IN`; the demo account is asked nothing, and neither is anybody where migration 0038 is not applied, since no answer could be kept.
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
    return { version: TERMS_VERSION, ...ask, newsletter: hasMailbox(account.email) && (await newsletterUnanswered(account.id)) }
  } catch (error) {
    if (isMissingTable(error as { code?: string })) return NOTHING
    throw error
  }
})

/**
 * `POST /api/hub/terms` `{ "version": "2026-12-28", "newsletter": false, "locale": "fr" }`: the member accepts the version they read, which must be the one in force (409 `TERMS_OUTDATED`: a tab left open). `newsletter` is a separate answer, a
 * box that starts unticked: true subscribes them with the words of the server, and accepting the terms never does. The answer says whether they are subscribed, `{ "accepted": true, "newsletter": false }`: a newsletter that could not be
 * kept does not undo the acceptance. Origin check, 401 `NOT_SIGNED_IN`, 503 `TERMS_UNAVAILABLE` where migration 0038 is not applied; the demo account writes nothing.
 */
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  await rateLimit(null, request, "termsAccept")
  const account = await getAccount()
  if (!account) throw new ApiError("NOT_SIGNED_IN", 401)
  const { version, newsletter, locale } = await readJson<{ version?: unknown; newsletter?: unknown; locale?: unknown }>(request)
  if (typeof version !== "string" || typeof newsletter !== "boolean") throw new ApiError("TERMS_INVALID")
  if (version !== TERMS_VERSION) throw new ApiError("TERMS_OUTDATED", 409)
  if (isDemoAccount(account)) return { accepted: true, newsletter }
  try {
    await acceptTerms(account.id, isPlatformLanguage(locale) ? locale : "en")
  } catch (error) {
    if (isMissingTable(error as { code?: string })) throw new ApiError("TERMS_UNAVAILABLE", 503)
    throw error
  }
  if (!newsletter || !hasMailbox(account.email)) return { accepted: true, newsletter: false }
  try {
    await subscribeNewsletter({ userId: account.id, email: account.email! }, "terms", consentIn(NEWSLETTER_CONSENTS, locale))
    return { accepted: true, newsletter: true }
  } catch (error) {
    console.error("The newsletter agreed to with the terms was not kept:", error)
    return { accepted: true, newsletter: false }
  }
})
