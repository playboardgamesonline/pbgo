import { verifyLoopsWebhook, newsletterWithdrawalOf, type LoopsEvent } from "../../../../lib/loops-webhook"
import { LOOPS_LISTS } from "../../../../lib/newsletter"
import { ApiError, handle } from "../../../../server/api"
import { withdrawNewsletter } from "../../../../server/newsletter"
import { rateLimit } from "../../../../server/rate-limit"

/**
 * `POST /api/hub/loops-webhook`: the events Loops sends (Settings › Webhooks: `contact.unsubscribed` and `contact.mailingList.unsubscribed`). A member who unsubscribes from the foot of a newsletter has their consent taken back here
 * (`withdrawn_from: "email"`), so that the settings say so and nothing puts them back on the list. Signed with `LOOPS_WEBHOOK_SECRET`: an event that is not Loops' is 401, and without the secret the route is 503. Any other event is
 * answered and ignored.
 */
export const POST = handle(async (request: Request) => {
  await rateLimit(null, request, "loopsWebhook")
  const secret = process.env.LOOPS_WEBHOOK_SECRET?.trim()
  if (!secret) throw new ApiError("WEBHOOK_UNAVAILABLE", 503)
  const body = await request.text()
  const headers = { id: request.headers.get("webhook-id"), timestamp: request.headers.get("webhook-timestamp"), signature: request.headers.get("webhook-signature") }
  if (!verifyLoopsWebhook(secret, headers, body)) throw new ApiError("WEBHOOK_INVALID", 401)
  let event: LoopsEvent
  try {
    event = JSON.parse(body) as LoopsEvent
  } catch {
    throw new ApiError("WEBHOOK_INVALID", 400)
  }
  const userId = newsletterWithdrawalOf(event, LOOPS_LISTS.newsletter)
  if (userId) await withdrawNewsletter({ userId }, "email")
  return { ok: true }
})
