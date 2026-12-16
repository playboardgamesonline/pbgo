import { cookies } from "next/headers"
import { EMAIL_CODE_TTL_SECONDS, checkAddEmail, cleanEmailCode } from "@pbgo/accounts"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { createAdminClient, getAccount } from "@pbgo/accounts/server"
import type { EmailCodeMailInput } from "../../../../../lib/email-code-mail"
import { requestMailLanguage } from "../../../../../lib/mail-language"
import type { MailMessage } from "../../../../../lib/mail-layout"
import { ApiError, assertSameOrigin, handle, readJson } from "../../../../../server/api"
import { EMAIL_CODE_COOKIE, EMAIL_CODE_COOKIE_PATH, checkPendingCode, newEmailCode, pendingCode } from "../../../../../server/email-code"
import { mailAvailable, sendMail } from "../../../../../server/mail"
import { usernameOf } from "../../../../../server/profiles"
import { rateLimit } from "../../../../../server/rate-limit"

/** What the app tells the route to compose: the new address, the member's name and the code. */
export type ComposeEmailCodeMail = (input: EmailCodeMailInput) => MailMessage

/**
 * `POST /api/hub/account/email`: a signed-in member whose account has no e-mail address (one made with Steam, whose address is the stand-in that no mail reaches) adds an address and a password to it (docs/accounts.md, "Adding an address").
 * Then they can sign in with them, and delete their account themselves (PLT-36 sends the link that reopens it to that address). It is not a game's route. Both steps act on the strength of the session's cookies, so a request from another
 * site is refused (403 `CROSS_ORIGIN`), and the account is the session's, never one the body names. The body says the step (`intent`):
 * - `send` (`{ email, password, confirm }`): the fields are judged as the window judges them, a code of six digits is e-mailed to the address and the browser keeps a signed cookie of it (`server/email-code.ts`). Nothing is written to the
 *   account yet. Whether the address belongs to another account is not told here, so that the route says nothing of who has an account.
 * - `verify` (`{ email, password, confirm, code }`): the code is checked against the cookie (the same account, the same address, in time), then the address, confirmed, and the password are written on the account in one call of
 *   Supabase Auth's admin API, which turns the account's stand-in e-mail identity into the real one. An address another account holds is refused then (409 `EMAIL_UNAVAILABLE`), once the code proved the member reads it.
 * The demo account of development is in no database: it is told as done and nothing is sent or written.
 */
export function addEmailRoute(compose: ComposeEmailCodeMail) {
  return handle(async (request: Request) => {
    assertSameOrigin(request)
    const body = await readJson<Record<string, unknown>>(request)
    if (body.intent !== "send" && body.intent !== "verify") throw new ApiError("INVALID_REQUEST")
    await rateLimit(null, request, body.intent === "send" ? "emailCodeSend" : "emailCodeVerify")

    const account = await getAccount()
    if (!account) throw new ApiError("NOT_SIGNED_IN", 401)
    if (account.email !== null) throw new ApiError("HAS_EMAIL", 409)
    const fields = checkAddEmail({ email: text(body.email), password: text(body.password), confirm: text(body.confirm) })
    if (!fields.ok) throw new ApiError(fields.problems.email ? "INVALID_EMAIL" : "INVALID_PASSWORD")
    if (isDemoAccount(account)) return { ok: true }

    if (body.intent === "send") {
      if (!mailAvailable(undefined, undefined, ["email-code"])) throw new ApiError("MAIL_UNAVAILABLE", 503)
      const code = newEmailCode()
      const cookie = pendingCode(account.id, fields.email, code)
      if (!cookie) throw new ApiError("MAIL_UNAVAILABLE", 503)
      const sent = await sendMail(compose({ to: fields.email, name: await usernameOf(account), language: requestMailLanguage(account, request), code }))
      if (sent === "unavailable") throw new ApiError("MAIL_UNAVAILABLE", 503)
      if (sent === "failed") throw new ApiError("MAIL_FAILED", 502)
      const secure = new URL(request.url).protocol === "https:"
      ;(await cookies()).set(EMAIL_CODE_COOKIE, cookie, { httpOnly: true, sameSite: "strict", secure, path: EMAIL_CODE_COOKIE_PATH, maxAge: EMAIL_CODE_TTL_SECONDS })
      return { ok: true }
    }

    const code = cleanEmailCode(body.code)
    if (!code) throw new ApiError("CODE_WRONG")
    const store = await cookies()
    const checked = checkPendingCode(store.get(EMAIL_CODE_COOKIE)?.value, account.id, code)
    if (checked.status === "expired") throw new ApiError("CODE_EXPIRED", 410)
    if (checked.status === "wrong" || checked.email !== fields.email.toLowerCase()) throw new ApiError("CODE_WRONG")

    const admin = createAdminClient()
    if (!admin) throw new ApiError("MAIL_UNAVAILABLE", 503)
    const { error } = await admin.auth.admin.updateUserById(account.id, { email: checked.email, email_confirm: true, password: text(body.password) })
    if (error) {
      // Supabase Auth says little more than "Error updating user" for an address another account holds; nothing of what it said is logged, nor the address
      console.warn(`[api/hub/account/email] the address could not be written (${error.status ?? "no status"})`)
      throw new ApiError("EMAIL_UNAVAILABLE", 409)
    }
    store.delete({ name: EMAIL_CODE_COOKIE, path: EMAIL_CODE_COOKIE_PATH })
    return { ok: true }
  })
}

const text = (value: unknown): string => (typeof value === "string" ? value : "")
