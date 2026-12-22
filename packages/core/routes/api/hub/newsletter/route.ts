import { isDemoAccount } from "@pbgo/accounts/demo"
import { getAccount } from "@pbgo/accounts/server"
import { consentIn, NEWSLETTER_CONSENTS } from "../../../../lib/consents"
import { ApiError, assertSameOrigin, handle, readJson } from "../../../../server/api"
import { isMissingTable } from "../../../../server/db-error"
import { claimSignupNewsletter, readNewsletter, subscribeNewsletter, withdrawNewsletter } from "../../../../server/newsletter"
import { rateLimit } from "../../../../server/rate-limit"

/** The table is missing where migration 0031 is not applied yet: the routes say so with a 503, and the switch says the choice cannot be kept for now. */
async function unlessMissing<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (isMissingTable(error as { code?: string })) throw new ApiError("NEWSLETTER_UNAVAILABLE", 503)
    throw error
  }
}

/** `GET /api/hub/newsletter`: whether the signed-in member gets the newsletter, `{ "on": true, "since": "…" }`. 401 `NOT_SIGNED_IN`; the demo account gets none. */
export const GET = handle(async (request: Request) => {
  await rateLimit(null, request, "newsletterRead")
  const account = await getAccount()
  if (!account) throw new ApiError("NOT_SIGNED_IN", 401)
  if (isDemoAccount(account)) return { on: false, since: null }
  return unlessMissing(() => readNewsletter(account.id))
})

/**
 * `POST /api/hub/newsletter`: a signed-in member turns the newsletter on (`{ "on": true, "source": "settings" }`, the switch of the settings, or `"source": "signup"`, the box of the sign-up claimed once the address is confirmed, which subscribes only an account whose sign-up ticked it) or off (`"on": false`). The
 * request must come from this site, and the words agreed to are the server's (`NEWSLETTER_CONSENTS`, in the language of the page: `locale`), never the browser's. An account with no confirmed address cannot get it (409 `NEWSLETTER_NO_EMAIL`). 401 `NOT_SIGNED_IN`, 503
 * `NEWSLETTER_UNAVAILABLE` where migration 0031 is not applied; the demo account writes nothing. The answer is `{ "on": true | false }`.
 */
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  await rateLimit(null, request, "newsletter")
  const account = await getAccount()
  if (!account) throw new ApiError("NOT_SIGNED_IN", 401)
  const { on, source, locale } = await readJson<{ on?: unknown; source?: unknown; locale?: unknown }>(request)
  if (typeof on !== "boolean") throw new ApiError("NEWSLETTER_INVALID")
  if (isDemoAccount(account)) return { on }
  if (!on) {
    await unlessMissing(() => withdrawNewsletter({ userId: account.id, email: account.email }, "settings"))
    return { on: false }
  }
  // The box of the sign-up is claimed from the account's metadata, where the sign-up wrote it: a browser cannot make a consent of the sign-up out of nothing
  if (source === "signup") return { on: await unlessMissing(() => claimSignupNewsletter(account.id)) }
  if (!account.email) throw new ApiError("NEWSLETTER_NO_EMAIL", 409)
  const email = account.email
  await unlessMissing(() => subscribeNewsletter({ userId: account.id, email }, "settings", consentIn(NEWSLETTER_CONSENTS, locale)))
  return { on: true }
})
