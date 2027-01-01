import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
import { loadLiveCountries, loadLiveVisitors } from "./posthog"

describe("the reads of PostHog", () => {
  let count = 0
  const ask = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ results: [[++count]] }))
  beforeEach(() => {
    count = 0
    ask.mockClear()
    vi.stubGlobal("fetch", ask)
    vi.stubEnv("POSTHOG_PERSONAL_API_KEY", "key")
    vi.stubEnv("POSTHOG_PROJECT_ID", "1")
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it("counts again at each drawing, and tells PostHog not to answer from its cache", async () => {
    expect(await loadLiveVisitors()).toBe(1)
    expect(await loadLiveVisitors()).toBe(2)
    expect(JSON.parse(String(ask.mock.calls[0]![1].body)).refresh).toBe("force_blocking")
  })
  it("shares an answer on its way", async () => {
    expect(await Promise.all([loadLiveVisitors(), loadLiveVisitors()])).toEqual([1, 1])
    expect(ask).toHaveBeenCalledTimes(1)
  })
  it("asks again after a failure", async () => {
    ask.mockResolvedValueOnce(new Response(null, { status: 429 }))
    await expect(loadLiveVisitors()).rejects.toThrow("429")
    expect(await loadLiveVisitors()).toBe(1)
  })
  it("keeps the countries of the Live page a little, which draws itself every 10 seconds", async () => {
    await loadLiveCountries()
    await loadLiveCountries()
    expect(ask).toHaveBeenCalledTimes(1)
  })
})
