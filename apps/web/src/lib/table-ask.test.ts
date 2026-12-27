import { beforeEach, describe, expect, it, vi } from "vitest"
import { OPEN_TO_ANYONE } from "@pbgo/core/lib/table-settings"
import { DRAFT_TTL_MS, dropDraft, goOnAsGuest, keepDraft, takeDraft, takeJoin, wentOnAsGuest, type TableDraft } from "./table-ask"

const draft: TableDraft = { slug: "skyjo", access: { ...OPEN_TO_ANYONE, visibility: "private" }, seats: 4, settings: null }

const kept = new Map<string, string>()
beforeEach(() => {
  kept.clear()
  vi.stubGlobal("window", { sessionStorage: { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) } })
})

describe("the table that waits for an account", () => {
  it("is given back as it was set, once", () => {
    keepDraft(draft, 1000)
    expect(takeDraft("skyjo", 2000)).toEqual(draft)
    expect(takeDraft("skyjo", 2000)).toBeNull()
  })

  it("is not another game's, and stays for its own", () => {
    keepDraft(draft, 1000)
    expect(takeDraft("trio", 2000)).toBeNull()
    expect(takeDraft("skyjo", 2000)).toEqual(draft)
  })

  it("does not open long after", () => {
    keepDraft(draft, 1000)
    expect(takeDraft("skyjo", 1001 + DRAFT_TTL_MS)).toBeNull()
  })

  it("is dropped when the visitor goes on as a guest, who is not asked again", () => {
    keepDraft(draft, 1000)
    expect(wentOnAsGuest()).toBe(false)
    goOnAsGuest()
    expect(wentOnAsGuest()).toBe(true)
    expect(takeDraft("skyjo", 1000)).toBeNull()
  })

  it("gives a table to join to the one that joins, once, and in time", () => {
    keepDraft({ slug: "skyjo", join: "ABC234" }, 1000)
    expect(takeDraft("skyjo", 2000)).toBeNull()
    expect(takeJoin("trio", 2000)).toBeNull()
    expect(takeJoin("skyjo", 2000)).toBe("ABC234")
    expect(takeJoin("skyjo", 2000)).toBeNull()
    keepDraft({ slug: "skyjo", join: "ABC234" }, 1000)
    expect(takeJoin("skyjo", 1001 + DRAFT_TTL_MS)).toBeNull()
  })

  it("keeps one table at a time, the last one asked for, and none once the window is closed", () => {
    keepDraft(draft, 1000)
    keepDraft({ slug: "skyjo", join: "ABC234" }, 1000)
    expect(takeDraft("skyjo", 1000)).toBeNull()
    keepDraft(draft, 1000)
    expect(takeJoin("skyjo", 1000)).toBeNull()
    dropDraft()
    expect(takeDraft("skyjo", 1000)).toBeNull()
  })

  it("does without a storage that is blocked or broken", () => {
    kept.set("pbgo:table-ask", "{")
    expect(takeDraft("skyjo")).toBeNull()
    vi.stubGlobal("window", {
      get sessionStorage(): Storage {
        throw new Error("blocked")
      },
    })
    expect(() => keepDraft(draft)).not.toThrow()
    expect(wentOnAsGuest()).toBe(false)
  })
})
