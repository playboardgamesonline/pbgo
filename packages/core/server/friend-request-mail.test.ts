import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("next/server", () => ({ after: (work: () => unknown) => work() }))
vi.mock("./supabase", () => ({ supabaseAdmin: () => ({}) }))
vi.mock("./mail", () => ({ sendMail: vi.fn() }))

const { mailFriendRequest } = await import("./friend-request-mail")
import type { FriendRequestMailSteps } from "./friend-request-mail"
import type { MailMessage } from "../lib/mail-layout"

const HANDLE = { nickname: "Marly", tag: 7 }
const compose = (input: { to: string; name: string; friend: string; language: string }) => ({ ...input, template: "friend-request" }) as unknown as MailMessage

function steps(over: Partial<FriendRequestMailSteps> = {}) {
  const send = vi.fn(async () => "sent" as const)
  return {
    send,
    all: {
      target: async () => "marly-id",
      waits: async () => true,
      recipient: async () => ({ email: "marly@example.com", name: "Marly", language: "fr" as const }),
      senderHandle: async () => "Alex#0042",
      send,
      ...over,
    } satisfies FriendRequestMailSteps,
  }
}

describe("the e-mail of a friend request", () => {
  it("goes to the recipient, in their language, with the sender's handle when the request waits", async () => {
    const { all, send } = steps()
    expect(await mailFriendRequest("alex-id", HANDLE, compose, all)).toBe("sent")
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ to: "marly@example.com", name: "Marly", friend: "Alex#0042", language: "fr" }))
  })

  it("is not sent when the request was not written (the recipient blocked the sender), to nobody, or to the sender", async () => {
    for (const over of [{ waits: async () => false }, { target: async () => null }, { target: async () => "alex-id" }]) {
      const { all, send } = steps(over)
      expect(await mailFriendRequest("alex-id", HANDLE, compose, all)).toBe("skipped")
      expect(send).not.toHaveBeenCalled()
    }
  })

  it("is not sent when the recipient takes no such e-mail (switched off, no confirmed address, closed account)", async () => {
    const { all, send } = steps({ recipient: async () => null })
    expect(await mailFriendRequest("alex-id", HANDLE, compose, all)).toBe("skipped")
    expect(send).not.toHaveBeenCalled()
  })

  it("never throws: a failing step is a failed e-mail", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const { all } = steps({ waits: async () => Promise.reject(new Error("db down")) })
    expect(await mailFriendRequest("alex-id", HANDLE, compose, all)).toBe("failed")
    expect(error).toHaveBeenCalledWith("Friend request e-mail not sent: Error")
    error.mockRestore()
  })
})
