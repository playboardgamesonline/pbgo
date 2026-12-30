// Every player since the analytics began, members and guests, as the gamemaster's Players page lists them: a search, filters and pages.
// Pure: the rows are PostHog's people (`loadPlayerDirectory` of `server/posthog.ts`), which outlive the tables the database keeps 30 days.

export type DirectoryPlayer = {
  /** PostHog's id of the person */
  id: string
  kind: "member" | "guest"
  /** `Alex#0042` for a member, the nickname for a guest */
  name: string
  /** A member's public page */
  profileUrl: string | null
  memberId: string | null
  /** ISO code of the country of their latest visit */
  country: string | null
  /** The domain of the site they came from the first time (`$direct` for none), and the kind of device they first used: known for those who accepted the cookies */
  cameFrom?: string | null
  device?: string | null
  /** Their first and latest action at a table (ms) */
  firstSeen: number
  lastSeen: number
  /** Tables they sat at: opened or joined */
  tables: number
  /** The games they played, by slug */
  played: string[]
}

export type DirectoryQuery = {
  q: string
  kind: "all" | "member" | "guest"
  game: string
  country: string
  sort: "recent" | "games" | "new"
  page: number
}

export const DIRECTORY_PAGE_SIZE = 15

const KINDS = ["all", "member", "guest"] as const
const SORTS = ["recent", "games", "new"] as const

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

/** The query of the page from its address, every value checked: an unknown one is the default. */
export function directoryQueryOf(params: Record<string, string | string[] | undefined>): DirectoryQuery {
  const kind = one(params.kind)
  const sort = one(params.sort)
  const page = Number.parseInt(one(params.page), 10)
  return {
    q: one(params.q).trim().slice(0, 64),
    kind: (KINDS as readonly string[]).includes(kind) ? (kind as DirectoryQuery["kind"]) : "all",
    game: /^[a-z0-9-]{1,64}$/.test(one(params.game)) ? one(params.game) : "",
    country: /^[A-Z]{2}$/.test(one(params.country)) ? one(params.country) : "",
    sort: (SORTS as readonly string[]).includes(sort) ? (sort as DirectoryQuery["sort"]) : "recent",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  }
}

/** The address of the page for a query, with only what differs from the defaults. */
export function directoryHref(base: string, query: DirectoryQuery, change: Partial<DirectoryQuery> = {}): string {
  const next = { ...query, ...change }
  const params = new URLSearchParams()
  if (next.q) params.set("q", next.q)
  if (next.kind !== "all") params.set("kind", next.kind)
  if (next.game) params.set("game", next.game)
  if (next.country) params.set("country", next.country)
  if (next.sort !== "recent") params.set("sort", next.sort)
  if (next.page > 1) params.set("page", String(next.page))
  const s = params.toString()
  return s ? `${base}?${s}` : base
}

/**
 * One row per player: PostHog may hold several people for one player (a guest has a new id at each table of another browser or game,
 * a member who signed in on two devices), so the rows of one member id, or of one guest nickname, are put together. Two guests who
 * chose the same nickname become one row.
 */
export function mergeDirectory(players: readonly DirectoryPlayer[]): DirectoryPlayer[] {
  const byKey = new Map<string, DirectoryPlayer>()
  for (const p of players) {
    const key = p.kind === "member" && p.memberId ? `m:${p.memberId}` : `${p.kind}:${p.name.toLowerCase()}`
    const seen = byKey.get(key)
    if (!seen) {
      byKey.set(key, { ...p, played: [...p.played] })
      continue
    }
    const latest = p.lastSeen > seen.lastSeen ? p : seen
    byKey.set(key, {
      ...seen,
      name: latest.name,
      profileUrl: latest.profileUrl ?? seen.profileUrl ?? p.profileUrl,
      country: latest.country ?? seen.country ?? p.country,
      cameFrom: seen.cameFrom ?? p.cameFrom,
      device: seen.device ?? p.device,
      firstSeen: Math.min(seen.firstSeen, p.firstSeen),
      lastSeen: Math.max(seen.lastSeen, p.lastSeen),
      tables: seen.tables + p.tables,
      played: [...new Set([...seen.played, ...p.played])],
    })
  }
  return [...byKey.values()]
}

const fold = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()

/** The players that the query keeps, in its order. */
export function filterDirectory(players: readonly DirectoryPlayer[], query: DirectoryQuery): DirectoryPlayer[] {
  const q = fold(query.q)
  const kept = players.filter(
    (p) =>
      (query.kind === "all" || p.kind === query.kind) &&
      (!query.game || p.played.includes(query.game)) &&
      (!query.country || p.country === query.country) &&
      (!q || fold(p.name).includes(q)),
  )
  const order: Record<DirectoryQuery["sort"], (a: DirectoryPlayer, b: DirectoryPlayer) => number> = {
    recent: (a, b) => b.lastSeen - a.lastSeen,
    games: (a, b) => b.tables - a.tables || b.lastSeen - a.lastSeen,
    new: (a, b) => b.firstSeen - a.firstSeen,
  }
  return kept.sort((a, b) => order[query.sort](a, b) || a.name.localeCompare(b.name))
}

/** One page of a list: its rows, the page it is (brought back within the list) and how many pages there are. */
export function pageOf<T>(list: readonly T[], page: number, size = DIRECTORY_PAGE_SIZE): { rows: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(list.length / size))
  const at = Math.min(Math.max(1, page), pages)
  return { rows: list.slice((at - 1) * size, at * size), page: at, pages }
}

/** The page numbers to offer: the first, the last and two around the current one, `null` for a gap. */
export function pageLinks(page: number, pages: number): (number | null)[] {
  const wanted = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages))
  const out: (number | null)[] = []
  let last = 0
  for (const n of [...wanted].sort((a, b) => a - b)) {
    if (n - last > 1) out.push(null)
    out.push(n)
    last = n
  }
  return out
}

/** The totals of the list: everyone, the members, the guests and the share of guests (0 to 100, rounded). */
export function directoryTotals(players: readonly DirectoryPlayer[]) {
  const members = players.filter((p) => p.kind === "member").length
  const guests = players.length - members
  return {
    players: players.length,
    members,
    guests,
    guestShare: players.length ? Math.round((guests / players.length) * 100) : 0,
    since: players.length ? Math.min(...players.map((p) => p.firstSeen)) : null,
  }
}

/** The countries and games found in the list, for the filters: the most frequent first. */
export function directoryFacets(players: readonly DirectoryPlayer[]) {
  const count = (keys: string[]) => {
    const m = new Map<string, number>()
    for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1)
    return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([key, n]) => ({ key, n }))
  }
  return {
    countries: count(players.flatMap((p) => (p.country ? [p.country] : []))),
    games: count(players.flatMap((p) => p.played)),
  }
}
