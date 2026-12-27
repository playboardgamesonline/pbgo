import type { PlayedGame } from "@pbgo/accounts"
import type { MemberSeat, NamedPartner, TableSeat } from "@pbgo/core/lib/career"
import type { Person } from "@pbgo/core/lib/friends"
import { MAX_GROUP_MEMBERS } from "@pbgo/core/lib/groups"
import { DEMO_AVATARS } from "@pbgo/accounts/demo-avatars"
import type { Friend } from "@pbgo/ui/friends"
import type { Group } from "@pbgo/ui/groups"
import type { Conversation, FriendRequest } from "@pbgo/ui/social"
import type { UiWords } from "@pbgo/ui/words"
import type { AsideGame, HomeTable } from "./home-aside"
import type { PublicTableRow } from "./public-table-rows"

// The made-up friends, requests, conversations and games of the demo account of development (`@pbgo/accounts/demo`), in a file of their own so that the browser loads
// them in development only (`use-social.ts`): nothing here ever reaches a deployment, where that account does not exist.

const COURTISANS = { slug: "courtisans", name: "Courtisans" }
const SKULL_KING = { slug: "skull-king", name: "Skull King" }
const HANABI = { slug: "hanabi", name: "Hanabi" }

const MARLY: Friend = { id: "f1", nickname: "Marly", tag: "4821", avatarUrl: DEMO_AVATARS.marly, status: "playing", game: COURTISANS, table: { code: "K7P", size: 3, max: 4 }, activity: "Table K7P · 12 min", group: "yours" }
const HERVE: Friend = { id: "f2", nickname: "Hervé", tag: "0412", avatarUrl: DEMO_AVATARS.herve, status: "playing", game: SKULL_KING, table: { code: "9QD", size: 4, max: 6 }, activity: "Table 9QD · 4 min", group: "other" }
const ZOE: Friend = { id: "f3", nickname: "Zoé", tag: "1033", avatarUrl: DEMO_AVATARS.zoe, status: "online", game: COURTISANS, table: { code: "M3R", size: 2, max: 4 }, activity: "In the lobby", group: "yours" }
const TOM: Friend = { id: "f4", nickname: "Tom", tag: "7712", avatarUrl: DEMO_AVATARS.tom, status: "online", game: COURTISANS, table: { code: "M3R", size: 2, max: 4 }, activity: "In the lobby" }
const LINA: Friend = { id: "f5", nickname: "Lina", tag: "2290", avatarUrl: DEMO_AVATARS.lina, status: "inactive", game: HANABI, activity: "Inactive · 8 min" }
const JADE: Friend = { id: "f9", nickname: "Jade", tag: "6604", avatarUrl: DEMO_AVATARS.jade, status: "dnd", activity: "Do not disturb" }
const MAX: Friend = { id: "f6", nickname: "Max", tag: "5501", avatarUrl: DEMO_AVATARS.max, status: "offline", activity: "2 h ago" }
const INES: Friend = { id: "f7", nickname: "Inès", tag: "3318", avatarUrl: DEMO_AVATARS.ines, status: "offline", activity: "Yesterday" }
const SAM: Friend = { id: "f8", nickname: "Sam", tag: "9042", avatarUrl: DEMO_AVATARS.sam, status: "offline", activity: "3 days ago" }

export const DEMO_FRIENDS: readonly Friend[] = [MARLY, HERVE, ZOE, TOM, LINA, JADE, MAX, INES, SAM]

/** What each made-up friend did, by nickname: the games they finished, the share they won and the place they came at on average, which the Friends zone of the demo account's profile lists beside them. A low share and a high one are there on purpose, to see both colours. */
export const DEMO_FRIEND_FIGURES: Readonly<Record<string, { games: number; winRate: number | null; averagePlace: number | null }>> = {
  Marly: { games: 128, winRate: 52, averagePlace: 2.8 },
  "Hervé": { games: 96, winRate: 47, averagePlace: 3.4 },
  "Zoé": { games: 74, winRate: 61, averagePlace: 2.1 },
  Tom: { games: 51, winRate: 33, averagePlace: 4.2 },
  Lina: { games: 33, winRate: 58, averagePlace: 2.9 },
  Jade: { games: 20, winRate: 35, averagePlace: 4.5 },
  Max: { games: 12, winRate: 75, averagePlace: 1.9 },
  "Inès": { games: 7, winRate: 100, averagePlace: 1.0 },
  Sam: { games: 3, winRate: 0, averagePlace: 3.7 },
}

/** The group of the demo account (PLT-23): the account leads it, with two of its friends. Made up like the rest: its buttons call the routes, which say they are done, and the group does not change. */
export const DEMO_GROUP: Group = {
  max: MAX_GROUP_MEMBERS,
  members: [
    { id: "me", nickname: "Oré", tag: "0001", avatarUrl: DEMO_AVATARS.sam, status: "online", leader: true, you: true },
    { id: MARLY.id, nickname: MARLY.nickname, tag: MARLY.tag, avatarUrl: MARLY.avatarUrl, status: "playing", game: COURTISANS, activity: "Table K7P · 12 min", leader: false, you: false },
    { id: ZOE.id, nickname: ZOE.nickname, tag: ZOE.tag, avatarUrl: ZOE.avatarUrl, status: "online", game: COURTISANS, activity: "In the lobby", leader: false, you: false },
  ],
}

export const DEMO_REQUESTS: readonly FriendRequest[] = [
  { id: "r1", nickname: "Nolan", tag: "6150", avatarUrl: DEMO_AVATARS.nolan, direction: "incoming" },
  { id: "r2", nickname: "Clara", tag: "8827", avatarUrl: DEMO_AVATARS.clara, direction: "incoming" },
  { id: "r3", nickname: "Yann", tag: "3069", avatarUrl: DEMO_AVATARS.yann, direction: "outgoing" },
]

/** The players the demo account blocked (PLT-23), with no picture: their initial stands in. */
export const DEMO_BLOCKED: readonly Person[] = [
  { nickname: "Rex", tag: 1234, avatarUrl: null },
  { nickname: "Vic", tag: 7, avatarUrl: null },
]

const ago = (minutes: number, now: number) => new Date(now - minutes * 60_000).toISOString()

/** The conversations of the demo account, with times counted back from `now`, so that they are as fresh as the page. */
export function demoConversations(now: number): readonly Conversation[] {
  return [
    {
      id: "c1",
      friend: MARLY,
      unread: 2,
      messages: [
        { id: "c1-1", from: "them", text: "You up for a few games?", at: ago(26, now) },
        { id: "c1-2", from: "me", text: "Jumping on now. Let me see if anyone else wants to play", at: ago(24, now) },
        { id: "c1-3", from: "them", text: "Will set up a table", at: ago(4, now) },
        { id: "c1-4", from: "them", text: "Table is up: Courtisans or Skull King?", at: ago(2, now) },
      ],
    },
    { id: "c2", friend: HERVE, unread: 1, messages: [{ id: "c2-1", from: "them", text: "Starting a Skull King, are you joining?", at: ago(65, now) }] },
    { id: "c3", friend: TOM, unread: 0, messages: [{ id: "c3-1", from: "me", text: "Hop on, we need a fourth for Courtisans", at: ago(130, now) }] },
    { id: "c4", friend: LINA, unread: 0, messages: [{ id: "c4-1", from: "them", text: "Hanabi tonight?", at: ago(60 * 6, now) }] },
    { id: "c5", friend: ZOE, unread: 0, messages: [{ id: "c5-1", from: "me", text: "gg, rematch next time", at: ago(60 * 26, now) }] },
    { id: "c6", friend: SAM, unread: 0, messages: [{ id: "c6-1", from: "them", text: "Bring snacks", at: ago(60 * 24 * 2, now) }] },
  ]
}

// Their opponents are the demo friends: their pictures, and the handle that a member has (the page it leads to is that of a made-up member, which has no profile in any database). A record is what the card of a player says: their rank in the game and the games of it they won.
const O = {
  marly: { nickname: "Marly", avatarUrl: DEMO_AVATARS.marly, handle: { nickname: "Marly", tag: 4821 }, record: { rank: { tier: "Gold", division: 3 }, gamesPlayed: 41, wins: 19 } },
  herve: { nickname: "Hervé", avatarUrl: DEMO_AVATARS.herve, handle: { nickname: "Hervé", tag: 412 }, record: { rank: { tier: "Silver", division: 1 }, gamesPlayed: 23, wins: 9 } },
  max: { nickname: "Max", avatarUrl: DEMO_AVATARS.max, handle: { nickname: "Max", tag: 5501 } },
  zoe: { nickname: "Zoé", avatarUrl: DEMO_AVATARS.zoe, handle: { nickname: "Zoé", tag: 1033 }, record: { rank: { tier: "Silver", division: 2 }, gamesPlayed: 12, wins: 6 } },
  tom: { nickname: "Tom", avatarUrl: DEMO_AVATARS.tom, handle: { nickname: "Tom", tag: 7712 } },
  lina: { nickname: "Lina", avatarUrl: DEMO_AVATARS.lina, handle: { nickname: "Lina", tag: 2290 } },
  ines: { nickname: "Inès", avatarUrl: DEMO_AVATARS.ines, handle: { nickname: "Inès", tag: 3318 } },
  sam: { nickname: "Sam", avatarUrl: DEMO_AVATARS.sam },
} as const

// The games of the demo account: what a finished game says of itself is what a real one has (`playedGameOf`): the table as it was played (ranked or normal, its speed, how long it lasted, its expansions), the score where the game counts points and how many sat at it.
const TEMPLATES: readonly PlayedGame[] = [
  { id: "g3", slug: "courtisans", name: "Courtisans", playedAt: "2026-10-28T21:12:00Z", opponents: [O.marly, O.max], state: "finished", result: "won", rank: 1, points: 18, score: 31, ranked: true, playerCount: 3, durationSeconds: 1680, pace: "normal", expansions: ["Diplomats & Confidants"] },
  { id: "g4", slug: "love-letter", name: "Love Letter", playedAt: "2026-10-27T19:30:00Z", opponents: [O.ines, O.sam, O.tom], state: "finished", result: "lost", rank: 3, ranked: false, playerCount: 4, durationSeconds: 540, pace: "fast" },
  { id: "g5", slug: "hanabi", name: "Hanabi", playedAt: "2026-10-24T20:00:00Z", opponents: [O.zoe], state: "finished", result: "won", score: 23, ranked: false, playerCount: 2, durationSeconds: 1320, pace: "none", expansions: ["Black Powder"] },
  { id: "g6", slug: "courtisans", name: "Courtisans", playedAt: "2026-10-22T22:48:00Z", opponents: [O.herve, O.lina, O.max], state: "finished", result: "lost", rank: 2, points: -12, score: 19, ranked: true, playerCount: 4, durationSeconds: 2100, pace: "slow" },
  { id: "g7", slug: "skyjo", name: "Skyjo", playedAt: "2026-10-19T17:15:00Z", opponents: [O.sam, O.ines], state: "finished", result: "draw", rank: 1, points: 0, score: 42, ranked: true, playerCount: 3, durationSeconds: 960, pace: "async" },
]

/** A game that nobody finished, with what each player had when it stopped. */
const unfinishedGame = (playedAt: string): PlayedGame => ({
  id: "g1", slug: "flip-7-vengeance", name: "Flip 7: With a Vengeance", playedAt, state: "unfinished", score: 142, playerCount: 4, durationSeconds: 780, pace: "normal",
  opponents: [{ ...O.marly, score: 118 }, { ...O.max, score: 87 }, { ...O.sam, score: 164 }],
})

/** How many days ago each made-up game ended: two months of game nights, with quiet days and busy ones. */
const DAYS_AGO = [0, 0, 1, 3, 3, 3, 3, 4, 6, 6, 8, 10, 10, 10, 11, 13, 17, 17, 18, 18, 18, 20, 24, 25, 25, 27, 27, 31, 31, 31, 31, 31, 34, 38, 38, 41, 45, 45, 45, 46, 48, 52, 52, 55]

/** The games of the demo account, the latest first, counted back from the day the server started so that they are always recent: the ones above in turn, the wins, the losses and who sat at the table changing from one to the next. */
export const DEMO_GAMES: readonly PlayedGame[] = DAYS_AGO.map((days, index) => {
  const game = TEMPLATES[(index * 3 + (index % 4)) % TEMPLATES.length]!
  const won = (index * 7) % 11 < 6
  const playedAt = ago(days * 24 * 60 + 25 + (index % 5) * 47, Date.now())
  // The second game was given up before its end, a Flip 7: With a Vengeance far from its 200 points
  if (index === 1) return unfinishedGame(playedAt)
  if (game.rank === undefined) return { ...game, id: `g${index}`, playedAt, result: won ? "won" : "lost" }
  const rank = won ? 1 : 2 + (index % (game.playerCount! - 1))
  return { ...game, id: `g${index}`, playedAt, result: won ? "won" : "lost", rank, ...(game.points === undefined ? {} : { points: won ? 14 + (index % 9) : -8 - (index % 7) }) }
})

/** The seats of the tables the demo account played at, its own and the ones of its friends, as the database would tell them, and who each friend is: what its career is made of. The places the account did not take go to the friends in turn. */
export function demoTableSeats(game?: string): { seats: MemberSeat[]; others: TableSeat[]; people: ReadonlyMap<string, Pick<NamedPartner, "nickname" | "avatarUrl" | "handle">> } {
  const games = DEMO_GAMES.filter((played) => played.state === "finished" && (game === undefined || played.slug === game))
  const people = new Map(Object.values(O).map((person) => [person.nickname as string, { nickname: person.nickname, avatarUrl: person.avatarUrl, handle: "handle" in person ? person.handle : null }]))
  return {
    seats: games.map((played) => ({ id: played.id, finishedAt: played.playedAt, outcome: played.rank === undefined ? (played.result === "won" ? "coop_win" : "coop_loss") : played.result === "won" ? "win" : "loss", place: played.rank ?? null, seconds: played.durationSeconds ?? null })),
    others: games.flatMap((played, index): TableSeat[] => {
      if (played.rank === undefined) return played.opponents.map((opponent) => ({ gameId: played.id, userId: opponent.nickname, outcome: played.result === "won" ? ("coop_win" as const) : ("coop_loss" as const), place: null }))
      const free = Array.from({ length: played.opponents.length + 1 }, (_, place) => place + 1).filter((place) => place !== played.rank)
      return played.opponents.map((opponent, seat) => {
        const place = free[(seat + index) % free.length]!
        return { gameId: played.id, userId: opponent.nickname, outcome: place === 1 ? ("win" as const) : ("loss" as const), place }
      })
    }),
    people,
  }
}

/** The open tables the demo account's home shows under what's new: as many as a page shows at the most, on the games it has in turn, hosted by its friends, one of them ranked and one of them full. None when it has no game. */
export function demoTables(games: readonly AsideGame[]): HomeTable[] {
  if (games.length === 0) return []
  const plans = [
    { host: MARLY, mode: "normal", seated: [MARLY, ZOE, TOM], seats: 4, pace: "normal", expansions: ["Thor's Hammer"] },
    { host: HERVE, mode: "ranked", seated: [HERVE, JADE], seats: 6, pace: "normal", expansions: [] },
    { host: LINA, mode: "normal", seated: [LINA], seats: 5, pace: "fast", expansions: ["Avalanche of Colors", "Black Powder"] },
    { host: MAX, mode: "normal", seated: [MAX, INES, SAM], seats: 3, pace: "slow", expansions: [] },
  ] as const
  return plans.map((plan, index) => {
    const game = games[index % games.length]!
    const code = `DEMO${index + 1}`
    const seated = plan.seated.map((person) => ({ name: person.nickname, avatarUrl: person.avatarUrl }))
    const joinable = seated.length < plan.seats
    // The third one is a search of three games: one table, with its games
    const picked = index === 2 ? [...new Set([game, ...games])].slice(0, 3) : [game]
    return { id: `${game.slug}:${code}`, code, game, games: picked.map(({ slug, name, picture, logo }) => ({ game: slug, code, name, picture, logo, joinable })), host: plan.host.nickname, mode: plan.mode, seated, seats: plan.seats, pace: plan.pace, expansions: plan.expansions, joinable }
  })
}

/** The same made-up tables as the rows of the Tables tab. */
export function demoTableRows(games: readonly AsideGame[], words: UiWords): PublicTableRow[] {
  return demoTables(games).map((table, index) => ({
    id: table.id,
    game: table.game.slug,
    code: table.code,
    gameName: table.game.name,
    picture: table.game.picture,
    logo: table.game.logo,
    games: table.games,
    host: table.host,
    pace: table.pace,
    expansions: table.expansions,
    entry: {
      state: "waiting",
      seats: Array.from({ length: table.seats }, (_, seat) => (table.seated[seat] ? { ...table.seated[seat], host: seat === 0 } : null)),
      age: words.openedAgo(`${2 + index * 3} min`),
      mode: table.mode,
      facts: [table.game.name, ...table.expansions],
      action: table.joinable ? "join" : "full",
      to: `/game/${table.game.slug}/${table.code}`,
    },
  }))
}
