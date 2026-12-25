import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import type { MailMessage } from "../lib/mail-layout"
import { mailAvailable, sendMail } from "./mail"

const message: MailMessage = {
  to: "marly@example.com",
  template: "account-closed",
  variables: { greeting: "Hi @Marly,", link: "https://playboardgamesonline.app/auth/reopen-account?u=1&t=2", until: "16 November 2026" },
  subject: "Your account is closed",
  text: "Open https://playboardgamesonline.app/auth/reopen-account?u=1&t=2",
  html: "<p>Open</p>",
}
const ids = { "account-closed": "cm_closed", "email-code": "cm_code", "game-launch": "cm_launch", "feedback-fixed": "cm_fixed", "friend-request": "cm_friend", "terms-update": "cm_terms", "confirm-signup": "cm_signup", "change-email": "cm_change" }
const logger = () => ({ info: vi.fn(), error: vi.fn() })

describe("sendMail", () => {
  it("posts the template's id and its values to Loops with the key of the app, and says it was sent", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ id: "49a3999c" }), { status: 200 }))
    const result = await sendMail(message, { fetcher: fetcher as unknown as typeof fetch, env: { LOOPS_API_KEY: "  loops_test_key  ", NODE_ENV: "production" }, log: logger(), ids })
    expect(result).toBe("sent")
    expect(fetcher).toHaveBeenCalledTimes(1)
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe("https://app.loops.so/api/v1/transactional")
    expect(init.method).toBe("POST")
    expect(init.headers).toEqual({ Authorization: "Bearer loops_test_key", "Content-Type": "application/json", "User-Agent": "pbgo-web" })
    expect(JSON.parse(init.body as string)).toEqual({ transactionalId: "cm_closed", email: message.to, dataVariables: message.variables })
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it("says it failed when Loops refuses, and logs the status and nothing of the message", async () => {
    const log = logger()
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ success: false, message: "Bad email marly@example.com" }), { status: 400 }))
    expect(await sendMail(message, { fetcher: fetcher as unknown as typeof fetch, env: { LOOPS_API_KEY: "k", NODE_ENV: "production" }, log, ids })).toBe("failed")
    expect(log.error).toHaveBeenCalledWith("Mail refused: Loops answered 400")
    expect(JSON.stringify([log.info.mock.calls, log.error.mock.calls])).not.toContain("marly@example.com")
  })

  it("says it failed when Loops does not answer, and logs the kind of error and nothing else", async () => {
    const log = logger()
    const fetcher = vi.fn(async () => {
      throw new DOMException("The operation timed out marly@example.com", "TimeoutError")
    })
    expect(await sendMail(message, { fetcher: fetcher as unknown as typeof fetch, env: { LOOPS_API_KEY: "k" }, log, ids })).toBe("failed")
    expect(log.error).toHaveBeenCalledWith("Mail not sent: TimeoutError")
  })

  it("sends nothing and prints nothing in production with no key, or no id for the template", async () => {
    const log = logger()
    const fetcher = vi.fn()
    const deps = { fetcher: fetcher as unknown as typeof fetch, log }
    expect(await sendMail(message, { ...deps, env: { NODE_ENV: "production" }, ids })).toBe("unavailable")
    expect(await sendMail(message, { ...deps, env: { NODE_ENV: "production", LOOPS_API_KEY: "   " }, ids })).toBe("unavailable")
    expect(await sendMail(message, { ...deps, env: { NODE_ENV: "production", LOOPS_API_KEY: "k" }, ids: { ...ids, "account-closed": "" } })).toBe("unavailable")
    expect(fetcher).not.toHaveBeenCalled()
    expect(log.info).not.toHaveBeenCalled()
    expect(log.error).not.toHaveBeenCalled()
  })

  it("prints the e-mail on a development server with no key, so that the flow can be tried without sending anything", async () => {
    const log = logger()
    const fetcher = vi.fn()
    expect(await sendMail(message, { fetcher: fetcher as unknown as typeof fetch, env: { NODE_ENV: "development" }, log, ids })).toBe("logged")
    expect(fetcher).not.toHaveBeenCalled()
    const printed = String(log.info.mock.calls[0]?.[0])
    expect(printed).toContain("LOOPS_API_KEY is not set")
    expect(printed).toContain(`To: ${message.to}`)
    expect(printed).toContain(message.text)
  })

  it("prints it too when the template has no id yet", async () => {
    const log = logger()
    expect(await sendMail(message, { fetcher: vi.fn() as unknown as typeof fetch, env: { LOOPS_API_KEY: "k" }, log, ids: { ...ids, "account-closed": "" } })).toBe("logged")
    expect(String(log.info.mock.calls[0]?.[0])).toContain('the "account-closed" template has no id in Loops yet')
  })
})

describe("mailAvailable", () => {
  it("is true with a key and every id, or on a development server that prints the e-mail, and false in production without them", () => {
    expect(mailAvailable({ LOOPS_API_KEY: "k", NODE_ENV: "production" }, ids)).toBe(true)
    expect(mailAvailable({ NODE_ENV: "development" }, ids)).toBe(true)
    expect(mailAvailable({}, ids)).toBe(true)
    expect(mailAvailable({ NODE_ENV: "production" }, ids)).toBe(false)
    expect(mailAvailable({ NODE_ENV: "production", LOOPS_API_KEY: "  " }, ids)).toBe(false)
    expect(mailAvailable({ NODE_ENV: "production", LOOPS_API_KEY: "k" }, { ...ids, "email-code": "" })).toBe(false)
    // a route asks for the templates it sends: one that is not pushed yet stops nothing else
    expect(mailAvailable({ NODE_ENV: "production", LOOPS_API_KEY: "k" }, { ...ids, "friend-request": "" }, ["account-closed"])).toBe(true)
    expect(mailAvailable({ NODE_ENV: "production", LOOPS_API_KEY: "k" }, { ...ids, "friend-request": "" }, ["friend-request"])).toBe(false)
  })
})
