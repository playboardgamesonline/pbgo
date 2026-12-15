/**
 * The people who sat at the tables of the last 30 days (the database keeps a table that long, `TABLE_RETENTION_DAYS`), members and guests
 * alike, and the groups of friends they make: two people are linked when they sat together at `GROUP_MIN_TABLES` tables or more that
 * began, and a group is everybody that such links reach. The gamemaster's Players page reads it (`server/dashboard.ts`, `loadPeople`).
 *
 * A guest is known by the id of their seat, which their browser keeps from one table to the next; a member by their account
 * (`games.member_ids`, seat to account). The owner's own accounts are left out (`hidden`), and so is a table that never began. Pure, and
 * tested as it is.
 */

/** A table as the database holds it: its game, when it began, its seats and which of them were members. */
export type TableIn = {
  game: string
  code: string
  startedAt: string | null
  updatedAt: string
  players: { id: string; nickname?: string; tag?: number; left?: boolean }[]
  /** Seat id to account id, for the seats a member held */
  memberIds: Record<string, string>
}

export type Person = {
  /** `m:<account>` for a member, `g:<seat id>` for a guest */
  key: string
  kind: "member" | "guest"
  nickname: string
  /** A member's tag (`Alex#0042`) */
  tag: number | null
  /** Tables that began with them at it, and the games they were */
  tables: number
  games: string[]
  firstSeen: string
  lastSeen: string
  /** The group they belong to, if any (an index of `groups`) */
  group: number | null
}

export type Group = {
  /** "Lian's group": the person of the group who played the most */
  name: string
  people: string[]
  /** Tables that began with two of them or more at it, the last one, and their games, the most played first */
  tables: number
  lastPlayed: string
  games: { game: string; tables: number }[]
}

export type People = { people: Person[]; groups: Group[] }

/** How many tables two people must have shared to be counted as friends. */
export const GROUP_MIN_TABLES = 2

export function peopleAndGroups(tables: TableIn[], hidden: ReadonlySet<string>, profiles: ReadonlyMap<string, { nickname: string; tag: number }> = new Map()): People {
  const people = new Map<string, Person>()
  const pairs = new Map<string, number>()
  const sittings: { keys: string[]; game: string; at: string }[] = []
  for (const t of tables) {
    if (!t.startedAt) continue
    const keys: string[] = []
    for (const p of t.players) {
      const account = t.memberIds[p.id]
      if (account && hidden.has(account.toLowerCase())) continue
      const key = account ? `m:${account}` : `g:${p.id}`
      if (keys.includes(key)) continue
      keys.push(key)
      const profile = account ? profiles.get(account) : undefined
      const at = t.updatedAt > t.startedAt ? t.updatedAt : t.startedAt
      const person = people.get(key) ?? {
        key,
        kind: account ? ("member" as const) : ("guest" as const),
        nickname: profile?.nickname ?? p.nickname ?? "Player",
        tag: profile?.tag ?? p.tag ?? null,
        tables: 0,
        games: [],
        firstSeen: t.startedAt,
        lastSeen: at,
        group: null,
      }
      person.tables++
      if (!person.games.includes(t.game)) person.games.push(t.game)
      if (t.startedAt < person.firstSeen) person.firstSeen = t.startedAt
      if (at > person.lastSeen) {
        person.lastSeen = at
        // The name a guest gave last is the one they are known by
        if (!account && p.nickname) person.nickname = p.nickname
      }
      people.set(key, person)
    }
    keys.sort()
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) pairs.set(`${keys[i]} ${keys[j]}`, (pairs.get(`${keys[i]} ${keys[j]}`) ?? 0) + 1)
    sittings.push({ keys, game: t.game, at: t.updatedAt > t.startedAt ? t.updatedAt : t.startedAt })
  }

  // Union-find over the links strong enough to say friends
  const parent = new Map<string, string>()
  const find = (k: string): string => {
    let r = k
    while (parent.get(r) !== undefined && parent.get(r) !== r) r = parent.get(r)!
    return r
  }
  for (const [pair, n] of pairs) {
    if (n < GROUP_MIN_TABLES) continue
    const [a, b] = pair.split(" ") as [string, string]
    for (const k of [a, b]) if (!parent.has(k)) parent.set(k, k)
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent.set(ra, rb)
  }
  const members = new Map<string, string[]>()
  for (const k of parent.keys()) members.set(find(k), [...(members.get(find(k)) ?? []), k])

  const groups: Group[] = [...members.values()]
    .map((keys) => {
      const inGroup = new Set(keys)
      const together = sittings.filter((s) => s.keys.filter((k) => inGroup.has(k)).length >= 2)
      const byGame = new Map<string, number>()
      for (const s of together) byGame.set(s.game, (byGame.get(s.game) ?? 0) + 1)
      const ranked = keys.map((k) => people.get(k)!).sort((a, b) => b.tables - a.tables || a.nickname.localeCompare(b.nickname))
      return {
        name: `${ranked[0]!.nickname}’s group`,
        people: ranked.map((p) => p.key),
        tables: together.length,
        lastPlayed: together.reduce((m, s) => (s.at > m ? s.at : m), ""),
        games: [...byGame].map(([game, n]) => ({ game, tables: n })).sort((a, b) => b.tables - a.tables || a.game.localeCompare(b.game)),
      }
    })
    .sort((a, b) => b.lastPlayed.localeCompare(a.lastPlayed))
  groups.forEach((g, i) => g.people.forEach((k) => (people.get(k)!.group = i)))

  return { people: [...people.values()].sort((a, b) => b.lastSeen.localeCompare(a.lastSeen)), groups }
}
