import { describe, expect, it, vi } from "vitest"

describe("roomChannel", () => {
  it("names a room's channel with a code only the server's key makes, one per table and room", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "a-secret")
    vi.resetModules()
    const { roomChannel } = await import("./chat-rooms")
    const wolves = roomChannel("werewolves", "ABC123", "wolves")
    expect(wolves).toMatch(/^chat:werewolves:ABC123:wolves:[0-9a-f]{32}$/)
    expect(roomChannel("werewolves", "ABC123", "wolves")).toBe(wolves)
    expect(roomChannel("werewolves", "ABC124", "wolves")).not.toBe(wolves)
    expect(roomChannel("werewolves", "ABC123", "dead")!.split(":").at(-1)).not.toBe(wolves!.split(":").at(-1))
    vi.stubEnv("SUPABASE_SECRET_KEY", "another")
    vi.resetModules()
    const other = await import("./chat-rooms")
    expect(other.roomChannel("werewolves", "ABC123", "wolves")).not.toBe(wolves)
    vi.unstubAllEnvs()
  })
})
