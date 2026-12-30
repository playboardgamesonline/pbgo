import { describe, expect, it } from "vitest"
import { countBy, type MemberIn, membersAudience, playersAudience, signInOf, sourceOf, sourcesOf, topOf } from "./audience"
import type { DirectoryPlayer } from "./player-directory"

const player = (over: Partial<DirectoryPlayer>): DirectoryPlayer => ({ id: "p", kind: "guest", name: "Ann", profileUrl: null, memberId: null, country: null, firstSeen: 0, lastSeen: 0, tables: 1, played: [], ...over })
const member = (over: Partial<MemberIn> = {}): MemberIn => ({ pronouns: null, country: null, languages: [], bio: false, favorites: false, privateProfile: false, privateActivity: false, siteLanguage: null, signIn: ["email"], played: false, friends: 0, newsletter: false, ...over })

describe("countBy and topOf", () => {
  it("counts what is known, the most first, and leaves the unknown out", () => {
    expect(countBy(["FR", null, "US", "FR"])).toEqual({ known: 3, counts: [{ key: "FR", people: 2 }, { key: "US", people: 1 }] })
  })

  it("puts what is past the limit together", () => {
    const counts = [5, 3, 2, 1].map((people, i) => ({ key: `${i}`, people }))
    expect(topOf(counts, 3)).toEqual([counts[0], counts[1], { key: "other", people: 3 }])
    expect(topOf(counts, 4)).toEqual(counts)
  })
})

describe("sourceOf", () => {
  it.each([
    ["www.google.com", "Google"],
    ["www.google.co.th", "Google"],
    ["com.google.android.googlequicksearchbox", "Google"],
    ["gemini.google.com", "AI assistants"],
    ["duckduckgo.com", "Other search engines"],
    ["discord.com", "Discord"],
    ["web.telegram.org", "Telegram"],
    ["$direct", "Direct"],
    ["www.example.org", "example.org"],
    // Not where they came from: our own pages, and the way back from a sign-in
    ["playboardgamesonline.app", null],
    ["accounts.google.com", null],
    [null, null],
  ])("reads %s as %s", (domain, source) => expect(sourceOf(domain)).toBe(source))
})

describe("sourcesOf", () => {
  it("puts the domains of one site together and leaves out what is not known", () => {
    const rows = [{ domain: null, people: 90 }, { domain: "www.google.com", people: 4 }, { domain: "www.google.fr", people: 2 }, { domain: "$direct", people: 5 }]
    expect(sourcesOf(rows)).toEqual({ known: 11, counts: [{ key: "Google", people: 6 }, { key: "Direct", people: 5 }] })
  })
})

describe("playersAudience", () => {
  it("counts the members and the guests, and what is known of them", () => {
    const a = playersAudience([player({ country: "FR", cameFrom: "$direct", device: "Desktop" }), player({ kind: "member", country: "FR" }), player({})])
    expect(a).toMatchObject({ players: 3, members: 1, guests: 2 })
    expect(a.countries).toEqual({ known: 2, counts: [{ key: "FR", people: 2 }] })
    expect(a.sources.known).toBe(1)
    expect(a.devices.counts).toEqual([{ key: "Desktop", people: 1 }])
  })
})

describe("membersAudience", () => {
  const a = membersAudience([member({ pronouns: "she/her", languages: ["fr", "en"], privateProfile: true, privateActivity: true, played: true, friends: 2 }), member({ languages: ["en"], privateActivity: true, signIn: ["google", "discord"] }), member({ newsletter: true })])

  it("counts a member who keeps both private once", () => {
    expect(a).toMatchObject({ members: 3, privateProfile: 1, privateActivity: 2, privateAny: 2, played: 1, withFriends: 1, newsletter: 1 })
  })

  it("counts a member once in each language and each way in", () => {
    expect(a.languages).toEqual({ known: 2, counts: [{ key: "en", people: 2 }, { key: "fr", people: 1 }] })
    expect(a.signIn).toMatchObject({ known: 3 })
    expect(a.signIn.counts.map((c) => c.key)).toEqual(["email", "discord", "google"])
  })

  it("says who filled nothing", () => {
    expect(a.empty).toBe(1)
    expect(a.filled[0]).toEqual({ key: "languages", people: 2 })
  })

  it("has nothing to say of nobody", () => expect(membersAudience([])).toMatchObject({ members: 0, empty: 0 }))
})

describe("signInOf", () => {
  it("reads the providers, and Steam in place of the address it stands for", () => {
    expect(signInOf({ provider: "google", providers: ["google", "twitch"] })).toEqual(["google"])
    expect(signInOf({ provider: "email", providers: ["email"], pbgo_origin: "steam", external: { steam: {} } })).toEqual(["steam"])
    expect(signInOf({ providers: ["email"], external: { steam: {} } })).toEqual(["email", "steam"])
    expect(signInOf({})).toEqual([])
  })
})
