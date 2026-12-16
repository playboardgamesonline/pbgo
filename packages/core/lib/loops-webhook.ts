import { createHmac, timingSafeEqual } from "node:crypto"

// The webhook of Loops (Settings › Webhooks in its dashboard, `/api/hub/loops-webhook`): Loops signs each event with the secret it shows there (`LOOPS_WEBHOOK_SECRET`), the way of Standard Webhooks. Pure, so that the check is tested.

/** How old an event may be: older, it is a replay. */
export const WEBHOOK_TOLERANCE_SECONDS = 5 * 60

/**
 * Whether the event is Loops': the HMAC-SHA256 of `<id>.<timestamp>.<body>` with the secret (its `v1,` and `whsec_` taken off, the rest base64: Supabase's hooks write `v1,whsec_…`, Loops `whsec_…`), against any of the `v1,<base64>` signatures of the header (two for a day after the secret is changed), and
 * a timestamp within five minutes of now.
 */
export function verifyLoopsWebhook(secret: string, headers: { id: string | null; timestamp: string | null; signature: string | null }, body: string, now = Date.now()): boolean {
  const { id, timestamp, signature } = headers
  if (!secret || !id || !timestamp || !signature || !/^\d+$/.test(timestamp)) return false
  if (Math.abs(now / 1000 - Number(timestamp)) > WEBHOOK_TOLERANCE_SECONDS) return false
  const key = Buffer.from(secret.replace(/^v1,/, "").replace(/^whsec_/, ""), "base64")
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest()
  return signature.split(" ").some((part) => {
    const [version, value] = part.split(",")
    if (version !== "v1" || !value) return false
    const given = Buffer.from(value, "base64")
    return given.length === expected.length && timingSafeEqual(given, expected)
  })
}

/** An event of Loops, as much of it as we read. */
export type LoopsEvent = { eventName?: string; contactIdentity?: { userId?: string | null; email?: string | null }; mailingList?: { id?: string } }

/** The member whose newsletter an event ends, or null: an unsubscribe from the whole audience, or from the "Newsletter" list. The contact is the member's id (`userId`), which is how we made it. */
export function newsletterWithdrawalOf(event: LoopsEvent, newsletterList: string): string | null {
  const userId = event.contactIdentity?.userId
  if (!userId) return null
  if (event.eventName === "contact.unsubscribed") return userId
  if (event.eventName === "contact.mailingList.unsubscribed" && newsletterList && event.mailingList?.id === newsletterList) return userId
  return null
}

/** The same check for any sender that signs the way of Standard Webhooks (Supabase Auth's hooks). */
export const verifyStandardWebhook = verifyLoopsWebhook
