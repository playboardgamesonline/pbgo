import { describe, expect, it, vi } from "vitest"
import { ApiClientError } from "./api"
import type { PublicGame } from "./game-types"
import { createMoveSender } from "./move-sender"

const at = (version: number, waitingFor: string[] = []) => ({ version, meId: "me", waitingFor }) as unknown as PublicGame
type Move = { type: string }
const MOVE: Move = { type: "play" }

function setup({ post, read = async () => at(5) }: { post: (action: Move, base?: number) => Promise<PublicGame>; read?: () => Promise<PublicGame> }) {
  const posted = vi.fn(post)
  const onUpdate = vi.fn()
  const onRefused = vi.fn()
  const onSending = vi.fn()
  const send = createMoveSender<Move>({ post: posted, read, version: () => 5, onUpdate, onRefused, onSending })
  return { send, posted, onUpdate, onRefused, onSending }
}
const lost = () => new ApiClientError("CONNECTION_LOST")

describe("createMoveSender", () => {
  it("shows the table that answers the move", async () => {
    const { send, onUpdate, onRefused, onSending } = setup({ post: async () => at(6) })
    expect(await send(MOVE)).toBe(true)
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith(at(6))
    expect(onRefused).not.toHaveBeenCalled()
    expect(onSending.mock.calls).toEqual([[true], [false]])
  })

  it("sends once for two presses in the same instant, and again once the answer is there", async () => {
    const { send, posted } = setup({ post: async () => at(6) })
    const both = await Promise.all([send(MOVE), send(MOVE)])
    expect(both).toEqual([true, false])
    expect(posted).toHaveBeenCalledTimes(1)
    await send(MOVE)
    expect(posted).toHaveBeenCalledTimes(2)
  })

  it("says a refusal once and reads the table again, without sending the move again", async () => {
    const refusal = new ApiClientError("NOT_YOUR_TURN")
    const { send, posted, onUpdate, onRefused } = setup({ post: async () => Promise.reject(refusal), read: async () => at(7) })
    expect(await send(MOVE)).toBe(false)
    expect(posted).toHaveBeenCalledTimes(1)
    expect(onRefused).toHaveBeenCalledExactlyOnceWith(refusal)
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith(at(7))
  })

  it("says nothing when the answer was lost but the table moved on", async () => {
    const { send, posted, onRefused } = setup({ post: async () => Promise.reject(lost()), read: async () => at(6) })
    expect(await send(MOVE)).toBe(true)
    expect(posted).toHaveBeenCalledTimes(1)
    expect(onRefused).not.toHaveBeenCalled()
  })

  it("does not count a lost move as played when another player moved the table and it still waits for this one", async () => {
    const { send, posted, onUpdate, onRefused } = setup({ post: async () => Promise.reject(lost()), read: async () => at(6, ["me", "ben"]) })
    expect(await send(MOVE)).toBe(false)
    expect(posted).toHaveBeenCalledTimes(1)
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith(at(6, ["me", "ben"]))
    expect(onRefused).not.toHaveBeenCalled()
    // The table waits for the others alone: the move is in
    const played = setup({ post: async () => Promise.reject(lost()), read: async () => at(6, ["ben"]) })
    expect(await played.send(MOVE)).toBe(true)
  })

  it("sends a lost move once more, for the version it was made for", async () => {
    let calls = 0
    const { send, posted, onUpdate, onRefused } = setup({ post: async () => (calls++ === 0 ? Promise.reject(lost()) : at(6)) })
    expect(await send(MOVE)).toBe(true)
    expect(posted.mock.calls).toEqual([[MOVE], [MOVE, 5]])
    expect(onUpdate).toHaveBeenLastCalledWith(at(6))
    expect(onRefused).not.toHaveBeenCalled()
  })

  it("takes a second try that comes too late for a move that was played", async () => {
    const answers = [lost(), new ApiClientError("STALE_MOVE")]
    const { send, onRefused } = setup({ post: async () => Promise.reject(answers.shift()) })
    expect(await send(MOVE)).toBe(true)
    expect(onRefused).not.toHaveBeenCalled()
  })

  it("gives up after the second try, says so and lets the player press again", async () => {
    const { send, posted, onRefused } = setup({ post: async () => Promise.reject(lost()), read: async () => Promise.reject(lost()) })
    expect(await send(MOVE)).toBe(false)
    expect(posted).toHaveBeenCalledTimes(2)
    expect(onRefused).toHaveBeenCalledTimes(1)
    await send(MOVE)
    expect(posted).toHaveBeenCalledTimes(4)
  })
})
