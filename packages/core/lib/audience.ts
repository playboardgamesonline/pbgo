import type { DirectoryPlayer } from "./player-directory"

/**
 * Who the players are, as the Audience page of the gamemaster says it (`/gamemaster/audience`): counts of people and never a person, who are the Players page's. Two sources. The players, members and guests, are the people PostHog knows
 * (`DirectoryPlayer`): their country and the site they came from are known only for those who accepted the cookies. The members are the accounts of the database: what they say of themselves, what they keep private, how they sign in.
 * Pure (no I/O) for the tests.
 */

/** One member, with only what the counts need: neither their name nor their address is read. */
export type MemberIn = {
  pronouns: string | null
  /** ISO code of the country they say they are in */
  country: string | null
  languages: readonly string[]
  bio: boolean
  favorites: boolean
  privateProfile: boolean
  privateActivity: boolean
  /** The language they use the site in, null while they never opened it signed in since it is kept */
  siteLanguage: string | null
  /** The ways into the account: `google`, `discord`, `steam`, `email` */
  signIn: readonly string[]
  /** Finished a game with their account */
  played: boolean
  friends: number
  newsletter: boolean
}

/** A count of people under a label, the most first. */
export type Count = { key: string; people: number }

export function countBy(values: Iterable<string | null>): { known: number; counts: Count[] } {
  const by = new Map<string, number>()
  let known = 0
  for (const v of values) {
    if (v === null) continue
    known++
    by.set(v, (by.get(v) ?? 0) + 1)
  }
  return { known, counts: [...by].map(([key, people]) => ({ key, people })).sort((a, b) => b.people - a.people || a.key.localeCompare(b.key)) }
}

/** How many parts a donut tells apart by their hue (`Donut`, `--series-1` to `--series-5`): the others are put together. */
export const DONUT_PARTS = 5

/** The first `limit` counts, the others put together under `other`. */
export function topOf(counts: readonly Count[], limit: number): Count[] {
  if (counts.length <= limit) return [...counts]
  return [...counts.slice(0, limit - 1), { key: "other", people: counts.slice(limit - 1).reduce((n, c) => n + c.people, 0) }]
}

const SITES: readonly [RegExp, string][] = [
  [/(^|\.)google\.[a-z.]+$|googlequicksearchbox$/, "Google"],
  [/(^|\.)(bing|duckduckgo|ecosia|qwant)\.[a-z]+$|(^|\.)search\.yahoo\.com$/, "Other search engines"],
  [/(^|\.)(chatgpt|openai|claude|perplexity)\.[a-z]+$|^gemini\.google\.com$/, "AI assistants"],
  [/(^|\.)discord(app)?\.[a-z]+$/, "Discord"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(facebook|messenger)\.com$/, "Facebook"],
  [/(^|\.)(telegram\.org|t\.me)$/, "Telegram"],
  [/(^|\.)(reddit\.com|redd\.it)$|^com\.reddit\./, "Reddit"],
]

/**
 * The site a player came from the first time, from the domain PostHog keeps: "Direct" for none (an address typed, or a link of a messaging app, which says nothing). Null when it is not known, which our own domain and the pages of a
 * sign-in are too: the visitor accepted the cookies after their first page, or on their way back from their provider.
 */
export function sourceOf(domain: string | null): string | null {
  const d = domain?.trim().toLowerCase()
  if (!d) return null
  if (d === "$direct") return "Direct"
  if (/(^|\.)playboardgamesonline\.app$|^accounts\.google\.com$|(^|\.)steamcommunity\.com$/.test(d)) return null
  // The assistant of Google is no search
  if (d === "gemini.google.com") return "AI assistants"
  return SITES.find(([is]) => is.test(d))?.[1] ?? d.replace(/^www\./, "")
}

/** The visitors by the site they came from, from their counts by domain. */
export function sourcesOf(rows: readonly { domain: string | null; people: number }[]): { known: number; counts: Count[] } {
  const by = new Map<string, number>()
  for (const r of rows) {
    const source = sourceOf(r.domain)
    if (source !== null) by.set(source, (by.get(source) ?? 0) + r.people)
  }
  const counts = [...by].map(([key, people]) => ({ key, people })).sort((a, b) => b.people - a.people || a.key.localeCompare(b.key))
  return { known: counts.reduce((n, c) => n + c.people, 0), counts }
}

export type PlayersAudience = {
  players: number
  members: number
  guests: number
  countries: { known: number; counts: Count[] }
  sources: { known: number; counts: Count[] }
  devices: { known: number; counts: Count[] }
}

export function playersAudience(players: readonly DirectoryPlayer[]): PlayersAudience {
  const members = players.filter((p) => p.kind === "member").length
  return {
    players: players.length,
    members,
    guests: players.length - members,
    countries: countBy(players.map((p) => p.country)),
    sources: countBy(players.map((p) => sourceOf(p.cameFrom ?? null))),
    devices: countBy(players.map((p) => p.device ?? null)),
  }
}

export type MembersAudience = {
  members: number
  played: number
  withFriends: number
  newsletter: number
  /** Members who keep their profile, their activity, or either of them to themselves */
  privateProfile: number
  privateActivity: number
  privateAny: number
  pronouns: { known: number; counts: Count[] }
  countries: { known: number; counts: Count[] }
  /** A member who speaks three languages counts once in each; `known` is the members who say at least one */
  languages: { known: number; counts: Count[] }
  siteLanguages: { known: number; counts: Count[] }
  /** An account with two ways in counts once in each */
  signIn: { known: number; counts: Count[] }
  /** How many filled each part of their profile */
  filled: { key: "pronouns" | "country" | "languages" | "favorites" | "bio"; people: number }[]
  /** Members who filled nothing at all */
  empty: number
}

export function membersAudience(members: readonly MemberIn[]): MembersAudience {
  const count = (is: (m: MemberIn) => boolean) => members.filter(is).length
  const several = (of: (m: MemberIn) => readonly string[]) => ({ known: count((m) => of(m).length > 0), counts: countBy(members.flatMap((m) => [...new Set(of(m))])).counts })
  const parts: Record<MembersAudience["filled"][number]["key"], (m: MemberIn) => boolean> = {
    pronouns: (m) => m.pronouns !== null,
    country: (m) => m.country !== null,
    languages: (m) => m.languages.length > 0,
    favorites: (m) => m.favorites,
    bio: (m) => m.bio,
  }
  return {
    members: members.length,
    played: count((m) => m.played),
    withFriends: count((m) => m.friends > 0),
    newsletter: count((m) => m.newsletter),
    privateProfile: count((m) => m.privateProfile),
    privateActivity: count((m) => m.privateActivity),
    privateAny: count((m) => m.privateProfile || m.privateActivity),
    pronouns: countBy(members.map((m) => m.pronouns)),
    countries: countBy(members.map((m) => m.country)),
    languages: several((m) => m.languages),
    siteLanguages: countBy(members.map((m) => m.siteLanguage)),
    signIn: several((m) => m.signIn),
    filled: (Object.keys(parts) as (keyof typeof parts)[]).map((key) => ({ key, people: count(parts[key]) })).sort((a, b) => b.people - a.people),
    empty: count((m) => !Object.values(parts).some((is) => is(m))),
  }
}

/** The ways into an account, from what Supabase Auth keeps on it (`app_metadata`). An account made with Steam holds an e-mail identity that stands in for the address it has not: Steam is its way in, not `email`. */
export function signInOf(app: Record<string, unknown>): string[] {
  const providers = Array.isArray(app.providers) ? app.providers.filter((p): p is string => typeof p === "string") : typeof app.provider === "string" ? [app.provider] : []
  const external = typeof app.external === "object" && app.external !== null ? Object.keys(app.external) : []
  const origin = typeof app.pbgo_origin === "string" ? app.pbgo_origin : null
  // Twitch is linked to a profile and signs nobody in
  return [...new Set([...providers.filter((p) => p !== "twitch" && !(p === "email" && origin !== null)), ...external, ...(origin ? [origin] : [])])]
}
