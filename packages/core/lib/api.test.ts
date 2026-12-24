import { SHARED_ERROR_CODES } from "@pbgo/engine-kit"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ApiClientError, CORE_ERROR_MESSAGES, gameRequest, REQUEST_TIMEOUT_MS, setErrorOverrides } from "./api"

afterEach(() => setErrorOverrides({}))

describe("ApiClientError", () => {
  it("writes the platform's message for one of its own codes", () => {
    expect(new ApiClientError("GAME_FULL").message).toBe(CORE_ERROR_MESSAGES.GAME_FULL)
  })

  it("lets the message of the skin win over the platform's", () => {
    setErrorOverrides({ GAME_FULL: "Table is full" })
    expect(new ApiClientError("GAME_FULL").message).toBe("Table is full")
  })

  it("reads the message of a code of the game from the skin", () => {
    setErrorOverrides({ NOT_ENOUGH_MISSIONS: "Not enough missions" })
    expect(new ApiClientError("NOT_ENOUGH_MISSIONS").message).toBe("Not enough missions")
  })

  // A code of the game has no message in the code: Sanity holds it, and the page says so while it does not
  it("says which message is missing for a code of the game that Sanity has none for", () => {
    expect(new ApiClientError("NOT_ENOUGH_MISSIONS").message).toBe("[missing: errorMessages.NOT_ENOUGH_MISSIONS]")
  })

  it("keeps the code it was built with", () => {
    expect(new ApiClientError("CONFLICT").code).toBe("CONFLICT")
  })
})

describe("CORE_ERROR_MESSAGES", () => {
  it("words every code the engines share, so no game has to", () => {
    for (const code of SHARED_ERROR_CODES) expect(CORE_ERROR_MESSAGES[code], code).toBeTruthy()
  })

  it("shows a player the platform's message for a code an engine threw", () => {
    expect(new ApiClientError("INVALID_PHASE").message).toBe(CORE_ERROR_MESSAGES.INVALID_PHASE)
    expect(new ApiClientError("GAME_OVER").message).toBe("The game is over.")
  })
})

describe("a call to the server", () => {
  afterEach(() => vi.unstubAllGlobals())
  const answering = (fetched: (path: string, init: RequestInit) => Promise<unknown>) => {
    vi.stubGlobal("window", { location: { pathname: "/", search: "" } })
    vi.stubGlobal("fetch", fetched)
  }

  it("is lost once the server has taken too long, so nobody waits for ever", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementation(() => AbortSignal.abort())
    answering((_, init) => new Promise((_, reject) => (init.signal!.aborted ? reject(init.signal!.reason) : undefined)))
    await expect(gameRequest("/api/x")).rejects.toMatchObject({ code: "CONNECTION_LOST" })
    expect(timeout).toHaveBeenCalledWith(REQUEST_TIMEOUT_MS)
    timeout.mockRestore()
  })

  it("is lost when its answer stops half way, and never gives an error for a table", async () => {
    answering(async () => new Response('{"code":', { status: 200 }))
    await expect(gameRequest("/api/x")).rejects.toMatchObject({ code: "CONNECTION_LOST" })
    answering(async () => new Response("<html>", { status: 502 }))
    await expect(gameRequest("/api/x")).rejects.toMatchObject({ code: "SERVER_ERROR" })
  })
})
