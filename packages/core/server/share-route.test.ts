import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({ readGame: vi.fn(), isSeated: vi.fn(), save: vi.fn(), rateLimit: vi.fn() }))
vi.mock("server-only", () => ({}))
vi.mock("./games", () => ({ readGame: mocks.readGame }))
vi.mock("./player", () => ({ getPlayerId: async () => "me" }))
vi.mock("./rate-limit", () => ({ rateLimit: mocks.rateLimit }))
vi.mock("./share-pictures", () => ({ saveSharePicture: mocks.save, tableRef: () => "ref" }))
vi.mock("./table-rules", () => ({ isSeated: mocks.isSeated }))

import { POST } from "../routes/api/games/[code]/share/route"

const send = (headers: Record<string, string> = {}, body = "picture") =>
  POST(new Request("https://x.app/api/odin/games/ABC234/share", { method: "POST", headers: { host: "x.app", origin: "https://x.app", "content-type": "image/jpeg", "content-length": String(body.length), ...headers }, body }), {
    game: { slug: "odin" },
    params: { code: "ABC234" },
  } as never)

beforeEach(() => {
  vi.clearAllMocks()
  mocks.readGame.mockResolvedValue({ code: "ABC234", status: "over", created_at: "2026-12-25T10:00:00Z" })
  mocks.isSeated.mockReturnValue(true)
  mocks.save.mockResolvedValue("an-id")
})

describe("POST /api/<slug>/games/<code>/share", () => {
  it("keeps the picture of a player of a finished table and answers its id, after the rate limit", async () => {
    const response = await send()
    expect([response.status, await response.json()]).toEqual([200, { id: "an-id" }])
    expect(mocks.rateLimit).toHaveBeenCalledWith("odin", expect.anything(), "share")
    expect(mocks.save).toHaveBeenCalledWith("odin", "ref", Buffer.from("picture"))
  })

  it("refuses who does not sit there, a game that is not over, another site and anything but a JPEG", async () => {
    mocks.isSeated.mockReturnValueOnce(false)
    expect((await send()).status).toBe(403)
    mocks.readGame.mockResolvedValueOnce({ code: "ABC234", status: "playing", created_at: "2026-12-25T10:00:00Z" })
    expect((await send()).status).toBe(403)
    expect((await send({ origin: "https://evil.example" })).status).toBe(403)
    expect((await send({ "content-type": "image/svg+xml" })).status).toBe(400)
    expect((await send({ "content-length": "99999999" })).status).toBe(413)
    expect(mocks.save).not.toHaveBeenCalled()
  })
})
