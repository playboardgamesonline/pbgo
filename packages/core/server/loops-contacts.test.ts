import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { deleteContact, setListMembership } from "./loops-contacts"

const env = { LOOPS_API_KEY: "a-key-of-loops-for-tests", NODE_ENV: "production" }
const ok = () => vi.fn(async () => new Response("{}", { status: 200 }))
const log = { info: vi.fn(), error: vi.fn() }

describe("the contacts of Loops", () => {
  it("puts a member on a list with their id and address only, and takes them off it", async () => {
    const fetcher = ok()
    expect(await setListMembership({ userId: "u-1", email: "a@example.com" }, "list-n", true, { fetcher, env, log })).toBe("done")
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe("https://app.loops.so/api/v1/contacts/update")
    expect(init.method).toBe("PUT")
    expect(JSON.parse(String(init.body))).toEqual({ userId: "u-1", email: "a@example.com", subscribed: true, mailingLists: { "list-n": true } })
    await setListMembership({ userId: "u-1", email: "a@example.com" }, "list-n", false, { fetcher, env, log })
    expect(JSON.parse(String((fetcher.mock.calls[1] as unknown as [string, RequestInit])[1].body))).toEqual({ userId: "u-1", email: "a@example.com", mailingLists: { "list-n": false } })
  })

  it("does nothing without a key or a list, and says a refusal without the address", async () => {
    const fetcher = ok()
    expect(await setListMembership({ userId: "u-1", email: "a@example.com" }, "list-n", true, { fetcher, env: {}, log })).toBe("skipped")
    expect(await setListMembership({ userId: "u-1", email: "a@example.com" }, "", true, { fetcher, env, log })).toBe("skipped")
    expect(fetcher).not.toHaveBeenCalled()
    const refused = vi.fn(async () => new Response("{}", { status: 400 }))
    expect(await setListMembership({ userId: "u-1", email: "a@example.com" }, "list-n", true, { fetcher: refused, env, log })).toBe("failed")
    expect(String(log.error.mock.calls.at(-1))).not.toContain("a@example.com")
  })

  it("deletes a member's contact by their id, a contact that is not there counting as done", async () => {
    const gone = vi.fn(async () => new Response("{}", { status: 404 }))
    expect(await deleteContact("u-1", { fetcher: gone, env, log })).toBe("done")
    expect(JSON.parse(String((gone.mock.calls[0] as unknown as [string, RequestInit])[1].body))).toEqual({ userId: "u-1" })
  })
})
