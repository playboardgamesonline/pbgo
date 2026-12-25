import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { accountOf } from "./account"
import { AVATARS, AVATAR_KEY, avatarOf, avatarUrlOf, firstAvatarOf } from "./avatars"

describe("the characters a member can wear", () => {
  it("are read from the account, and anything else is none", () => {
    expect(avatarOf({ user_metadata: { [AVATAR_KEY]: "fox" } })).toBe("fox")
    for (const value of ["dragon", "", 3, null, undefined]) expect(avatarOf({ user_metadata: { [AVATAR_KEY]: value } })).toBeNull()
    expect(avatarOf({})).toBeNull()
  })

  it("win over the picture of the provider, which is kept beside", () => {
    const claims = { avatar_url: "https://example.com/a.png" }
    expect(accountOf({ id: "1", user_metadata: claims })).toMatchObject({ avatarUrl: "https://example.com/a.png", avatar: null })
    expect(accountOf({ id: "1", user_metadata: { ...claims, [AVATAR_KEY]: "fox" } })).toMatchObject({ avatarUrl: avatarUrlOf("fox"), avatar: "fox", providerAvatarUrl: "https://example.com/a.png" })
  })

  it("start a new account on one, always the same", () => {
    expect(AVATARS).toContain(firstAvatarOf("5f0c"))
    expect(firstAvatarOf("5f0c")).toBe(firstAvatarOf("5f0c"))
  })

  it("have the address that the database writes", () => {
    const migration = readFileSync(new URL("../../../supabase/migrations/0042_chosen_avatar.sql", import.meta.url), "utf8")
    expect(migration).toContain(`'${avatarUrlOf("fox").replace(/fox$/, "")}'`)
    expect(migration).toContain(`'${AVATAR_KEY}'`)
    for (const avatar of AVATARS) expect(avatar).toMatch(/^[a-z]{1,20}$/)
  })
})
