import { composeAuthMails, type AuthHookPayload } from "../../../../lib/auth-mail-templates"
import { verifyStandardWebhook } from "../../../../lib/loops-webhook"
import type { MailMessage, MailSite } from "../../../../lib/mail-layout"
import { ApiError, handle } from "../../../../server/api"
import { sendMail, type MailResult } from "../../../../server/mail"
import { rateLimit } from "../../../../server/rate-limit"

export type AuthMailSite = MailSite & { supabaseUrl: string }
export type AuthMailDeps = { send?: (mail: MailMessage) => Promise<MailResult>; env?: { SUPABASE_AUTH_HOOK_SECRET?: string; [key: string]: string | undefined } }

/**
 * `POST /api/hub/auth-mail`: Supabase Auth's Send Email hook (Authentication › Hooks of each project). Supabase calls it in place of sending its own e-mails, signed the way of Standard Webhooks with `SUPABASE_AUTH_HOOK_SECRET`
 * (`v1,whsec_…`, the secret Supabase shows): a call that is not Supabase's is 401, and without the secret the route is 503, which Supabase tells the visitor as an e-mail that could not be sent. The e-mails go through Loops' API in the
 * member's language (`composeAuthMails`); one that Loops refuses makes the answer 502, so that the sign-up says so and the visitor can ask again. A kind of e-mail the site does not use is answered and not sent. docs/accounts.md,
 * "The e-mails".
 */
export const authMailRoute = (site: AuthMailSite, { send = (mail) => sendMail(mail), env = process.env }: AuthMailDeps = {}) =>
  handle(async (request: Request) => {
    await rateLimit(null, request, "authMailHook")
    const secret = env.SUPABASE_AUTH_HOOK_SECRET?.trim()
    if (!secret) throw new ApiError("HOOK_UNAVAILABLE", 503)
    const body = await request.text()
    const headers = { id: request.headers.get("webhook-id"), timestamp: request.headers.get("webhook-timestamp"), signature: request.headers.get("webhook-signature") }
    if (!verifyStandardWebhook(secret, headers, body)) throw new ApiError("HOOK_INVALID", 401)
    let payload: AuthHookPayload
    try {
      payload = JSON.parse(body) as AuthHookPayload
      if (!payload?.user || !payload?.email_data) throw new Error()
    } catch {
      throw new ApiError("HOOK_INVALID", 400)
    }
    const results = await Promise.all(composeAuthMails(site, payload).map(send))
    if (results.some((result) => result === "failed" || result === "unavailable")) throw new ApiError("MAIL_FAILED", 502)
    return {}
  })
