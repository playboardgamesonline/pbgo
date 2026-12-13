import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { isEmailAddress, withLaunchAlert } from "../lib/game-alerts"
import { LOOPS_LISTS } from "../lib/newsletter"
import { requestGuestLaunchAlert } from "./guest-game-alerts"

const env = { LOOPS_API_KEY: "a-key-of-loops-for-tests", NODE_ENV: "production" }
const log = { info: vi.fn(), error: vi.fn() }
const reply = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status })

describe("a guest's request for the e-mail of a launch", () => {
  it("goes to the form of Loops with the address, the list of launches, where it came from and the game", async () => {
    const fetcher = vi.fn(async () => reply(200, { success: true }))
    expect(await requestGuestLaunchAlert("a@example.com", "root", { fetcher, env: {}, log })).toBe("done")
    expect(fetcher).toHaveBeenCalledTimes(1)
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toMatch(/^https:\/\/app\.loops\.so\/api\/newsletter-form\/\w+$/)
    expect(Object.fromEntries(new URLSearchParams(String(init.body)))).toEqual({ email: "a@example.com", source: "launch:root", mailingLists: LOOPS_LISTS.gameLaunches, launchAlerts: "root" })
  })

  it("adds the game to the games of a contact that asked for another one before", async () => {
    const fetcher = vi.fn(async (url: string) => (url.includes("/contacts/find") ? reply(200, [{ email: "a@example.com", launchAlerts: "sky-team" }]) : reply(200, { success: true })))
    expect(await requestGuestLaunchAlert("a@example.com", "root", { fetcher: fetcher as never, env, log })).toBe("done")
    const update = fetcher.mock.calls.find(([url]) => String(url).endsWith("/contacts/update")) as unknown as [string, RequestInit]
    expect(JSON.parse(String(update[1].body))).toEqual({ email: "a@example.com", launchAlerts: "sky-team,root" })
  })

  it("says Loops is busy on its limit, and failed when it refuses, without the address in the log", async () => {
    expect(await requestGuestLaunchAlert("a@example.com", "root", { fetcher: vi.fn(async () => reply(429)), env, log })).toBe("busy")
    expect(await requestGuestLaunchAlert("a@example.com", "root", { fetcher: vi.fn(async () => reply(500)), env, log })).toBe("failed")
    expect(JSON.stringify(log.error.mock.calls)).not.toContain("a@example.com")
  })
})

describe("the games of a guest's requests", () => {
  it("lists each game once, in the order asked", () => {
    expect(withLaunchAlert(undefined, "root")).toBe("root")
    expect(withLaunchAlert("root, sky-team", "root")).toBe("root,sky-team")
    expect(withLaunchAlert("root", "sky-team")).toBe("root,sky-team")
  })
})

describe("isEmailAddress", () => {
  it("takes an address and refuses what is not one", () => {
    expect(isEmailAddress("marly@example.com")).toBe(true)
    for (const bad of ["marly", "marly@example", "a b@example.com", "<x>@example.com", 42]) expect(isEmailAddress(bad)).toBe(false)
  })
})
