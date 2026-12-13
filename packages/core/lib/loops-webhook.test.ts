import { createHmac } from "node:crypto"
import { describe, expect, it } from "vitest"
import { newsletterWithdrawalOf, verifyLoopsWebhook } from "./loops-webhook"

const KEY = Buffer.from("a secret of thirty-two bytes!!!!")
const SECRET = `whsec_${KEY.toString("base64")}`
const NOW = 1_800_000_000_000
const body = JSON.stringify({ eventName: "contact.unsubscribed" })
const sign = (id: string, timestamp: string, text: string, key = KEY) => `v1,${createHmac("sha256", key).update(`${id}.${timestamp}.${text}`).digest("base64")}`
const timestamp = String(NOW / 1000)

describe("the signature of Loops' webhook", () => {
  it("takes an event signed with the secret, among other signatures, within five minutes", () => {
    expect(verifyLoopsWebhook(SECRET, { id: "msg_1", timestamp, signature: sign("msg_1", timestamp, body) }, body, NOW)).toBe(true)
    expect(verifyLoopsWebhook(SECRET, { id: "msg_1", timestamp, signature: `v1,b2xk ${sign("msg_1", timestamp, body)}` }, body, NOW)).toBe(true)
  })

  it("refuses another body, another secret, an old event and a missing header", () => {
    expect(verifyLoopsWebhook(SECRET, { id: "msg_1", timestamp, signature: sign("msg_1", timestamp, body) }, body + " ", NOW)).toBe(false)
    expect(verifyLoopsWebhook(SECRET, { id: "msg_1", timestamp, signature: sign("msg_1", timestamp, body, Buffer.from("another")) }, body, NOW)).toBe(false)
    expect(verifyLoopsWebhook(SECRET, { id: "msg_1", timestamp, signature: sign("msg_1", timestamp, body) }, body, NOW + 6 * 60_000)).toBe(false)
    expect(verifyLoopsWebhook(SECRET, { id: null, timestamp, signature: sign("msg_1", timestamp, body) }, body, NOW)).toBe(false)
    expect(verifyLoopsWebhook("", { id: "msg_1", timestamp, signature: sign("msg_1", timestamp, body) }, body, NOW)).toBe(false)
  })
})

describe("the events that end a member's newsletter", () => {
  it("are an unsubscribe from the audience, or from the Newsletter list, of a contact made from a member", () => {
    expect(newsletterWithdrawalOf({ eventName: "contact.unsubscribed", contactIdentity: { userId: "u-1" } }, "list-n")).toBe("u-1")
    expect(newsletterWithdrawalOf({ eventName: "contact.mailingList.unsubscribed", contactIdentity: { userId: "u-1" }, mailingList: { id: "list-n" } }, "list-n")).toBe("u-1")
  })

  it("are not another list, another event or a contact with no member", () => {
    expect(newsletterWithdrawalOf({ eventName: "contact.mailingList.unsubscribed", contactIdentity: { userId: "u-1" }, mailingList: { id: "list-g" } }, "list-n")).toBeNull()
    expect(newsletterWithdrawalOf({ eventName: "email.delivered", contactIdentity: { userId: "u-1" } }, "list-n")).toBeNull()
    expect(newsletterWithdrawalOf({ eventName: "contact.unsubscribed", contactIdentity: { email: "a@example.com" } }, "list-n")).toBeNull()
  })
})
