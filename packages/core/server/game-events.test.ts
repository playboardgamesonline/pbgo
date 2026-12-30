import { assertNoPersonalData } from "@pbgo/analytics/privacy"
import { EngineError, systemAction, SYSTEM_PLAYER, type AnyGameDefinition, type SetupArgs } from "@pbgo/engine-kit"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { NO_AGE_RULES } from "../lib/age-rules"
import type { GameRouteContext } from "../lib/binding"
import { DEFAULT_REACTION_IDS } from "../lib/chat"
import { POST as chat } from "../routes/api/games/[code]/chat/route"
import { POST as action } from "../routes/api/games/[code]/action/route"
import { POST as debug } from "../routes/api/games/[code]/debug/route"
import { postJoin } from "../routes/api/games/[code]/join/route"
import { POST as kick } from "../routes/api/games/[code]/kick/route"
import { POST as leave } from "../routes/api/games/[code]/leave/route"
import { POST as pauseGame } from "../routes/api/games/[code]/pause/route"
import { POST as resumeGame } from "../routes/api/games/[code]/resume/route"
import { postOptions } from "../routes/api/games/[code]/options/route"
import { POST as ready } from "../routes/api/games/[code]/ready/route"
import { POST as restart } from "../routes/api/games/[code]/restart/route"
import { POST as replay } from "../routes/api/games/[code]/replay/route"
import { GET as read } from "../routes/api/games/[code]/route"
import { postStart } from "../routes/api/games/[code]/start/route"
import { POST as takeBack } from "../routes/api/games/[code]/take-back/route"
import { POST as takeover } from "../routes/api/games/[code]/takeover/route"
import { POST as tick } from "../routes/api/games/[code]/tick/route"
import { postGame } from "../routes/api/games/route"
import { groupOf } from "./analytics"
import { createGame, stateFingerprint } from "./games"
import { voteEntry } from "./takeover"

// These tests are not about the age check (`age-check.test.ts`): the game they play asks for no age
const noAges = async () => NO_AGE_RULES
const join = postJoin(noAges)
const options = postOptions(noAges)
const start = postStart(noAges)
const create = postGame(noAges)

/**
 * The server events of the game routes, end to end: the real routes, `updateGame`, `publicGame` and the takeover logic run
 * against an in-memory `games` table. What is faked is the database client, the player cookie, the rate limiter, `after`
 * and the PostHog `track` call. The point is what an event says about a request: which transition it caused, how many times,
 * and that a write lost to a concurrent request (the modifier runs again) leaves no flag of the first run behind.
 */

type StoredRow = {
  game: string
  code: string
  host_id: string
  status: "lobby" | "starting" | "playing" | "paused" | "over"
  paused_at?: string | null
  paused_by?: string | null
  ranked?: boolean
  actions?: Record<string, number>
  players: Array<{ id: string; nickname: string; avatarUrl?: string; left?: boolean }>
  options: Record<string, number | string | boolean>
  state: unknown
  replay: string[]
  takeover_votes: string[]
  seen: Record<string, string>
  ready_at: Record<string, string>
  ready_deadline: string | null
  version: number
  updated_at: string
  created_at: string
  /** What the host set for the table (`games.settings`): who may join, the speed, the seats */
  settings?: Record<string, unknown>
}

const h = vi.hoisted(() => ({
  rows: new Map<string, StoredRow>(),
  /** Runs once, right before the next conditional update compares versions: a concurrent request that wins the race */
  beforeUpdate: null as (() => void) | null,
  /** The same for the next conditional delete (an empty table): a player who sits down between the write that emptied it and the delete */
  beforeDelete: null as (() => void) | null,
  /** What the next delete answers instead of deleting, when the database cannot */
  deleteError: null as { code?: string; message: string } | null,
  scheduled: [] as Array<() => unknown>,
  track: vi.fn<(event: string, distinctId: string, properties: object) => Promise<void>>(async () => {}),
  playerId: null as string | null,
  settings: { options: { defaults: {}, hidden: [] as string[] }, maxPlayers: 3, minPlayers: 2, turnTimeout: 60 },
  /** Who is signed in: the account the create and join routes sit down as, null for a guest */
  account: null as { id: string; nickname: string; avatarUrl: string | null } | null,
  /** What the create and join routes tell `seatMember` once the response has left */
  seatMember: vi.fn<(game: { slug: string }, code: string, playerId: string, userId: string | null) => Promise<void>>(async () => {}),
  /** What the routes tell the recorder of the games (`results.ts`) once the response has left: a game that ended, one that began, the players the others played for */
  record: vi.fn<(game: { slug: string }, row: { code: string; status: string; version: number }, context?: object) => Promise<void>>(async () => {}),
  /** Writes down a game that nobody will finish and deletes its table: false, as where migration 0040 is not applied, leaves the delete to the route */
  abandon: vi.fn<(game: { slug: string }, row: { code: string; status: string; version: number; players: Array<{ id: string }> }) => Promise<boolean>>(async () => false),
  started: vi.fn<(game: { slug: string }, row: { code: string; status: string }) => Promise<void>>(async () => {}),
  takenOver: vi.fn<(game: { slug: string }, code: string, players: readonly string[]) => Promise<void>>(async () => {}),
  /** What the action route tells the recorder once the response has left, for each move a player played themselves: their experience, one point an action (migration 0026) */
  counted: vi.fn<(game: { slug: string }, code: string, playerId: string) => Promise<void>>(async () => {}),
  /** The `game_log` table: what each move said, under the version of the table that it produced */
  log: [] as Array<{ game: string; code: string; version: number; entries: unknown[] }>,
  /** The code that the calls on `game_log` fail with instead of working; null: they work */
  logError: null as string | null,
  /** The row of `game_take_back` (migration 0036), the last move that its player can take back */
  lastMove: null as { version: number; player: string; state: unknown; taken: boolean; made_at: string } | null,
  /** Whether the table counts for the ratings (`games.ranked`), which `offer_take_back` reads */
  ranked: false,
  /** How many times the log of a table was read */
  logReads: 0,
  /** What the database was asked, in order: `log` when a move is written to the log, `notify` when the players of the table are told */
  order: [] as string[],
  /** The seats `busy_seats` finds in a game somewhere else (PLT-120), and what the routes asked of the database */
  busy: [] as string[],
  rpcCalls: [] as Array<{ name: string; args: Record<string, unknown> }>,
}))

vi.mock("server-only", () => ({}))
vi.mock("next/server", () => ({ after: (callback: () => unknown) => void h.scheduled.push(callback) }))
vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("@pbgo/analytics/server", () => ({ track: h.track }))
vi.mock("../sanity/client", () => ({ sanityClient: () => null }))
vi.mock("../lib/settings-server", () => ({ loadSettings: async () => h.settings }))
vi.mock("../lib/locale-server", () => ({ getLocale: async () => "en" }))
vi.mock("@pbgo/accounts/server", () => ({ getAccount: async () => h.account }))
vi.mock("./player", () => ({ getPlayerId: async () => h.playerId, getOrCreatePlayerId: async () => h.playerId }))
vi.mock("./rate-limit", () => ({ rateLimit: async () => {} }))
vi.mock("./presence", () => ({ markSeen: async () => {}, seatMember: h.seatMember }))
vi.mock("./results", () => ({ abandonGame: h.abandon, recordGameResult: h.record, markGameStarted: h.started, markTakenOver: h.takenOver, countAction: h.counted }))
vi.mock("./supabase", () => {
  class Filters {
    filters: Record<string, unknown> = {}
    eq(column: string, value: unknown) {
      this.filters[column] = value
      return this
    }
  }
  class Select extends Filters {
    async maybeSingle() {
      const row = h.rows.get(`${this.filters.game}:${this.filters.code}`)
      return { data: row ? structuredClone(row) : null, error: null }
    }
  }
  class Update extends Filters {
    constructor(private patch: Partial<StoredRow>) {
      super()
    }
    async select() {
      const hook = h.beforeUpdate
      h.beforeUpdate = null
      hook?.()
      const key = `${this.filters.game}:${this.filters.code}`
      const row = h.rows.get(key)
      if (!row || row.version !== this.filters.version) return { data: [] as Array<{ code: string }>, error: null }
      h.rows.set(key, { ...row, ...structuredClone(this.patch) })
      return { data: [{ code: row.code }], error: null }
    }
  }
  /** `from("game_log").select(…)` and `.delete()`, which are awaited after their filters: a thenable */
  class LogQuery implements PromiseLike<{ data: unknown; error: unknown }> {
    private filters: Record<string, unknown> = {}
    private descending = false
    private max = Infinity
    constructor(private kind: "select" | "delete") {}
    eq(column: string, value: unknown) {
      this.filters[column] = value
      return this
    }
    order(_column: string, options: { ascending: boolean }) {
      this.descending = !options.ascending
      return this
    }
    limit(count: number) {
      this.max = count
      return this
    }
    private run() {
      if (h.logError) return { data: null, error: { code: h.logError } }
      const mine = h.log.filter((row) => row.game === this.filters.game && row.code === this.filters.code && (this.filters.version === undefined || row.version === this.filters.version))
      if (this.kind === "delete") {
        h.log = h.log.filter((row) => !mine.includes(row))
        return { data: null, error: null }
      }
      h.logReads += 1
      const sorted = [...mine].sort((a, b) => (this.descending ? b.version - a.version : a.version - b.version))
      return { data: structuredClone(sorted.slice(0, this.max).map(({ version, entries }) => ({ version, entries }))), error: null }
    }
    then<A = { data: unknown; error: unknown }, B = never>(resolve?: ((value: { data: unknown; error: unknown }) => A | PromiseLike<A>) | null, reject?: ((reason: unknown) => B | PromiseLike<B>) | null) {
      return Promise.resolve(this.run()).then(resolve, reject)
    }
  }
  const logTable = {
    select: () => new LogQuery("select"),
    delete: () => new LogQuery("delete"),
    insert: async (row: { game: string; code: string; version: number; entries: unknown[] }) => {
      if (h.logError) return { error: { code: h.logError } }
      if (h.log.some((r) => r.game === row.game && r.code === row.code && r.version === row.version)) return { error: { code: "23505" } }
      h.order.push("log")
      h.log.push(structuredClone(row))
      return { error: null }
    },
  }
  class Delete extends Filters {
    async select() {
      const hook = h.beforeDelete
      h.beforeDelete = null
      hook?.()
      if (h.deleteError) return { data: null, error: h.deleteError }
      const key = `${this.filters.game}:${this.filters.code}`
      const row = h.rows.get(key)
      if (!row || row.version !== this.filters.version) return { data: [] as Array<{ code: string }>, error: null }
      h.rows.delete(key)
      return { data: [{ code: row.code }], error: null }
    }
  }
  const gamesTable = {
    select: () => new Select(),
    update: (patch: Partial<StoredRow>) => new Update(patch),
    delete: () => new Delete(),
    insert: async (row: Record<string, unknown>) => {
      const key = `${row.game}:${row.code}`
      if (h.rows.has(key)) return { error: { code: "23505" } }
      const now = new Date().toISOString()
      h.rows.set(key, { ...structuredClone(row), created_at: now, updated_at: now } as StoredRow)
      return { error: null }
    },
  }
  class LastMove extends Filters {
    async maybeSingle() {
      return { data: structuredClone(h.lastMove), error: null }
    }
  }
  const takeBackTable = { select: () => new LastMove() }
  /** `offer_take_back` and `mark_taken_back`, as the migration has them (`supabase/tests/take_back.sql` tests the real ones) */
  const lastMoveCalls: Record<string, (args: Record<string, unknown>) => void> = {
    offer_take_back: ({ p_version, p_player, p_state }) => {
      if (h.ranked || (h.lastMove?.taken && h.lastMove.player === p_player && h.lastMove.version === Number(p_version) - 1)) return
      h.lastMove = { version: Number(p_version), player: String(p_player), state: structuredClone(p_state), taken: false, made_at: new Date().toISOString() }
    },
    mark_taken_back: ({ p_version }) => {
      h.lastMove = { ...h.lastMove!, version: Number(p_version), state: null, taken: true, made_at: new Date().toISOString() }
    },
  }
  const db = {
    from: (table: string) => (table === "game_log" ? logTable : table === "game_take_back" ? takeBackTable : gamesTable),
    channel: () => ({
      httpSend: async () => {
        h.order.push("notify")
        return { success: true as const }
      },
    }),
    rpc: async (name: string, args: Record<string, unknown>) => {
      h.rpcCalls.push({ name, args })
      if (lastMoveCalls[name]) {
        lastMoveCalls[name](args)
        return { data: null, error: null }
      }
      return name === "busy_seats" ? { data: h.busy, error: null } : { data: null, error: { message: `function public.${name} does not exist` } }
    },
  }
  return { supabaseAdmin: () => db }
})

/** A game where the players move in turn and which ends after `length` moves. */
type TestState = { players: string[]; turn: number; length: number }
const isOver = (state: TestState) => state.turn >= state.length
const waitingFor = (state: TestState) => (isOver(state) ? [] : [state.players[state.turn % state.players.length]!])

const GAME: AnyGameDefinition = {
  id: "testgame",
  name: "Test game",
  minPlayers: 2,
  maxPlayers: 3,
  options: { rounds: { type: "number", label: "Rounds", defaultValue: 3, min: 1, max: 5 } },
  clientActions: ["move"],
  setup: ({ players, options }: { players: Array<{ id: string }>; options: Record<string, unknown> }): TestState => ({
    players: players.map((player) => player.id),
    turn: 0,
    length: Number(options.rounds),
  }),
  apply: (state: TestState, { playerId }: { playerId: string }): TestState => {
    if (!waitingFor(state).includes(playerId)) throw new EngineError("NOT_YOUR_TURN")
    return { ...state, turn: state.turn + 1 }
  },
  view: (state: TestState, playerId: string | null) => ({ me: playerId ? { id: playerId } : null, turn: state.turn }),
  isOver,
  waitingFor,
  autoPlayFor: (state: TestState) => ({ ...state, turn: state.turn + 1 }),
}

/** A game where several players owe a move at the same time (a simultaneous step); once all have played, the next round opens. */
type SimultaneousState = { players: string[]; pending: string[]; round: number }
const SIMULTANEOUS: AnyGameDefinition = {
  ...GAME,
  id: "simultaneous",
  apply: (state: SimultaneousState, { playerId }: { playerId: string }): SimultaneousState => {
    if (!state.pending.includes(playerId)) throw new EngineError("NOT_YOUR_TURN")
    return nextStep(state, playerId)
  },
  view: (state: SimultaneousState, playerId: string | null) => ({ me: playerId ? { id: playerId } : null, round: state.round }),
  isOver: (state: SimultaneousState) => state.round >= 5,
  waitingFor: (state: SimultaneousState) => state.pending,
  autoPlayFor: (state: SimultaneousState, playerId: string) => nextStep(state, playerId),
}
function nextStep(state: SimultaneousState, playerId: string): SimultaneousState {
  const pending = state.pending.filter((id) => id !== playerId)
  return pending.length ? { ...state, pending } : { ...state, pending: [...state.players], round: state.round + 1 }
}

/** A game where a turn takes two moves (draw, then play): after the first the player is still the one the game waits for. Each move is an action. */
type TwoMovesState = { players: string[]; turn: number; moves: number; length: number }
const upIn = (state: TwoMovesState) => state.players[state.turn % state.players.length]!
const TWO_MOVES: AnyGameDefinition = {
  ...GAME,
  id: "twomoves",
  apply: (state: TwoMovesState, { playerId }: { playerId: string }): TwoMovesState => {
    if (state.turn >= state.length || upIn(state) !== playerId) throw new EngineError("NOT_YOUR_TURN")
    return state.moves === 0 ? { ...state, moves: 1 } : { ...state, moves: 0, turn: state.turn + 1 }
  },
  view: (state: TwoMovesState, playerId: string | null) => ({ me: playerId ? { id: playerId } : null, turn: state.turn }),
  isOver: (state: TwoMovesState) => state.turn >= state.length,
  waitingFor: (state: TwoMovesState) => (state.turn >= state.length ? [] : [upIn(state)]),
  autoPlayFor: (state: TwoMovesState) => ({ ...state, moves: 0, turn: state.turn + 1 }),
}

const SLUG = "testgame"
const CODE = "ABC234"
const KEY = `${SLUG}:${CODE}`
const gameOf = (GAME: AnyGameDefinition) =>
  ({
    slug: SLUG,
    name: "Test game",
    tagline: "",
    sanityProjectId: "",
    live: true,
    indexable: false,
    binding: { SLUG, NAME: "Test game", GAME },
  }) as unknown as GameRouteContext["game"]
const game = gameOf(GAME)

const ann = { id: "p1", nickname: "Ann" }
const bob = { id: "p2", nickname: "Bob" }
const cy = { id: "p3", nickname: "Cy" }

const stored = () => h.rows.get(KEY)!

function seed(partial: Partial<StoredRow> = {}): StoredRow {
  const row: StoredRow = {
    game: SLUG,
    code: CODE,
    host_id: "p1",
    status: "lobby",
    players: [ann],
    options: { rounds: 3 },
    state: null,
    replay: [],
    takeover_votes: [],
    seen: {},
    ready_at: {},
    ready_deadline: null,
    version: 1,
    created_at: "2026-01-01T10:00:00.000Z",
    updated_at: "2026-01-01T10:00:00.000Z",
    ...partial,
  }
  h.rows.set(KEY, row)
  return row
}

/** A concurrent request wins the race for the next write: `change` is applied to the table and its version moves on. */
function race(change: (row: StoredRow) => Partial<StoredRow>) {
  h.beforeUpdate = () => {
    const row = stored()
    h.rows.set(KEY, { ...row, ...change(row), version: row.version + 1 })
  }
}

/** A table in play where the turn is at `turn` and the game ends after `length` moves; the players move in order. */
function playing(ids: string[], turn: number, length = 10, partial: Partial<StoredRow> = {}) {
  return seed({
    status: "playing",
    host_id: ids[0] ?? "",
    players: ids.map((id) => ({ id, nickname: id.toUpperCase() })),
    state: { players: ids, turn, length } satisfies TestState,
    version: 7,
    ...partial,
  })
}

/** A table whose game has not moved for ten minutes, with everyone seen a moment ago: the others may vote to play for the waiting player. */
const stalled = (ids: string[], turn: number, length = 10) =>
  playing(ids, turn, length, {
    seen: Object.fromEntries(ids.map((id) => [id, new Date().toISOString()])),
    updated_at: new Date(Date.now() - 10 * 60_000).toISOString(),
  })

/** A table in its ready check: the game set up for `ids`, `done` of them have said they are ready, and the time is up in `left` ms (negative: it was up that long ago). */
function starting(ids: string[], done: string[], left = 30_000, partial: Partial<StoredRow> = {}) {
  return seed({
    status: "starting",
    host_id: ids[0] ?? "",
    players: ids.map((id) => ({ id, nickname: id.toUpperCase() })),
    state: { players: ids, turn: 0, length: 3 } satisfies TestState,
    ready_at: Object.fromEntries(done.map((id) => [id, new Date().toISOString()])),
    ready_deadline: new Date(Date.now() + left).toISOString(),
    version: 7,
    ...partial,
  })
}

type Handler = (request: Request, context: GameRouteContext) => Promise<Response>
async function call(handler: Handler, body: unknown = {}, code: string | null = CODE, bound = game) {
  const url = `http://localhost/api/${SLUG}/games${code ? `/${code}` : ""}`
  return handler(new Request(url, { method: "POST", body: JSON.stringify(body) }), { game: bound, params: code ? { code } : {} })
}

/** What was sent to PostHog since the last call, once the responses have left (the `after` callbacks run). */
async function tracked() {
  await Promise.all(h.scheduled.splice(0).map((callback) => callback()))
  const sent = h.track.mock.calls.map(([event, distinctId, properties]) => ({ event, distinctId, properties }))
  h.track.mockClear()
  return sent
}
const names = async () => (await tracked()).map((entry) => entry.event)

/** Runs what the routes left for after the response (`after`), and waits for it: the writes that tell the database how a game began and ended. */
async function afterResponse() {
  await Promise.all(h.scheduled.splice(0).map((callback) => callback()))
}

beforeEach(() => {
  h.rows.clear()
  h.scheduled.length = 0
  h.beforeUpdate = null
  h.beforeDelete = null
  h.deleteError = null
  h.track.mockReset()
  h.seatMember.mockClear()
  h.record.mockClear()
  h.abandon.mockClear()
  h.started.mockClear()
  h.takenOver.mockClear()
  h.counted.mockClear()
  h.log = []
  h.logError = null
  h.lastMove = null
  h.ranked = false
  h.logReads = 0
  h.order.length = 0
  h.busy = []
  h.rpcCalls.length = 0
  h.playerId = null
  h.account = null
  h.settings.maxPlayers = 3
  h.settings.minPlayers = 2
  h.settings.turnTimeout = 60
})

describe("game_created", () => {
  it("is sent once the response has left, with the table's options and nothing a player typed", async () => {
    h.playerId = "p1"
    const response = await call(create, { nickname: "Ann" }, null)
    expect(response.status).toBe(200)
    expect(h.track).not.toHaveBeenCalled()
    expect((await tracked())).toEqual([{ event: "game_created", distinctId: "p1", properties: { game: SLUG, options: { rounds: 3 }, max_players: 3, locale: "en", visibility: "private" } }])
  })

  it("is not sent when the nickname is refused", async () => {
    h.playerId = "p1"
    expect((await call(create, { nickname: "  " }, null)).status).toBe(400)
    expect((await names())).toEqual([])
  })
})

describe("player_joined", () => {
  it("is sent for a seat taken, with the seat and the size of the table", async () => {
    seed()
    h.playerId = "p2"
    expect((await call(join, { nickname: "Bob" })).status).toBe(200)
    expect((await tracked())).toEqual([{ event: "player_joined", distinctId: "p2", properties: { game: SLUG, seat: 1, players: 2, visibility: "private" } }])
  })

  it("is sent once, for the seat really taken, when the write lost a race", async () => {
    seed()
    h.playerId = "p2"
    race((row) => ({ players: [...row.players, cy] }))
    expect((await call(join, { nickname: "Bob" })).status).toBe(200)
    expect((await tracked())).toEqual([{ event: "player_joined", distinctId: "p2", properties: { game: SLUG, seat: 2, players: 3, visibility: "private" } }])
    expect(stored().players.map((player) => player.id)).toEqual(["p1", "p3", "p2"])
  })

  it("is not sent when the same player was seated by another request in the meantime", async () => {
    seed()
    h.playerId = "p2"
    race((row) => ({ players: [...row.players, bob] }))
    expect((await call(join, { nickname: "Bobby" })).status).toBe(200)
    expect((await names())).toEqual([])
    expect(stored().players).toEqual([ann, { id: "p2", nickname: "Bobby" }])
  })

  it("is not sent for a rename in the lobby, a full table or a game in progress", async () => {
    seed({ players: [ann, bob] })
    h.playerId = "p2"
    expect((await call(join, { nickname: "Bobby" })).status).toBe(200)

    seed({ players: [ann, bob, cy] })
    h.playerId = "p4"
    expect((await call(join, { nickname: "Dee" })).status).toBe(409)

    playing(["p1", "p2"], 0)
    expect((await call(join, { nickname: "Dee" })).status).toBe(409)
    expect((await names())).toEqual([])
  })
})

describe("who sits down", () => {
  const seated = () => [...h.rows.values()][0]!.players

  it("is the account of a visitor who is signed in: its name and its picture, taken on the server, whatever the request says", async () => {
    h.playerId = "p1"
    h.account = { id: "acct-anne", nickname: "Anne Martin", avatarUrl: "https://cdn.example/anne.png" }
    expect((await call(create, { nickname: "Someone else", avatarUrl: "https://evil.example/x.png" }, null)).status).toBe(200)
    expect(seated()).toEqual([{ id: "p1", nickname: "Anne Martin", avatarUrl: "https://cdn.example/anne.png" }])
  })

  it("is the nickname that a guest typed, with no picture", async () => {
    h.playerId = "p1"
    expect((await call(create, { nickname: "  Ann  ", avatarUrl: "https://evil.example/x.png" }, null)).status).toBe(200)
    expect(seated()).toEqual([{ id: "p1", nickname: "Ann" }])
  })

  it("is the account again at the table of somebody else, and an account needs no nickname", async () => {
    seed()
    h.playerId = "p2"
    h.account = { id: "acct-bob", nickname: "Bob B.", avatarUrl: null }
    expect((await call(join, {})).status).toBe(200)
    expect(stored().players).toEqual([ann, { id: "p2", nickname: "Bob B." }])
  })

  it("still refuses a guest with no nickname", async () => {
    seed()
    h.playerId = "p2"
    expect((await call(join, {})).status).toBe(400)
    expect(stored().players).toEqual([ann])
  })

  it("gives the engine the id and the nickname of each player and nothing else: the picture of an account is for the seat labels, not for the state", async () => {
    seed({ players: [{ ...ann, avatarUrl: "https://cdn.example/ann.png" }, bob] })
    h.playerId = "p1"
    const setup = vi.fn(GAME.setup)
    expect((await call(start, {}, CODE, gameOf({ ...GAME, setup }))).status).toBe(200)
    expect(setup.mock.calls[0]![0].players).toEqual([ann, bob])
  })
})

describe("whose seat it is", () => {
  const settle = () => h.scheduled.splice(0).forEach((callback) => callback())

  it("is told to the database for a member who opens a table, once the response has left, and never to the browser", async () => {
    h.playerId = "p1"
    h.account = { id: "acct-anne", nickname: "Anne Martin", avatarUrl: null }
    const response = await call(create, {}, null)
    expect(response.status).toBe(200)
    expect(h.seatMember).not.toHaveBeenCalled()
    settle()
    const code = [...h.rows.values()][0]!.code
    expect(h.seatMember).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), code, "p1", "acct-anne")
    expect(JSON.stringify(await response.json())).not.toContain("acct-anne")
  })

  it("is told for a member who joins a table", async () => {
    seed()
    h.playerId = "p2"
    h.account = { id: "acct-bob", nickname: "Bob B.", avatarUrl: null }
    expect((await call(join, {})).status).toBe(200)
    settle()
    expect(h.seatMember).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), CODE, "p2", "acct-bob")
  })

  it("is told with no account for a guest, so that nothing is written", async () => {
    seed()
    h.playerId = "p2"
    expect((await call(join, { nickname: "Bob" })).status).toBe(200)
    settle()
    expect(h.seatMember).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), CODE, "p2", null)
  })

  it("is not told for the demo account of development: it is in no database", async () => {
    seed()
    h.playerId = "p2"
    h.account = { id: "demo", nickname: "Oré", avatarUrl: null }
    expect((await call(join, {})).status).toBe(200)
    settle()
    expect(h.seatMember).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), CODE, "p2", null)
  })
})

describe("game_started", () => {
  it("is sent for the host when the last player says they are ready, not when the host starts the table", async () => {
    seed({ players: [ann, bob] })
    h.playerId = "p1"
    expect((await call(start)).status).toBe(200)
    expect(stored().status).toBe("starting")
    expect((await names())).toEqual([])

    expect((await call(ready)).status).toBe(200)
    expect((await names())).toEqual([])
    h.playerId = "p2"
    expect((await call(ready)).status).toBe(200)
    expect((await tracked())).toEqual([{ event: "game_started", distinctId: "p1", properties: { game: SLUG, players: 2, options: { rounds: 3 }, visibility: "private", group: groupOf(SLUG, stored().players) } }])
    expect(stored().status).toBe("playing")
  })

  it("is not sent when someone else starts, the table is too small, the game already started or is being started", async () => {
    seed({ players: [ann, bob] })
    h.playerId = "p2"
    expect((await call(start)).status).toBe(403)

    seed()
    h.playerId = "p1"
    expect((await call(start)).status).toBe(400)

    playing(["p1", "p2"], 0)
    expect((await call(start)).status).toBe(409)

    starting(["p1", "p2"], [])
    expect((await call(start)).status).toBe(409)
    expect((await names())).toEqual([])
  })

  it("is sent once when the last two players say they are ready at the same time", async () => {
    starting(["p1", "p2", "p3"], ["p1"])
    h.playerId = "p2"
    // p3's request wins the race for the next write, so p2's runs again on the table as it is then, and p2 is the last
    race((row) => ({ ready_at: { ...row.ready_at, p3: new Date().toISOString() } }))
    expect((await call(ready)).status).toBe(200)
    expect((await tracked())).toEqual([{ event: "game_started", distinctId: "p1", properties: { game: SLUG, players: 3, options: { rounds: 3 }, visibility: "private", group: groupOf(SLUG, stored().players) } }])
    expect(stored().status).toBe("playing")
  })

  it("is not sent by a request that lost the race to the one that began the game", async () => {
    starting(["p1", "p2"], ["p1"])
    h.playerId = "p2"
    race(() => ({ status: "playing", ready_at: {}, ready_deadline: null }))
    expect((await call(ready)).status).toBe(200)
    expect((await names())).toEqual([])
    expect(stored().status).toBe("playing")
  })
})

describe("who may find the table, in the counts", () => {
  const PUBLIC = { visibility: "public", minRank: null, language: null, pace: "normal", seats: 3 }
  const visibilities = async () => (await tracked()).map((entry) => [entry.event, (entry.properties as { visibility?: unknown }).visibility])

  it("is told when a table opens: public for one opened to everyone, private for one that sets nothing", async () => {
    h.playerId = "p1"
    await call(create, { nickname: "Ann", settings: PUBLIC }, null)
    await call(create, { nickname: "Ann" }, null)
    await call(create, { nickname: "Ann", settings: { ...PUBLIC, visibility: "private" } }, null)
    expect(await visibilities()).toEqual([
      ["game_created", "public"],
      ["game_created", "private"],
      ["game_created", "private"],
    ])
  })

  it("is told when somebody sits down, from what the host set for the table", async () => {
    seed({ settings: PUBLIC })
    h.playerId = "p2"
    await call(join, { nickname: "Bob" })
    expect(await visibilities()).toEqual([["player_joined", "public"]])
  })

  it("is told when the game begins, from what the host set for the table", async () => {
    starting(["p1", "p2"], ["p1"], 30_000, { settings: PUBLIC })
    h.playerId = "p2"
    expect((await call(ready)).status).toBe(200)
    expect(await visibilities()).toEqual([["game_started", "public"]])
  })

  it("is private for a table that kept no setting: a table of before", async () => {
    starting(["p1", "p2"], ["p1"])
    h.playerId = "p2"
    await call(ready)
    expect(await visibilities()).toEqual([["game_started", "private"]])
  })

  it("is nothing but the word, and the settings of the table do not go with it", async () => {
    seed({ settings: { ...PUBLIC, minRank: "Silver", language: "fr" } })
    h.playerId = "p2"
    await call(join, { nickname: "Bob" })
    for (const entry of (await tracked())) {
      assertNoPersonalData(entry.properties)
      expect(Object.keys(entry.properties).sort()).toEqual(["game", "players", "seat", "visibility"])
    }
  })
})

describe("the ready check", () => {
  const body = async (response: Response) => (await response.json()) as { status: string; ready: string[]; readyInMs: number | null; meId: string | null; players: Array<{ id: string }>; view: unknown }

  it("is opened by the host's start: the game is set up for the seats, the table is starting and the players have a minute", async () => {
    seed({ players: [ann, bob] })
    h.playerId = "p1"
    const before = Date.now()
    const table = await body(await call(start))
    expect(table).toMatchObject({ status: "starting", ready: [], meId: "p1" })
    // The board of a seated player is drawn from their view of the game, behind the curtain
    expect(table.view).toEqual({ me: { id: "p1" }, turn: 0 })
    expect(table.readyInMs).toBeGreaterThan(59_000)
    expect(table.readyInMs).toBeLessThanOrEqual(60_000)
    expect(stored()).toMatchObject({ status: "starting", state: { players: ["p1", "p2"], turn: 0, length: 3 }, ready_at: {} })
    expect(Date.parse(stored().ready_deadline!)).toBeGreaterThanOrEqual(before + 60_000)
  })

  it("marks each player who says they are ready, in seat order, and begins the game with the last one", async () => {
    starting(["p1", "p2", "p3"], [])
    h.playerId = "p3"
    expect(await body(await call(ready))).toMatchObject({ status: "starting", ready: ["p3"] })
    h.playerId = "p1"
    expect(await body(await call(ready))).toMatchObject({ status: "starting", ready: ["p1", "p3"] })
    const version = stored().version

    h.playerId = "p2"
    const table = await body(await call(ready))
    expect(table).toMatchObject({ status: "playing", ready: [], readyInMs: null })
    expect(table.view).toEqual({ me: { id: "p2" }, turn: 0 })
    expect(stored()).toMatchObject({ status: "playing", ready_at: {}, ready_deadline: null, state: { players: ["p1", "p2", "p3"], turn: 0, length: 3 } })
    expect(stored().version).toBe(version + 1)
  })

  it("lets the game be played once it has begun, and not before", async () => {
    starting(["p1", "p2"], ["p1"])
    h.playerId = "p1"
    expect((await call(action, { type: "move" })).status).toBe(409)
    h.playerId = "p2"
    await call(ready)
    h.playerId = "p1"
    expect((await call(action, { type: "move" })).status).toBe(200)
  })

  it("changes nothing when a player says it again, when it is not a ready check, or for a stranger who is refused", async () => {
    starting(["p1", "p2"], ["p1"])
    h.playerId = "p1"
    const version = stored().version
    expect((await call(ready)).status).toBe(200)
    expect(stored().version).toBe(version)

    h.playerId = "stranger"
    expect((await call(ready)).status).toBe(403)
    h.playerId = null
    expect((await call(ready)).status).toBe(403)

    for (const status of ["lobby", "playing", "over"] as const) {
      seed({ status, players: [ann, bob], state: status === "lobby" ? null : { players: ["p1", "p2"], turn: 0, length: 3 } })
      h.playerId = "p2"
      expect(await body(await call(ready))).toMatchObject({ status })
      expect(stored().version).toBe(1)
    }
  })

  it("ends when the time is up, at the first look at the table: whoever was not ready is unseated and the others are back in the lobby", async () => {
    starting(["p1", "p2", "p3"], ["p1", "p3"], -1000)
    h.playerId = "p3"
    const table = await body(await call(read))
    expect(table).toMatchObject({ status: "lobby", ready: [], readyInMs: null, meId: "p3", view: null })
    expect(table.players.map((player) => player.id)).toEqual(["p1", "p3"])
    expect(stored()).toMatchObject({ status: "lobby", host_id: "p1", state: null, ready_at: {}, ready_deadline: null })
    expect((await names())).toEqual([])
  })

  it("gives the unseated player a table they are not at any more, and hands the table to the first seat left when the host was not ready", async () => {
    starting(["p1", "p2", "p3"], ["p2", "p3"], -1000)
    h.playerId = "p1"
    const table = await body(await call(read))
    expect(table).toMatchObject({ status: "lobby", meId: null })
    expect(stored()).toMatchObject({ host_id: "p2" })
    expect(stored().players.map((player) => player.id)).toEqual(["p2", "p3"])
  })

  it("is ended by a player who says they are ready too late, who is then unseated like the others who were not", async () => {
    starting(["p1", "p2"], ["p1"], -1000)
    h.playerId = "p2"
    expect(await body(await call(ready))).toMatchObject({ status: "lobby", meId: null })
    expect(stored().players.map((player) => player.id)).toEqual(["p1"])
    expect((await names())).toEqual([])
  })

  it("does not touch a ready check that still has time, whoever looks at it", async () => {
    starting(["p1", "p2"], ["p1"], 30_000)
    h.playerId = "p2"
    const version = stored().version
    expect(await body(await call(read))).toMatchObject({ status: "starting", ready: ["p1"], meId: "p2" })
    expect(stored().version).toBe(version)
  })

  it("lets the host start again once it has ended, with the players who are left", async () => {
    starting(["p1", "p2", "p3"], ["p1", "p2"], -1000)
    h.playerId = "p1"
    expect(await body(await call(start))).toMatchObject({ status: "starting", ready: [] })
    expect(stored().players.map((player) => player.id)).toEqual(["p1", "p2"])
    expect(stored().state).toMatchObject({ players: ["p1", "p2"] })
  })

  it("is ended for everybody by a player who leaves it, who is unseated, the game set up for the seats it had dropped", async () => {
    starting(["p1", "p2", "p3"], ["p1", "p2"])
    h.playerId = "p3"
    expect(await body(await call(leave))).toMatchObject({ status: "lobby", meId: null })
    expect(stored()).toMatchObject({ status: "lobby", host_id: "p1", state: null, ready_at: {}, ready_deadline: null })
    expect(stored().players.map((player) => player.id)).toEqual(["p1", "p2"])

    starting(["p1", "p2", "p3"], [])
    h.playerId = "p1"
    await call(leave)
    expect(stored()).toMatchObject({ status: "lobby", host_id: "p2" })

    starting(["p1", "p2"], [])
    h.playerId = "stranger"
    const version = stored().version
    await call(leave)
    expect(stored()).toMatchObject({ status: "starting", version })
  })

  it("goes on without a player whom the host removes: a new game for the seats that stay, the whole time, and nobody marked ready", async () => {
    starting(["p1", "p2", "p3"], ["p1", "p2"], 5_000)
    h.playerId = "p1"
    const table = await body(await call(kick, { playerId: "p3" }))
    expect(table).toMatchObject({ status: "starting", ready: [], meId: "p1" })
    expect(table.readyInMs).toBeGreaterThan(50_000)
    expect(stored()).toMatchObject({ status: "starting", host_id: "p1", state: { players: ["p1", "p2"], turn: 0 } })
    expect(stored().players.map((player) => player.id)).toEqual(["p1", "p2"])
    // The game then begins with the two of them
    await call(ready)
    h.playerId = "p2"
    expect(await body(await call(ready))).toMatchObject({ status: "playing" })
    // The one who was removed is not at the table
    h.playerId = "p3"
    expect(await body(await call(read))).toMatchObject({ meId: null })
  })

  it("is over when the host removes a player and too few are left, and the table of a group is then gone", async () => {
    starting(["p1", "p2"], ["p1"])
    h.playerId = "p1"
    expect(await body(await call(kick, { playerId: "p2" }))).toMatchObject({ status: "lobby", meId: "p1" })
    expect(stored().players.map((player) => player.id)).toEqual(["p1"])

    starting(["p1", "p2"], ["p1"], 30_000, { settings: { visibility: "private", party: true } })
    expect((await call(kick, { playerId: "p2" })).status).toBe(200)
    expect(h.rows.size).toBe(0)
  })

  it("lets only the host remove a player, never themselves, never at a ranked table nor out of a ready check", async () => {
    const refused = async (who: string | null, playerId: unknown, status: number, error: string) => {
      h.playerId = who
      const version = stored().version
      const answer = await call(kick, { playerId })
      expect([answer.status, ((await answer.json()) as { error: string }).error]).toEqual([status, error])
      expect(stored().version).toBe(version)
    }
    starting(["p1", "p2", "p3"], [])
    await refused("p2", "p3", 403, "HOST_ONLY")
    await refused(null, "p3", 403, "HOST_ONLY")
    await refused("p1", "p1", 400, "INVALID_TARGET")
    await refused("p1", 3, 400, "INVALID_REQUEST")
    starting(["p1", "p2", "p3"], [], 30_000, { settings: { visibility: "public", ranked: true } })
    await refused("p1", "p2", 409, "RANKED_TABLE_LOCKED")
    playing(["p1", "p2", "p3"], 0)
    await refused("p1", "p2", 409, "GAME_IN_PROGRESS")
    seed({ players: [ann, bob] })
    await refused("p1", "p2", 409, "GAME_NOT_STARTED")
  })

  it("does not change when the host removes a player who has just gone, and removes the right one after a lost race", async () => {
    starting(["p1", "p2", "p3"], [])
    h.playerId = "p1"
    const version = stored().version
    expect((await call(kick, { playerId: "ghost" })).status).toBe(200)
    expect(stored().version).toBe(version)
    race(() => ({ ready_at: { p2: new Date().toISOString() } }))
    expect((await call(kick, { playerId: "p3" })).status).toBe(200)
    expect(stored().players.map((player) => player.id)).toEqual(["p1", "p2"])
  })

  it("is cancelled for the whole group by any of its members, and its table goes", async () => {
    starting(["p1", "p2", "p3"], ["p1"], 30_000, { settings: { visibility: "private", party: true } })
    h.playerId = "p2"
    expect((await call(leave)).status).toBe(200)
    expect(h.rows.size).toBe(0)
  })

  it("turns away a new player and the host's changes to the options while the game is being set up", async () => {
    starting(["p1", "p2"], [])
    h.playerId = "p3"
    expect((await call(join, { nickname: "Cy" })).status).toBe(409)
    h.playerId = "p1"
    expect((await call(options, { options: { rounds: 5 } })).status).toBe(409)
    expect(stored()).toMatchObject({ status: "starting", options: { rounds: 3 } })
  })

  it("makes whoever sits down at a lobby that its ready check emptied the host, when the table could not be deleted (it is deleted otherwise: PLT-21)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    h.deleteError = { code: "57P01", message: "terminating connection" }
    starting(["p1", "p2"], [], -1000)
    h.playerId = "p1"
    await call(read)
    expect(stored().players).toEqual([])
    h.deleteError = null
    h.playerId = "p3"
    expect((await call(join, { nickname: "Cy" })).status).toBe(200)
    expect(stored()).toMatchObject({ host_id: "p3", players: [cy] })
  })
})

describe("game_finished", () => {
  it("is sent for the move that ends the game, and only for that one", async () => {
    playing(["p1", "p2"], 1, 3)
    h.playerId = "p2"
    expect((await call(action, { type: "move" })).status).toBe(200)
    expect((await names())).toEqual([])

    h.playerId = "p1"
    expect((await call(action, { type: "move" })).status).toBe(200)
    const [finished, ...others] = (await tracked())
    expect(others).toEqual([])
    expect(finished).toMatchObject({
      event: "game_finished",
      distinctId: "p1",
      properties: { game: SLUG, players: 2, moves_count: 9, ended_by: "natural", approximate: true },
    })
    expect(typeof (finished?.properties as { duration_s?: unknown }).duration_s).toBe("number")
    expect(stored().status).toBe("over")
  })

  it("is not sent for a move the engine refuses", async () => {
    playing(["p1", "p2"], 2, 3)
    h.playerId = "p2"
    expect((await call(action, { type: "move" })).status).toBe(400)
    expect((await names())).toEqual([])
  })
})

describe("rematch_started", () => {
  it("is sent when the last vote restarts the table, not for the first vote nor for a repeated one", async () => {
    seed({ status: "over", players: [ann, bob], state: { players: ["p1", "p2"], turn: 3, length: 3 } })
    h.playerId = "p1"
    expect((await call(replay)).status).toBe(200)
    expect((await call(replay)).status).toBe(200)
    expect((await names())).toEqual([])
    expect(stored().status).toBe("over")

    h.playerId = "p2"
    expect((await call(replay)).status).toBe(200)
    expect((await tracked())).toEqual([{ event: "rematch_started", distinctId: "p2", properties: { game: SLUG } }])
    expect(stored().status).toBe("playing")
  })

  it("is not sent while the game is not over", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    expect((await call(replay)).status).toBe(409)
    expect((await names())).toEqual([])
  })
})

describe("takeover events", () => {
  it("sends takeover_vote_started for the first vote of a stalled turn, and nothing for the same vote again", async () => {
    stalled(["p1", "p2", "p3"], 1)
    h.playerId = "p1"
    expect((await call(takeover)).status).toBe(200)
    expect((await tracked())).toEqual([{ event: "takeover_vote_started", distinctId: "p1", properties: { game: SLUG } }])
    expect(stored().takeover_votes).toHaveLength(1)

    expect((await call(takeover)).status).toBe(200)
    expect((await names())).toEqual([])
  })

  it("sends takeover_completed and turn_auto_played, not started again, for the vote that completes the takeover", async () => {
    stalled(["p1", "p2", "p3"], 1)
    h.playerId = "p1"
    await call(takeover)
    expect((await names())).toEqual(["takeover_vote_started"])

    h.playerId = "p3"
    expect((await call(takeover)).status).toBe(200)
    expect((await tracked())).toEqual([
      { event: "takeover_completed", distinctId: "p3", properties: { game: SLUG } },
      { event: "turn_auto_played", distinctId: "p3", properties: { game: SLUG, reason: "takeover" } },
    ])
    expect((stored().state as TestState).turn).toBe(2)
    expect(stored().takeover_votes).toEqual([])
  })

  it("sends started, completed and auto-played from one request on a table of two", async () => {
    stalled(["p1", "p2"], 1)
    h.playerId = "p1"
    expect((await call(takeover)).status).toBe(200)
    expect((await names())).toEqual(["takeover_vote_started", "takeover_completed", "turn_auto_played"])
  })

  it("sends one turn_auto_played per player played for when a step owed by several players is taken over", async () => {
    seed({
      status: "playing",
      players: [ann, bob, cy],
      state: { players: ["p1", "p2", "p3"], pending: ["p2", "p3"], round: 0 } satisfies SimultaneousState,
      version: 7,
      seen: { p1: new Date().toISOString() },
      updated_at: new Date(Date.now() - 10 * 60_000).toISOString(),
    })
    h.playerId = "p1"
    expect((await call(takeover, {}, CODE, gameOf(SIMULTANEOUS))).status).toBe(200)
    const played = { event: "turn_auto_played", distinctId: "p1", properties: { game: SLUG, reason: "takeover" } }
    expect((await tracked())).toEqual([
      { event: "takeover_vote_started", distinctId: "p1", properties: { game: SLUG } },
      { event: "takeover_completed", distinctId: "p1", properties: { game: SLUG } },
      played,
      played,
    ])
    expect((stored().state as SimultaneousState).round).toBe(1)
  })

  it("adds game_finished when the move played for the absent player ends the game", async () => {
    stalled(["p1", "p2"], 1, 2)
    h.playerId = "p1"
    expect((await call(takeover)).status).toBe(200)
    expect((await names())).toEqual(["takeover_vote_started", "takeover_completed", "turn_auto_played", "game_finished"])
    expect(stored().status).toBe("over")
  })

  it("does not keep the 'started' flag of a run whose write was lost, when the vote turns out to be there already", async () => {
    const row = stalled(["p1", "p2", "p3"], 1)
    h.playerId = "p1"
    const fingerprint = stateFingerprint(row.state)
    race(() => ({ takeover_votes: [voteEntry(fingerprint, { voter: "p1", target: "p2" })] }))
    expect((await call(takeover)).status).toBe(200)
    expect((await names())).toEqual([])
  })

  it("sends nothing when the turn is not stalled yet", async () => {
    playing(["p1", "p2", "p3"], 1, 10, { updated_at: new Date().toISOString() })
    h.playerId = "p1"
    expect((await call(takeover)).status).toBe(409)
    expect((await names())).toEqual([])
  })
})

describe("the result of a game", () => {
  it("is written down once the response has left, for the move that ends the game and for that one only", async () => {
    playing(["p1", "p2"], 1, 3)
    h.playerId = "p2"
    expect((await call(action, { type: "move" })).status).toBe(200)
    await afterResponse()
    expect(h.record).not.toHaveBeenCalled()

    h.playerId = "p1"
    expect((await call(action, { type: "move" })).status).toBe(200)
    expect(h.record).not.toHaveBeenCalled()
    await afterResponse()
    expect(h.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), expect.objectContaining({ code: CODE, status: "over", version: 9 }))
  })

  it("is written once when two requests end the game together: the other is refused, as it always was", async () => {
    playing(["p1", "p2"], 2, 3)
    h.playerId = "p1"
    const answers = await Promise.all([call(action, { type: "move" }), call(action, { type: "move" })])
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409])
    await afterResponse()
    expect(h.record).toHaveBeenCalledTimes(1)
    expect(stored().status).toBe("over")
  })

  it("is not written by a move the engine refuses, nor by one that lost the race to the move that ended the game", async () => {
    playing(["p1", "p2"], 2, 3)
    h.playerId = "p2"
    expect((await call(action, { type: "move" })).status).toBe(400)

    h.playerId = "p1"
    race(() => ({ status: "over", state: { players: ["p1", "p2"], turn: 3, length: 3 } satisfies TestState }))
    expect((await call(action, { type: "move" })).status).toBe(409)
    await afterResponse()
    expect(h.record).not.toHaveBeenCalled()
  })

  it("is written, with the players the others played for named, when a takeover ends the game; they are told to the table first", async () => {
    stalled(["p1", "p2"], 1, 2)
    h.playerId = "p1"
    expect((await call(takeover)).status).toBe(200)
    await afterResponse()
    expect(h.takenOver).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), CODE, ["p2"])
    expect(h.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), expect.objectContaining({ status: "over" }), { takenOver: ["p2"] })
    expect(h.takenOver.mock.invocationCallOrder[0]).toBeLessThan(h.record.mock.invocationCallOrder[0]!)
  })

  it("tells the table who was played for by a takeover that does not end the game, and writes no result; a vote alone tells nothing", async () => {
    stalled(["p1", "p2", "p3"], 1)
    h.playerId = "p1"
    expect((await call(takeover)).status).toBe(200)
    await afterResponse()
    expect(h.takenOver).not.toHaveBeenCalled()

    h.playerId = "p3"
    expect((await call(takeover)).status).toBe(200)
    await afterResponse()
    expect(h.takenOver).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), CODE, ["p2"])
    expect(h.record).not.toHaveBeenCalled()
  })

  it("is written for a debug command that ends the game, marked as one, and not again by a command that finds the game over", async () => {
    const debuggable = gameOf({ ...GAME, debug: { over: (state: TestState) => ({ ...state, turn: state.length }) } })
    playing(["p1", "p2"], 1, 5)
    h.playerId = "p1"
    expect((await call(debug, { command: "over" }, CODE, debuggable)).status).toBe(200)
    await afterResponse()
    expect(h.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), expect.objectContaining({ status: "over" }), { debug: true })

    h.record.mockClear()
    h.abandon.mockClear()
    expect((await call(debug, { command: "over" }, CODE, debuggable)).status).toBe(200)
    await afterResponse()
    expect(h.record).not.toHaveBeenCalled()
  })

  it("is not written by a debug command that leaves the game going, and a debug start begins a game", async () => {
    const debuggable = gameOf({ ...GAME, debug: { turn: (state: TestState) => ({ ...state, turn: state.turn + 1 }) } })
    playing(["p1", "p2"], 1, 5)
    h.playerId = "p1"
    expect((await call(debug, { command: "turn" }, CODE, debuggable)).status).toBe(200)
    await afterResponse()
    expect(h.record).not.toHaveBeenCalled()
    expect(h.started).not.toHaveBeenCalled()

    expect((await call(debug, { command: "start" }, CODE, debuggable)).status).toBe(200)
    await afterResponse()
    expect(h.started).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), expect.objectContaining({ code: CODE, status: "playing" }))
    expect(h.record).not.toHaveBeenCalled()
  })
})

describe("the experience of a player", () => {
  it("is counted for the player who played a move, once the response has left, and for nobody else", async () => {
    playing(["p1", "p2"], 1, 5)
    h.playerId = "p2"
    expect((await call(action, { type: "move" })).status).toBe(200)
    expect(h.counted).not.toHaveBeenCalled()
    await afterResponse()
    expect(h.counted).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), CODE, "p2")
    expect(h.record).not.toHaveBeenCalled()
  })

  it("counts the move that ends the game before the result is written, which reads what was counted", async () => {
    playing(["p1", "p2"], 2, 3)
    h.playerId = "p1"
    let release: () => void = () => {}
    h.counted.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          release = () => resolve()
        }),
    )
    expect((await call(action, { type: "move" })).status).toBe(200)
    const left = afterResponse()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(h.counted).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), CODE, "p1")
    expect(h.record).not.toHaveBeenCalled()
    release()
    await left
    expect(h.record).toHaveBeenCalledTimes(1)
  })

  it("counts every move of a turn that takes several: an action is a point, whatever the turn it belongs to", async () => {
    const twoMoves = gameOf(TWO_MOVES)
    seed({ status: "playing", players: [ann, bob], state: { players: ["p1", "p2"], turn: 0, moves: 0, length: 4 } satisfies TwoMovesState, version: 7 })
    h.playerId = "p1"
    // The first move of the turn: p1 is still the one the game waits for, and it counts
    expect((await call(action, { type: "move" }, CODE, twoMoves)).status).toBe(200)
    await afterResponse()
    expect(h.counted).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), CODE, "p1")
    // The second move completes the turn and counts as well
    expect((await call(action, { type: "move" }, CODE, twoMoves)).status).toBe(200)
    await afterResponse()
    expect(h.counted.mock.calls.map((args) => args[2])).toEqual(["p1", "p1"])
  })

  it("counts the move of each player of a step they play at once, the last one included", async () => {
    const simultaneous = gameOf(SIMULTANEOUS)
    seed({ status: "playing", players: [ann, bob, cy], state: { players: ["p1", "p2", "p3"], pending: ["p1", "p2", "p3"], round: 0 } satisfies SimultaneousState, version: 7 })
    for (const player of ["p1", "p2", "p3"]) {
      h.playerId = player
      expect((await call(action, { type: "move" }, CODE, simultaneous)).status).toBe(200)
    }
    await afterResponse()
    expect(h.counted.mock.calls.map((args) => args[2])).toEqual(["p1", "p2", "p3"])
  })

  it("is not counted for what the game allows without waiting for it, such as a bet changed while the others think", async () => {
    const changing = gameOf({ ...SIMULTANEOUS, apply: (state: SimultaneousState, { playerId }: { playerId: string }) => (state.pending.includes(playerId) ? nextStep(state, playerId) : state) } as AnyGameDefinition)
    seed({ status: "playing", players: [ann, bob], state: { players: ["p1", "p2"], pending: ["p1", "p2"], round: 0 } satisfies SimultaneousState, version: 7 })
    h.playerId = "p1"
    for (let tries = 0; tries < 4; tries++) expect((await call(action, { type: "move" }, CODE, changing)).status).toBe(200)
    await afterResponse()
    expect(h.counted).toHaveBeenCalledTimes(1)
  })

  it("is not counted for a move the engine refuses, nor for one that lost the race to the move that ended the game", async () => {
    playing(["p1", "p2"], 2, 3)
    h.playerId = "p2"
    expect((await call(action, { type: "move" })).status).toBe(400)

    h.playerId = "p1"
    race(() => ({ status: "over", state: { players: ["p1", "p2"], turn: 3, length: 3 } satisfies TestState }))
    expect((await call(action, { type: "move" })).status).toBe(409)
    await afterResponse()
    expect(h.counted).not.toHaveBeenCalled()
  })

  it("is not counted for what the server plays for a player: a takeover, nor a debug command", async () => {
    stalled(["p1", "p2", "p3"], 1)
    h.playerId = "p1"
    expect((await call(takeover)).status).toBe(200)
    h.playerId = "p3"
    expect((await call(takeover)).status).toBe(200)
    await afterResponse()
    expect(h.takenOver).toHaveBeenCalledTimes(1)
    expect(h.counted).not.toHaveBeenCalled()

    const debuggable = gameOf({ ...GAME, debug: { turn: (state: TestState) => ({ ...state, turn: state.turn + 1 }) } })
    h.playerId = "p1"
    expect((await call(debug, { command: "turn" }, CODE, debuggable)).status).toBe(200)
    await afterResponse()
    expect(h.counted).not.toHaveBeenCalled()
  })
})

describe("the start of a game", () => {
  it("is told to the table when the last player says they are ready, once the response has left, and not before", async () => {
    starting(["p1", "p2"], [])
    h.playerId = "p1"
    expect((await call(ready)).status).toBe(200)
    await afterResponse()
    expect(h.started).not.toHaveBeenCalled()

    h.playerId = "p2"
    expect((await call(ready)).status).toBe(200)
    expect(h.started).not.toHaveBeenCalled()
    await afterResponse()
    expect(h.started).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), expect.objectContaining({ code: CODE, status: "playing" }))
  })

  it("is told again when the last vote of a rematch starts the next game, and not for the votes before it", async () => {
    seed({ status: "over", players: [ann, bob], state: { players: ["p1", "p2"], turn: 3, length: 3 } })
    h.playerId = "p1"
    expect((await call(replay)).status).toBe(200)
    await afterResponse()
    expect(h.started).not.toHaveBeenCalled()

    h.playerId = "p2"
    expect((await call(replay)).status).toBe(200)
    await afterResponse()
    expect(h.started).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), expect.objectContaining({ status: "playing" }))
  })
})

describe("a ranked table", () => {
  it("is opened with its flag; a normal table is opened without the column at all, as it always was", async () => {
    const host = { id: "p1", nickname: "Ann" }
    await createGame(game, host)
    expect([...h.rows.values()]).toHaveLength(1)
    expect([...h.rows.values()][0]).not.toHaveProperty("ranked")

    h.rows.clear()
    await createGame(game, host, undefined, { ranked: true })
    expect([...h.rows.values()][0]).toMatchObject({ ranked: true, status: "lobby" })
  })
})

describe("chat_message_sent", () => {
  it("says a text was sent, never what it said", async () => {
    seed({ players: [ann, bob] })
    h.playerId = "p1"
    expect((await call(chat, { text: "the password is swordfish" })).status).toBe(200)
    const sent = (await tracked())
    expect(sent).toEqual([{ event: "chat_message_sent", distinctId: "p1", properties: { game: SLUG, kind: "text" } }])
    expect(JSON.stringify(sent)).not.toContain("swordfish")
  })

  it("says a reaction was sent, not which one", async () => {
    seed({ players: [ann, bob] })
    h.playerId = "p2"
    const reaction = [...DEFAULT_REACTION_IDS][0]!
    expect((await call(chat, { reaction })).status).toBe(200)
    expect((await tracked())).toEqual([{ event: "chat_message_sent", distinctId: "p2", properties: { game: SLUG, kind: "reaction" } }])
  })

  it("sends nothing for a message that is refused", async () => {
    seed({ players: [ann, bob] })
    h.playerId = null
    expect((await call(chat, { text: "hello" })).status).toBe(401)
    h.playerId = "stranger"
    expect((await call(chat, { text: "hello" })).status).toBe(403)
    h.playerId = "p1"
    expect((await call(chat, { text: "   " })).status).toBe(400)
    expect((await names())).toEqual([])
  })
})

// A game that says what its moves did: each move is an event of the log, and the mover also looks at a card that only they may read in full.
type Moved = { kind: "moved"; by: string; turn: number }
const LOGGED: AnyGameDefinition = {
  ...GAME,
  id: "logged",
  step: (state: TestState, action: { playerId: string }) => ({
    state: GAME.apply(state, action),
    events: [
      { event: { kind: "moved", by: action.playerId, turn: state.turn } satisfies Moved },
      { event: { kind: "looked", by: action.playerId, card: 100 + state.turn }, to: [action.playerId], masked: { kind: "looked", by: action.playerId } },
    ],
  }),
  autoPlayStep: (state: TestState, playerId: string) => ({ state: GAME.autoPlayFor!(state, playerId), events: [{ event: { kind: "moved", by: playerId, turn: state.turn } satisfies Moved }] }),
  progress: (state: TestState) => (state.turn / state.length) * 100,
  // The first round is dealt while the game is set up: the log opens with it
  setupStep: (args: SetupArgs) => ({ state: GAME.setup(args), events: [{ event: { kind: "dealt", players: args.players.length } }] }),
}
const logged = gameOf(LOGGED)
type Served = { status: string; version: number; progress: number | null; log: Array<{ v: number; event: Record<string, unknown> }> }
const served = async (response: Response) => (await response.json()) as Served

describe("the log of a table", () => {
  it("keeps what a move said under the version of the table that the move produced, and sends it back to the player who moved", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    const response = await call(action, { type: "move" }, CODE, logged)
    expect(response.status).toBe(200)
    expect(h.log).toEqual([
      {
        game: SLUG,
        code: CODE,
        version: 8,
        entries: [
          { event: { kind: "moved", by: "p1", turn: 0 } },
          { event: { kind: "looked", by: "p1", card: 100 }, to: ["p1"], masked: { kind: "looked", by: "p1" } },
        ],
      },
    ])
    expect(stored().version).toBe(8)
    expect((await served(response)).log).toEqual([
      { v: 8, event: { kind: "moved", by: "p1", turn: 0 } },
      { v: 8, event: { kind: "looked", by: "p1", card: 100 } },
    ])
  })

  it("sends every viewer their own reading of it: an event in full to those it is addressed to, what the others read instead to the rest, spectators included", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    await call(action, { type: "move" }, CODE, logged)
    for (const [viewer, looked] of [
      ["p1", { kind: "looked", by: "p1", card: 100 }],
      ["p2", { kind: "looked", by: "p1" }],
      [null, { kind: "looked", by: "p1" }],
    ] as const) {
      h.playerId = viewer
      const { log } = await served(await call(read, {}, CODE, logged))
      expect(log).toEqual([
        { v: 8, event: { kind: "moved", by: "p1", turn: 0 } },
        { v: 8, event: looked },
      ])
    }
  })

  it("keeps the moves in the order they were played, each line with the version of its move", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    await call(action, { type: "move" }, CODE, logged)
    h.playerId = "p2"
    await call(action, { type: "move" }, CODE, logged)
    expect(h.log.map((row) => row.version)).toEqual([8, 9])
    const { log } = await served(await call(read, {}, CODE, logged))
    expect(log.map((line) => [line.v, line.event.kind, line.event.by])).toEqual([
      [8, "moved", "p1"],
      [8, "looked", "p1"],
      [9, "moved", "p2"],
      [9, "looked", "p2"],
    ])
  })

  it("sends at most the last lines of it", async () => {
    playing(["p1", "p2"], 0)
    for (let version = 8; version < 88; version++) h.log.push({ game: SLUG, code: CODE, version, entries: [{ event: { kind: "moved", by: "p1", turn: version } }] })
    h.playerId = "p2"
    const { log } = await served(await call(read, {}, CODE, logged))
    expect(log).toHaveLength(60)
    expect(log[0]?.v).toBe(28)
    expect(log.at(-1)?.v).toBe(87)
  })

  it("writes nothing for a move the engine refuses", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p2"
    expect((await call(action, { type: "move" }, CODE, logged)).status).toBe(400)
    expect(h.log).toEqual([])
    expect(stored().version).toBe(7)
  })

  it("writes once, under the version that won, when the write lost a race and the move is played again", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    race(() => ({}))
    expect((await call(action, { type: "move" }, CODE, logged)).status).toBe(200)
    expect(h.log.map((row) => row.version)).toEqual([9])
  })

  it("is written before the others are told, so that whoever reads on the ping finds the move in it", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    await call(action, { type: "move" }, CODE, logged)
    expect(h.order).toEqual(["log", "notify"])
  })

  it("keeps what is played for an absent player, as the takeover plays it", async () => {
    stalled(["p1", "p2"], 1)
    h.playerId = "p1"
    expect((await call(takeover, {}, CODE, logged)).status).toBe(200)
    expect(h.log).toEqual([{ game: SLUG, code: CODE, version: 8, entries: [{ event: { kind: "moved", by: "p2", turn: 1 } }] }])
  })

  it("starts again with a new game on the table, and leaves the logs of the other tables alone", async () => {
    seed({ status: "over", players: [ann, bob], state: { players: ["p1", "p2"], turn: 3, length: 3 }, version: 9 })
    h.log.push(
      { game: SLUG, code: CODE, version: 9, entries: [{ event: { kind: "moved", by: "p1", turn: 2 } }] },
      { game: SLUG, code: "ZZZ999", version: 3, entries: [{ event: { kind: "moved", by: "x", turn: 0 } }] },
    )
    h.playerId = "p1"
    await call(replay, {}, CODE, logged)
    expect(h.log).toHaveLength(2)

    h.playerId = "p2"
    await call(replay, {}, CODE, logged)
    expect(stored().status).toBe("playing")
    // The old game's lines are gone and the new game's log opens with what its setup said, under the version of the write that made it
    expect(h.log).toEqual([
      { game: SLUG, code: "ZZZ999", version: 3, entries: [{ event: { kind: "moved", by: "x", turn: 0 } }] },
      { game: SLUG, code: CODE, version: 11, entries: [{ event: { kind: "dealt", players: 2 } }] },
    ])
    h.playerId = "p1"
    expect((await served(await call(read, {}, CODE, logged))).log).toEqual([{ v: 11, event: { kind: "dealt", players: 2 } }])
  })

  it("opens with what the setup said when the host starts the table", async () => {
    seed({ players: [ann, bob] })
    h.playerId = "p1"
    expect((await call(start, {}, CODE, logged)).status).toBe(200)
    expect(stored().status).toBe("starting")
    expect(h.log).toEqual([{ game: SLUG, code: CODE, version: 2, entries: [{ event: { kind: "dealt", players: 2 } }] }])
  })

  it("is neither read nor written for a game that says nothing of what its moves did", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    const response = await call(action, { type: "move" })
    expect(response.status).toBe(200)
    expect((await served(response)).log).toEqual([])
    await call(read)
    expect(h.log).toEqual([])
    expect(h.logReads).toBe(0)
  })

  it("is not read for a table that has no game in it yet", async () => {
    seed()
    h.playerId = "p1"
    expect((await served(await call(read, {}, CODE, logged))).log).toEqual([])
    expect(h.logReads).toBe(0)
  })

  it("lets the game go on when it cannot be written or read, and says so in the logs unless the migration is just not applied yet", async () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      playing(["p1", "p2"], 0)
      h.playerId = "p1"
      h.logError = "XX000"
      const response = await call(action, { type: "move" }, CODE, logged)
      expect(response.status).toBe(200)
      expect((stored().state as TestState).turn).toBe(1)
      expect((await served(response)).log).toEqual([])
      expect(complain).toHaveBeenCalled()

      complain.mockClear()
      h.logError = "PGRST205"
      h.playerId = "p2"
      expect((await call(action, { type: "move" }, CODE, logged)).status).toBe(200)
      expect(complain).not.toHaveBeenCalled()
    } finally {
      complain.mockRestore()
    }
  })
})

describe("a move taken back", () => {
  // The game lets its players take back any move but the one that shows a card (turn 2)
  const kind = gameOf({ ...logged.binding.GAME!, takeBack: (before: TestState) => before.turn !== 2 } as AnyGameDefinition)
  const move = (player: string) => {
    h.playerId = player
    return call(action, { type: "move" }, CODE, kind)
  }
  const back = (player: string | null) => {
    h.playerId = player
    return call(takeBack, {}, CODE, kind)
  }
  const seenBy = async (player: string | null) => {
    h.playerId = player
    return ((await (await call(read, {}, CODE, kind)).json()) as { takeBack: unknown }).takeBack
  }
  const refused = async (response: Response) => [response.status, ((await response.json()) as { error: string }).error]

  it("puts the table back as it was before the move, as a new version, without the lines of the move, and tells everybody", async () => {
    playing(["p1", "p2"], 0)
    const before = structuredClone(stored().state)
    expect(await (await move("p1")).json()).toMatchObject({ version: 8, takeBack: { playerId: "p1", state: "open" } })
    // Only the player who moved is told that they can
    expect(await seenBy("p2")).toBeNull()
    const answer = await back("p1")
    expect(answer.status).toBe(200)
    expect(await answer.json()).toMatchObject({ version: 9, log: [], takeBack: { playerId: "p1", state: "taken" } })
    expect(stored().state).toEqual(before)
    expect(await seenBy("p2")).toMatchObject({ playerId: "p1", state: "taken" })
    expect(h.rpcCalls.at(-1)).toEqual({ name: "mark_taken_back", args: { p_game: SLUG, p_code: CODE, p_version: 9, p_player: "p1" } })
  })

  it("is refused once somebody has moved, to another player, to nobody, and once the time has passed", async () => {
    playing(["p1", "p2"], 0)
    await move("p1")
    expect(await refused(await back("p2"))).toEqual([409, "NOTHING_TO_TAKE_BACK"])
    expect(await refused(await back(null))).toEqual([401, "UNKNOWN_PLAYER"])
    h.lastMove!.made_at = new Date(Date.now() - 60_000).toISOString()
    expect(await refused(await back("p1"))).toEqual([409, "NOTHING_TO_TAKE_BACK"])
    h.lastMove!.made_at = new Date().toISOString()
    // A write that wins the race: what it did stays
    race(() => ({}))
    expect(await refused(await back("p1"))).toEqual([409, "NOTHING_TO_TAKE_BACK"])
    expect((stored().state as TestState).turn).toBe(1)
  })

  it("happens once: the move that follows is final", async () => {
    playing(["p1", "p2"], 0)
    await move("p1")
    await back("p1")
    expect(await (await move("p1")).json()).toMatchObject({ version: 10, takeBack: null })
    expect(await refused(await back("p1"))).toEqual([409, "NOTHING_TO_TAKE_BACK"])
  })

  it("is never offered on a ranked table, for a move the game says no to, for the move that ends the game, or by a game that says nothing", async () => {
    const offers = () => h.rpcCalls.filter((entry) => entry.name === "offer_take_back").length
    playing(["p1", "p2"], 0)
    h.ranked = true
    expect(((await (await move("p1")).json()) as { takeBack: unknown }).takeBack).toBeNull()
    expect(offers()).toBe(1)
    playing(["p1", "p2"], 2)
    await move("p1")
    h.playerId = "p1"
    playing(["p1", "p2"], 0)
    await call(action, { type: "move" }, CODE, logged)
    expect(offers()).toBe(1)
  })
})

describe("how far the game has come", () => {
  it("is sent with the table when the game says it, and moves with the game", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    expect((await served(await call(read, {}, CODE, logged))).progress).toBe(0)
    const moved = await served(await call(action, { type: "move" }, CODE, logged))
    expect(moved.progress).toBe(10)
    h.playerId = null
    expect((await served(await call(read, {}, CODE, logged))).progress).toBe(10)
  })

  it("is 100 once the game is over, and never 100 before", async () => {
    playing(["p1", "p2"], 8, 10)
    h.playerId = "p1"
    expect((await served(await call(action, { type: "move" }, CODE, logged))).progress).toBe(90)
    h.playerId = "p2"
    const over = await served(await call(action, { type: "move" }, CODE, logged))
    expect(over.status).toBe("over")
    expect(over.progress).toBe(100)
  })

  it("is null for a game that does not say it, and for a table with no game in it", async () => {
    playing(["p1", "p2"], 3)
    h.playerId = "p1"
    expect((await served(await call(read))).progress).toBeNull()
    seed()
    expect((await served(await call(read, {}, CODE, logged))).progress).toBeNull()
  })
})

describe("the debug tools of a table", () => {
  afterEach(() => vi.unstubAllEnvs())

  const saved = (players: string[], state: unknown, game = SLUG) => ({ game, players, state, savedAt: "2026-11-10T00:00:00.000Z" })
  const json = async (response: Response) => (await response.json()) as Record<string, unknown>

  describe("state", () => {
    it("gives the state of the table with its seats in order, to keep", async () => {
      playing(["p1", "p2"], 4)
      h.playerId = "p1"
      const response = await call(debug, { command: "state" })
      expect(response.status).toBe(200)
      expect(await json(response)).toEqual({ game: SLUG, players: ["p1", "p2"], state: { players: ["p1", "p2"], turn: 4, length: 10 }, savedAt: expect.any(String) })
      expect(stored().version).toBe(7)
    })

    it("is refused to somebody who does not sit at the table, and for a table with no game in it", async () => {
      playing(["p1", "p2"], 4)
      h.playerId = "stranger"
      expect((await call(debug, { command: "state" })).status).toBe(403)
      h.playerId = null
      expect((await call(debug, { command: "state" })).status).toBe(403)
      seed({ players: [ann, bob] })
      h.playerId = "p1"
      expect((await call(debug, { command: "state" })).status).toBe(409)
    })
  })

  describe("load", () => {
    it("puts a saved state in the place of the state of the table, its seats mapped on the table's, and clears the votes", async () => {
      playing(["p1", "p2"], 1, 10, { takeover_votes: ["old"] })
      h.playerId = "p1"
      const response = await call(debug, { command: "load", saved: saved(["x", "y"], { players: ["x", "y"], turn: 7, length: 10 }) })
      expect(response.status).toBe(200)
      expect(stored().state).toEqual({ players: ["p1", "p2"], turn: 7, length: 10 })
      expect(stored().status).toBe("playing")
      expect(stored().takeover_votes).toEqual([])
    })

    it("starts the log of the table again, for a game that keeps one", async () => {
      playing(["p1", "p2"], 1)
      h.log.push({ game: SLUG, code: CODE, version: 5, entries: [{ event: { kind: "moved", by: "p1", turn: 0 } }] })
      h.playerId = "p1"
      expect((await call(debug, { command: "load", saved: saved(["p1", "p2"], { players: ["p1", "p2"], turn: 3, length: 10 }) }, CODE, logged)).status).toBe(200)
      expect(h.log).toEqual([])
    })

    it("begins a game on a table that has none, and ends one when the state it loads is over, written down as a debug game", async () => {
      seed({ players: [ann, bob] })
      h.playerId = "p1"
      expect((await call(debug, { command: "load", saved: saved(["a", "b"], { players: ["a", "b"], turn: 2, length: 10 }) })).status).toBe(200)
      expect(stored().status).toBe("playing")
      expect((await call(debug, { command: "load", saved: saved(["a", "b"], { players: ["a", "b"], turn: 10, length: 10 }) })).status).toBe(200)
      expect(stored().status).toBe("over")
      await afterResponse()
      expect(h.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), expect.objectContaining({ status: "over" }), { debug: true })
    })

    it("refuses what is not a state of this game for this many seats, or that the engine cannot read, and writes nothing", async () => {
      playing(["p1", "p2"], 1)
      h.playerId = "p1"
      const bad = [
        saved(["x", "y"], { players: ["x", "y"], turn: 7, length: 10 }, "hanabi"),
        saved(["x", "y", "z"], { players: ["x", "y", "z"], turn: 7, length: 10 }),
        saved(["x", "y"], {}),
        saved(["x", "y"], null),
        null,
        "text",
      ]
      for (const one of bad) {
        const response = await call(debug, { command: "load", saved: one })
        expect([response.status, (await json(response)).error]).toEqual([400, "INVALID_STATE"])
      }
      expect(stored().version).toBe(7)
      expect(stored().state).toEqual({ players: ["p1", "p2"], turn: 1, length: 10 })
    })

    it("is refused to somebody who does not sit at the table", async () => {
      playing(["p1", "p2"], 1)
      h.playerId = "stranger"
      expect((await call(debug, { command: "load", saved: saved(["x", "y"], { players: ["x", "y"], turn: 7, length: 10 }) })).status).toBe(403)
    })
  })

  it("is off on a production deployment, for every command, unless DEBUG_GAMES says 1", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    vi.stubEnv("NODE_ENV", "production")
    for (const command of ["start", "state", "load", "turn"]) {
      const response = await call(debug, { command, saved: saved(["x", "y"], {}) })
      expect([command, response.status, (await json(response)).error]).toEqual([command, 403, "DEBUG_DISABLED"])
    }
    vi.stubEnv("DEBUG_GAMES", "1")
    expect((await call(debug, { command: "state" })).status).toBe(200)
  })
})

describe("the clock of a game", () => {
  // A game where each turn lasts ten seconds: a turn that runs out is played by the clock, and the next one starts its clock from the time the last one ended at
  type TimedState = TestState & { deadline: number | null; at: number | null }
  const TURN_MS = 10_000
  const advance = (state: TimedState, at: number | undefined): TimedState => {
    const next = { ...state, turn: state.turn + 1, at: at ?? null }
    return { ...next, deadline: at === undefined || isOver(next) ? null : at + TURN_MS }
  }
  const TIMED: AnyGameDefinition = {
    ...GAME,
    id: "timed",
    setup: ({ players, options }: { players: Array<{ id: string }>; options: Record<string, unknown> }): TimedState => ({ players: players.map((p) => p.id), turn: 0, length: Number(options.rounds), deadline: null, at: null }),
    begin: (state: TimedState, at: number): TimedState => ({ ...state, deadline: at + TURN_MS }),
    apply: (state: TimedState, action: { type: string; playerId: string; at?: number }): TimedState => {
      if (action.type === "timeout" && action.playerId !== SYSTEM_PLAYER) throw new EngineError("INVALID_ACTION")
      if (action.type !== "timeout" && !waitingFor(state).includes(action.playerId)) throw new EngineError("NOT_YOUR_TURN")
      return advance(state, action.at)
    },
    autoPlayFor: (state: TimedState, _playerId: string, at?: number): TimedState => advance(state, at),
    nextDeadline: (state: TimedState) => (isOver(state) || state.deadline === null ? null : { at: state.deadline, action: systemAction("timeout", state.deadline) }),
  }
  const timed = gameOf(TIMED)

  /** A table in play whose turn is at `turn` and whose clock says the turn ends in `left` ms (negative: it ended that long ago). */
  function clocked(ids: string[], turn: number, left: number, length = 10, partial: Partial<StoredRow> = {}) {
    return seed({
      status: "playing",
      host_id: ids[0] ?? "",
      players: ids.map((id) => ({ id, nickname: id.toUpperCase() })),
      state: { players: ids, turn, length, deadline: Date.now() + left, at: null } satisfies TimedState,
      version: 7,
      ...partial,
    })
  }
  const state = () => stored().state as TimedState
  const json = async (response: Response) => (await response.json()) as { error?: string; status: string; deadlineInMs: number | null; waitingFor: string[]; version: number }
  const flush = async () => void (await Promise.all(h.scheduled.splice(0).map((callback) => callback())))

  it("tells a board how much time is left, as a duration", async () => {
    clocked(["p1", "p2"], 0, 6_000)
    h.playerId = "p1"
    const table = await json(await call(read, undefined, CODE, timed))
    expect(table.deadlineInMs).toBeGreaterThan(5_000)
    expect(table.deadlineInMs).toBeLessThanOrEqual(6_000)
    expect(stored().version).toBe(7)
  })

  it("tells nothing of a game with no clock, and writes nothing for it", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    const table = await json(await call(read))
    expect(table.deadlineInMs).toBeNull()
    expect(stored().version).toBe(7)
  })

  it("tells nothing outside a game in progress", async () => {
    seed({ status: "lobby", players: [ann, bob] })
    h.playerId = "p1"
    expect((await json(await call(read, undefined, CODE, timed))).deadlineInMs).toBeNull()
  })

  it("plays a deadline that has passed on the first look at the table, at the time it was due", async () => {
    clocked(["p1", "p2"], 0, -3_000)
    const due = (state() as TimedState).deadline!
    h.playerId = "p2"
    const table = await json(await call(read, undefined, CODE, timed))
    expect(stored().version).toBe(8)
    expect(state().turn).toBe(1)
    // The play carries the time of the deadline, not the time it was played at, and the next turn's clock starts from it
    expect(state().at).toBe(due)
    expect(state().deadline).toBe(due + TURN_MS)
    expect(table.waitingFor).toEqual(["p2"])
    expect(table.deadlineInMs).toBeGreaterThan(6_000)
  })

  it("plays the deadlines of a table that nobody looked at for a while, in order, and no more than are due", async () => {
    clocked(["p1", "p2"], 0, -35_000)
    h.playerId = "p1"
    await call(read, undefined, CODE, timed)
    expect(state().turn).toBe(4)
    expect(state().deadline).toBeGreaterThan(Date.now())
    expect(stored().version).toBe(8)
  })

  it("does nothing for a deadline that has not come", async () => {
    clocked(["p1", "p2"], 0, 5_000)
    h.playerId = "p1"
    await call(read, undefined, CODE, timed)
    expect(stored().version).toBe(7)
    expect(state().turn).toBe(0)
  })

  it("is played by the tick of a board, once, whoever sends it and however many do at once", async () => {
    clocked(["p1", "p2"], 0, -1_000)
    h.playerId = "p2"
    expect((await call(tick, {}, CODE, timed)).status).toBe(200)
    expect(state().turn).toBe(1)
    expect(stored().version).toBe(8)
    h.playerId = "p1"
    await call(tick, {}, CODE, timed)
    expect(state().turn).toBe(1)
    expect(stored().version).toBe(8)
  })

  it("is played once when another request wins the race to play it", async () => {
    clocked(["p1", "p2"], 0, -1_000)
    // The request that wins the race plays the deadline itself, as the real one would
    race((row) => {
      const at = (row.state as TimedState).deadline!
      return { state: advance(row.state as TimedState, at) }
    })
    h.playerId = "p1"
    await call(tick, {}, CODE, timed)
    expect(state().turn).toBe(1)
    expect(stored().version).toBe(9 - 1)
  })

  it("plays the players the clock played for as played for, so that they count for no rating", async () => {
    clocked(["p1", "p2"], 0, -1_000)
    h.playerId = "p2"
    await call(read, undefined, CODE, timed)
    await flush()
    expect(h.takenOver).toHaveBeenCalledWith(expect.anything(), CODE, ["p1"])
    // What the clock played gives nobody any experience
    expect(h.counted).not.toHaveBeenCalled()
  })

  it("writes down a game that the clock ends, once", async () => {
    clocked(["p1", "p2"], 1, -1_000, 2)
    h.playerId = "p1"
    const table = await json(await call(tick, {}, CODE, timed))
    await flush()
    expect(table.status).toBe("over")
    expect(stored().status).toBe("over")
    expect(h.record).toHaveBeenCalledTimes(1)
    expect(h.record).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ status: "over" }), { takenOver: ["p2"] })
    await call(tick, {}, CODE, timed)
    await flush()
    expect(h.record).toHaveBeenCalledTimes(1)
  })

  it("is played before a move, which is then judged on the table as it stands", async () => {
    clocked(["p1", "p2"], 0, -1_000)
    h.playerId = "p2"
    const response = await call(action, { type: "move" }, CODE, timed)
    expect(response.status).toBe(200)
    // The turn of p1 ran out and was played by the clock, then p2 moved
    expect(state().turn).toBe(2)
    await flush()
    expect(h.takenOver).toHaveBeenCalledWith(expect.anything(), CODE, ["p1"])
    // Only the move p2 played is counted: the one the clock played for p1 is not
    expect(h.counted).toHaveBeenCalledExactlyOnceWith(expect.anything(), CODE, "p2")
  })

  it("is not lost when a move is refused after it: the next look plays it", async () => {
    clocked(["p1", "p2"], 0, -1_000)
    h.playerId = "p1"
    // It was p1's turn when they started to move, and the clock played it: their move is refused, and nothing is written
    expect((await call(action, { type: "move" }, CODE, timed)).status).toBe(400)
    expect(stored().version).toBe(7)
    await call(read, undefined, CODE, timed)
    expect(state().turn).toBe(1)
  })

  it("is stamped on a move by the server, whatever the client sent", async () => {
    clocked(["p1", "p2"], 0, 5_000)
    h.playerId = "p1"
    const before = Date.now()
    await call(action, { type: "move", at: 1 }, CODE, timed)
    expect(state().at).toBeGreaterThanOrEqual(before)
    expect(state().at).toBeLessThanOrEqual(Date.now())
  })

  it("cannot be played by a client: the action of a deadline is not one a client may send", async () => {
    clocked(["p1", "p2"], 0, 60_000)
    h.playerId = "p1"
    for (const body of [{ type: "timeout" }, { type: "timeout", playerId: SYSTEM_PLAYER }]) expect((await call(action, body, CODE, timed)).status).toBe(400)
    expect(state().turn).toBe(0)
  })

  it("starts when the last player is ready, not when the game was set up", async () => {
    h.playerId = "p2"
    const ids = ["p1", "p2"]
    seed({
      status: "starting",
      host_id: "p1",
      players: ids.map((id) => ({ id, nickname: id.toUpperCase() })),
      state: { players: ids, turn: 0, length: 3, deadline: Date.now() - 5 * 60_000, at: null } satisfies TimedState,
      ready_at: { p1: new Date().toISOString() },
      ready_deadline: new Date(Date.now() + 30_000).toISOString(),
      version: 7,
    })
    await call(ready, {}, CODE, timed)
    expect(stored().status).toBe("playing")
    // The clock of the first turn began now: the stale one from the set-up is gone
    expect(state().deadline).toBeGreaterThan(Date.now() + TURN_MS - 2_000)
  })

  it("is played when the others vote to play for somebody, before the vote counts", async () => {
    const ids = ["p1", "p2"]
    clocked(ids, 0, -1_000, 10, { seen: Object.fromEntries(ids.map((id) => [id, new Date().toISOString()])), updated_at: new Date(Date.now() - 10 * 60_000).toISOString() })
    h.playerId = "p2"
    expect((await call(takeover, {}, CODE, timed)).status).toBe(200)
    expect(state().turn).toBe(1)
    expect(stored().takeover_votes).toEqual([])
  })
})

describe("a table that nobody sits at any more is deleted (PLT-21)", () => {
  it("is what happens to a lobby when its last player leaves it", async () => {
    seed({ players: [ann], version: 4 })
    h.playerId = "p1"
    const answer = await call(leave)
    expect(answer.status).toBe(200)
    expect(h.rows.has(KEY)).toBe(false)
    // The table is gone for whoever comes with its link
    h.playerId = "p3"
    expect((await call(join, { nickname: "Cy" })).status).toBe(404)
    expect((await call(read)).status).toBe(404)
  })

  it("is what happens to a ready check when its last player leaves it", async () => {
    starting(["p1"], [])
    h.playerId = "p1"
    expect((await call(leave)).status).toBe(200)
    expect(h.rows.has(KEY)).toBe(false)
  })

  it("is not what happens while somebody still sits at it: the host goes and the table goes on, and a seat that left leaves the others their table", async () => {
    seed({ players: [ann, bob] })
    h.playerId = "p1"
    await call(leave)
    expect(stored()).toMatchObject({ host_id: "p2" })
    expect(stored().players.map((player) => player.id)).toEqual(["p2"])
    // A game in progress where one player is left keeps its table, whoever left
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    await call(leave)
    expect(stored().players.map((player) => player.left)).toEqual([true, undefined])
  })

  it("is what happens to a ready check that ends with nobody ready, the first time somebody looks at it", async () => {
    starting(["p1", "p2"], [], -1000)
    h.playerId = "p1"
    const answer = await call(read)
    // The look that ended the check saw the lobby it left, which is empty; the next finds no table
    expect(answer.status).toBe(200)
    expect(h.rows.has(KEY)).toBe(false)
    expect((await call(read)).status).toBe(404)
  })

  it("is not what happens to a ready check that ends with somebody ready: the lobby is theirs", async () => {
    starting(["p1", "p2"], ["p2"], -1000)
    h.playerId = "p1"
    await call(read)
    expect(stored()).toMatchObject({ status: "lobby", host_id: "p2" })
    expect(stored().players.map((player) => player.id)).toEqual(["p2"])
  })

  it("keeps the table of a player who sat down between the write that emptied it and the delete", async () => {
    seed({ players: [ann], version: 4 })
    h.playerId = "p1"
    h.beforeDelete = () => {
      const row = stored()
      h.rows.set(KEY, { ...row, players: [bob], host_id: "p2", version: row.version + 1 })
    }
    expect((await call(leave)).status).toBe(200)
    expect(stored().players.map((player) => player.id)).toEqual(["p2"])
  })

  it("leaves the table to the nightly clean-up, and the leave stands, when the database cannot delete it", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    seed({ players: [ann], version: 4 })
    h.playerId = "p1"
    h.deleteError = { code: "57P01", message: "terminating connection" }
    expect((await call(leave)).status).toBe(200)
    expect(stored().players).toEqual([])
    expect(console.error).toHaveBeenCalled()
  })

  it("is never what a request that changes nothing does: a stranger asking to leave an empty table does not delete it", async () => {
    seed({ players: [], host_id: "p1", version: 4 })
    h.playerId = "stranger"
    await call(leave)
    expect(stored()).toMatchObject({ version: 4, players: [] })
  })
})

describe("table_deleted", () => {
  const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
  /** What the deletions told PostHog since the last look */
  const deletions = async () => (await tracked()).filter((entry) => entry.event === "table_deleted")

  it("says that the last player left the lobby, for nobody: the identifier is one that is used once", async () => {
    seed({ players: [ann], version: 4 })
    h.playerId = "p1"
    await call(leave)
    const [only, ...more] = (await deletions())
    expect(more).toEqual([])
    expect(only).toEqual({ event: "table_deleted", distinctId: expect.stringMatching(ID), properties: { game: SLUG, reason: "lobby_left" } })
    expect(only?.distinctId).not.toBe("p1")
  })

  it("says that the last player left the ready check", async () => {
    starting(["p1"], [])
    h.playerId = "p1"
    await call(leave)
    expect((await deletions()).map((entry) => entry.properties)).toEqual([{ game: SLUG, reason: "ready_check_left" }])
  })

  it("says that everybody left the game in progress", async () => {
    withLeftPlayers(["p1", "p2"], ["p1"])
    h.playerId = "p2"
    await call(leave)
    expect((await deletions()).map((entry) => entry.properties)).toEqual([{ game: SLUG, reason: "game_left" }])
  })

  it("says that a ready check ended with nobody ready, at the first look at the table", async () => {
    starting(["p1", "p2"], [], -1000)
    h.playerId = "p1"
    await call(read)
    expect((await deletions()).map((entry) => entry.properties)).toEqual([{ game: SLUG, reason: "nobody_ready" }])
    // The next look finds no table, and has nothing to say
    await call(read)
    expect((await deletions())).toEqual([])
  })

  it("uses an identifier of its own for each table", async () => {
    seed({ players: [ann], version: 4 })
    h.playerId = "p1"
    await call(leave)
    seed({ players: [ann], version: 4 })
    await call(leave)
    const ids = (await deletions()).map((entry) => entry.distinctId)
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
  })

  it("says nothing while somebody still sits at the table, or when the database could not delete it", async () => {
    seed({ players: [ann, bob] })
    h.playerId = "p1"
    await call(leave)
    expect((await deletions())).toEqual([])

    vi.spyOn(console, "error").mockImplementation(() => {})
    seed({ players: [ann], version: 4 })
    h.deleteError = { code: "57P01", message: "terminating connection" }
    await call(leave)
    expect((await deletions())).toEqual([])
  })

  it("holds nothing personal", async () => {
    seed({ players: [ann], version: 4 })
    h.playerId = "p1"
    await call(leave)
    for (const entry of (await deletions())) assertNoPersonalData(entry.properties)
  })
})

/** A game in progress where `left` of the players already left */
function withLeftPlayers(ids: string[], left: string[]) {
  return playing(ids, 1, 10, { players: ids.map((id) => ({ id, nickname: id.toUpperCase(), ...(left.includes(id) ? { left: true } : {}) })) })
}

describe("leaving a game in progress", () => {
  const table = async (response: Response) => (await response.json()) as { status: string; meId: string | null; players: Array<{ id: string; nickname: string; left?: boolean }>; view: { me: unknown; turn: number } | null; error?: string }
  const turn = () => (stored().state as TestState).turn
  /** A table in play where `left` of the players already left */
  const withLeft = (ids: string[], at: number, left: string[], length = 10) =>
    playing(ids, at, length, { players: ids.map((id) => ({ id, nickname: id.toUpperCase(), ...(left.includes(id) ? { left: true } : {}) })) })

  it("marks the seat of the player and keeps it at the table, tells PostHog and tells the table that the seat is not rated", async () => {
    playing(["p1", "p2", "p3"], 0)
    h.playerId = "p2"
    const answer = await table(await call(leave))
    expect(answer).toMatchObject({ status: "playing", meId: null })
    expect(answer.players).toEqual([
      { id: "p1", nickname: "P1" },
      { id: "p2", nickname: "P2", left: true },
      { id: "p3", nickname: "P3" },
    ])
    expect(stored().players[1]).toEqual({ id: "p2", nickname: "P2", left: true })
    expect(turn()).toBe(0)
    expect((await tracked())).toEqual([{ event: "game_left", distinctId: "p2", properties: { game: SLUG, phase: "playing" } }])
    await afterResponse()
    expect(h.takenOver).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), CODE, ["p2"])
    expect(h.record).not.toHaveBeenCalled()
  })

  it("plays the seat at once when the game is waiting for the player who leaves", async () => {
    playing(["p1", "p2", "p3"], 1)
    h.playerId = "p2"
    await call(leave)
    expect(turn()).toBe(2)
    expect(stored().status).toBe("playing")
    await afterResponse()
    expect(h.takenOver).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), CODE, ["p2"])
  })

  it("plays the seat again whenever a move of the others reaches it, in the same write", async () => {
    withLeft(["p1", "p2", "p3"], 0, ["p2"])
    h.playerId = "p1"
    expect((await call(action, { type: "move" })).status).toBe(200)
    // p1 moved (turn 1), the game then waited for p2, who left: the server played it (turn 2), and the game waits for p3
    expect(turn()).toBe(2)
    expect(stored().version).toBe(8)
  })

  it("plays every turn in a row that belongs to players who left, and ends the game when the last move is theirs", async () => {
    withLeft(["p1", "p2", "p3"], 2, ["p2"], 3)
    h.playerId = "p3"
    const answer = await table(await call(leave))
    expect(turn()).toBe(3)
    expect(answer.status).toBe("over")
    expect(stored().status).toBe("over")
    expect((await names())).toEqual(["game_left", "game_finished"])
    await afterResponse()
    expect(h.takenOver).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), CODE, ["p3"])
    expect(h.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), expect.objectContaining({ status: "over" }), { takenOver: ["p3"] })
    expect(h.takenOver.mock.invocationCallOrder[0]).toBeLessThan(h.record.mock.invocationCallOrder[0]!)
  })

  it("does not play a game out alone when the last player who is there leaves: the table is abandoned, and goes", async () => {
    withLeft(["p1", "p2"], 1, ["p1"])
    const stored0 = stored().version
    h.playerId = "p2"
    const answer = await table(await call(leave))
    // What the leave answered: nobody was left to play for, the game stays where it was
    expect(answer.players.map((player) => player.left)).toEqual([true, true])
    expect(answer.status).toBe("playing")
    expect(answer.view?.turn).toBe(1)
    // Nobody sits at it and nobody can come back: the table is deleted (PLT-21), once its game was given to the history as it stood, before the response
    expect(h.abandon).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slug: SLUG }), expect.objectContaining({ status: "playing", version: stored0 + 1, players: expect.arrayContaining([expect.objectContaining({ id: "p1" })]) }))
    expect(h.rows.has(KEY)).toBe(false)
    await afterResponse()
    expect(h.record).not.toHaveBeenCalled()
  })

  it("deletes nothing itself when the game was written down and its table went with it, and still says that it is gone", async () => {
    withLeft(["p1", "p2"], 1, ["p1"])
    h.playerId = "p2"
    h.abandon.mockResolvedValueOnce(true)
    await call(leave)
    expect(h.rows.has(KEY)).toBe(true)
    expect(await names()).toContain("table_deleted")
  })

  it("does not give up a game that somebody is still playing", async () => {
    withLeft(["p1", "p2", "p3"], 0, ["p1"])
    h.playerId = "p2"
    await call(leave)
    expect(h.abandon).not.toHaveBeenCalled()
  })

  it("changes nothing for a player who leaves twice, or a stranger", async () => {
    withLeft(["p1", "p2", "p3"], 0, ["p2"])
    const version = stored().version
    h.playerId = "p2"
    await call(leave)
    h.playerId = "stranger"
    await call(leave)
    h.playerId = null
    await call(leave)
    expect(stored().version).toBe(version)
    expect((await names())).toEqual([])
  })

  it("marks the seat of a player who leaves a table that is over and tells PostHog, without playing, writing the game down again or deleting the table", async () => {
    seed({ status: "over", players: [ann, bob], state: { players: ["p1", "p2"], turn: 3, length: 3 }, version: 9 })
    h.playerId = "p1"
    const answer = await table(await call(leave))
    expect(answer).toMatchObject({ status: "over", meId: null })
    expect(stored()).toMatchObject({ status: "over", version: 10 })
    expect(stored().players).toEqual([{ ...ann, left: true }, bob])
    expect((await tracked())).toEqual([{ event: "game_left", distinctId: "p1", properties: { game: SLUG, phase: "over" } }])
    await afterResponse()
    expect(h.takenOver).not.toHaveBeenCalled()
    expect(h.record).not.toHaveBeenCalled()
    // Leaving again changes nothing
    await call(leave)
    expect(stored().version).toBe(10)
  })

  it("unseats a player who leaves the lobby, and hands the table to the next one when the host goes", async () => {
    seed({ players: [ann, bob, cy] })
    h.playerId = "p2"
    await call(leave)
    expect(stored().players.map((player) => player.id)).toEqual(["p1", "p3"])
    h.playerId = "p1"
    await call(leave)
    expect(stored()).toMatchObject({ host_id: "p3" })
    // A lobby that is left is no event: the ready check and the game are
    expect((await names())).toEqual([])
  })

  it("tells PostHog the player left from the ready check", async () => {
    starting(["p1", "p2", "p3"], [])
    h.playerId = "p3"
    await call(leave)
    expect((await tracked())).toEqual([{ event: "game_left", distinctId: "p3", properties: { game: SLUG, phase: "starting" } }])
    await afterResponse()
    expect(h.takenOver).not.toHaveBeenCalled()
  })

  it("takes the player out of the table: they see it as anybody does, cannot play, chat or vote, and are not counted present", async () => {
    withLeft(["p1", "p2", "p3"], 0, ["p2"])
    h.playerId = "p2"
    expect(await table(await call(read))).toMatchObject({ meId: null, view: { me: null } })
    expect(await table(await call(action, { type: "move" }))).toEqual({ error: "LEFT_GAME" })
    expect((await call(chat, { text: "hello" })).status).toBe(403)
    expect((await call(takeover)).status).toBe(403)
    expect(turn()).toBe(0)
  })

  it("lets the others play for an absent player without waiting for the one who left", async () => {
    // p1 is absent, p2 left, p3 is there and is the only one who has to agree
    const ids = ["p1", "p2", "p3"]
    stalled(ids, 0)
    stored().players[1]!.left = true
    h.playerId = "p3"
    expect((await call(takeover)).status).toBe(200)
    // p1 was played for (turn 1), then the game waited for p2, who left: the server played that too, and the game waits for p3
    expect(turn()).toBe(2)
  })
})

describe("a table that does not start while a player is in a game", () => {
  it("is refused with PLAYER_BUSY when a seat is in a game somewhere else, and starts once the database finds none", async () => {
    seed({ players: [ann, bob] })
    h.playerId = "p1"
    h.busy = ["p2"]
    const refused = await call(start)
    expect(refused.status).toBe(409)
    expect(await refused.json()).toEqual({ error: "PLAYER_BUSY" })
    expect(stored().status).toBe("lobby")
    expect(h.rpcCalls).toEqual([{ name: "busy_seats", args: { p_game: SLUG, p_code: CODE, p_idle: "21600 seconds" } }])

    h.busy = []
    expect((await call(start)).status).toBe(200)
    expect(stored().status).toBe("starting")
  })

  it("is not started on a look that the table has outdated: somebody who sat down meanwhile was not checked", async () => {
    seed({ players: [ann, bob] })
    h.playerId = "p1"
    race((row) => ({ players: [...row.players, cy] }))
    const refused = await call(start)
    expect(refused.status).toBe(409)
    expect(await refused.json()).toEqual({ error: "CONFLICT" })
    expect(stored().status).toBe("lobby")
    // The host presses again: the table is looked at again, with three players
    expect((await call(start)).status).toBe(200)
    expect(stored()).toMatchObject({ status: "starting" })
  })

  it("asks the database nothing for a table that cannot start anyway", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p1"
    expect((await call(start)).status).toBe(409)
    expect(h.rpcCalls).toEqual([])
  })
})

describe("the rematch of a table", () => {
  const over = (players: StoredRow["players"]) => seed({ status: "over", players, state: { players: players.map((player) => player.id), turn: 3, length: 3 } satisfies TestState })

  it("is played by the players who stayed: the one who left is not asked and the table drops them", async () => {
    over([ann, { ...bob, left: true }, cy])
    h.playerId = "p1"
    expect((await call(replay)).status).toBe(200)
    expect(stored().status).toBe("over")
    h.playerId = "p3"
    expect((await call(replay)).status).toBe(200)
    expect(stored()).toMatchObject({ status: "playing", host_id: "p1", replay: [] })
    expect(stored().players).toEqual([ann, cy])
    expect((stored().state as TestState).players).toEqual(["p1", "p3"])
    expect((await names())).toEqual(["rematch_started"])
  })

  it("does not wait for a player who went on from the finished game (the leave route): the others' vote begins it without them", async () => {
    over([ann, bob, cy])
    h.playerId = "p2"
    await call(leave)
    h.playerId = "p1"
    await call(replay)
    h.playerId = "p3"
    await call(replay)
    expect(stored()).toMatchObject({ status: "playing", replay: [] })
    expect(stored().players).toEqual([ann, cy])
  })

  it("gives the table to the first player who stayed when the host is the one who left", async () => {
    over([{ ...ann, left: true }, bob, cy])
    h.playerId = "p2"
    await call(replay)
    h.playerId = "p3"
    await call(replay)
    expect(stored()).toMatchObject({ status: "playing", host_id: "p2" })
  })

  it("does not begin with fewer players than the game needs", async () => {
    over([ann, { ...bob, left: true }])
    h.playerId = "p1"
    const refused = await call(replay)
    expect(refused.status).toBe(400)
    expect(await refused.json()).toEqual({ error: "NOT_ENOUGH_PLAYERS" })
    expect(stored().status).toBe("over")
  })

  it("does not begin while one of the players is in a game somewhere else, and begins once they are not", async () => {
    over([ann, bob])
    h.playerId = "p1"
    h.busy = ["p2"]
    expect((await call(replay)).status).toBe(200)
    h.playerId = "p2"
    const refused = await call(replay)
    expect(refused.status).toBe(409)
    expect(await refused.json()).toEqual({ error: "PLAYER_BUSY" })
    expect(stored().status).toBe("over")
    h.busy = []
    expect((await call(replay)).status).toBe(200)
    expect(stored().status).toBe("playing")
  })
})

describe("a game that its players start again", () => {
  const here = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, new Date().toISOString()]))
  const says = (id: string, agree: boolean) => {
    h.playerId = id
    return call(restart, { agree })
  }

  it("begins anew with the last word of the players at the table, and not before", async () => {
    playing(["p1", "p2", "p3"], 4, 10, { seen: here("p1", "p2", "p3") })
    const before = stored().updated_at
    expect(await (await says("p2", true)).json()).toMatchObject({ status: "playing", replay: ["p2"] })
    await says("p1", true)
    // A vote is not a move: the clock of the turn goes on
    expect(stored()).toMatchObject({ replay: ["p2", "p1"], updated_at: before })
    expect((stored().state as TestState).turn).toBe(4)
    expect(await tracked()).toEqual([])
    expect(await (await says("p3", true)).json()).toMatchObject({ status: "playing", replay: [] })
    expect((stored().state as TestState).turn).toBe(0)
    expect(stored().updated_at).not.toBe(before)
    expect(await tracked()).toEqual([{ event: "game_restarted", distinctId: "p3", properties: { game: SLUG, players: 3 } }])
    expect(h.started).toHaveBeenCalledTimes(1)
    expect(h.record).not.toHaveBeenCalled()
  })

  it("is called off by one player who wants to go on", async () => {
    playing(["p1", "p2"], 4, 10, { seen: here("p1", "p2") })
    await says("p1", true)
    expect(await (await says("p2", false)).json()).toMatchObject({ replay: [] })
    expect((stored().state as TestState).turn).toBe(4)
  })

  it("is not opened by an answer that comes too late", async () => {
    playing(["p1", "p2"], 4, 10, { seen: here("p1", "p2") })
    h.playerId = "p2"
    await call(restart, { agree: true, answer: true })
    expect(stored()).toMatchObject({ version: 7, replay: [] })
  })

  it("does not wait for an absent player, unless too few are there", async () => {
    playing(["p1", "p2", "p3"], 4, 10, { seen: here("p1", "p2") })
    await says("p1", true)
    await says("p2", true)
    expect((stored().state as TestState).turn).toBe(0)
    playing(["p1", "p2"], 4, 10, { seen: here("p1") })
    await says("p1", true)
    expect((stored().state as TestState).turn).toBe(4)
  })

  it("is played by those who stayed", async () => {
    playing(["p1", "p2", "p3"], 4, 10, { seen: here("p1", "p2", "p3") })
    stored().players[0]!.left = true
    await says("p2", true)
    await says("p3", true)
    expect(stored()).toMatchObject({ host_id: "p2", players: [{ id: "p2" }, { id: "p3" }] })
    expect(stored().state).toMatchObject({ players: ["p2", "p3"], turn: 0 })
  })

  it("can begin without a player who closed the page, and not without one who is there", async () => {
    const asks = (id: string, without: string[]) => {
      h.playerId = id
      return call(restart, { agree: true, without })
    }
    playing(["p1", "p2", "p3"], 4, 10, { seen: here("p1", "p2") })
    await asks("p1", ["p3"])
    expect((stored().state as TestState).turn).toBe(4)
    await says("p2", true)
    expect(stored().players.map((player) => player.id)).toEqual(["p1", "p2"])
    expect(stored().state).toMatchObject({ players: ["p1", "p2"], turn: 0 })
    playing(["p1", "p2", "p3"], 4, 10, { seen: here("p1", "p2", "p3") })
    await asks("p1", ["p3"])
    await says("p2", true)
    expect(stored()).toMatchObject({ replay: ["p1", "p2"] })
    playing(["p1", "p2"], 4, 10, { seen: here("p1") })
    expect(await (await asks("p1", ["p2"])).json()).toEqual({ error: "NOT_ENOUGH_PLAYERS" })
  })

  it("leaves no vote for the rematch when the game ends first", async () => {
    playing(["p1", "p2"], 0, 1, { seen: here("p1", "p2") })
    await says("p2", true)
    h.playerId = "p1"
    await call(action, { type: "move" })
    expect(stored()).toMatchObject({ status: "over", replay: [] })
  })

  it("is refused to a stranger, in a ranked game, and when the game is not in play", async () => {
    playing(["p1", "p2"], 0)
    expect((await says("p9", true)).status).toBe(403)
    expect((await call(restart, {})).status).toBe(400)
    playing(["p1", "p2"], 0, 10, { settings: { ranked: true } })
    expect(await (await says("p1", true)).json()).toEqual({ error: "RANKED_TABLE_LOCKED" })
    seed({ status: "over", players: [ann, bob], state: { players: ["p1", "p2"], turn: 3, length: 3 } satisfies TestState })
    expect((await says("p1", true)).status).toBe(409)
  })
})

describe("the length of a game", () => {
  const measured = gameOf({ ...GAME, goalFor: (length, players) => ({ short: 10, usual: 20, full: 30 })[length] + players, setup: (args) => ({ ...(GAME.setup(args) as TestState), goal: args.goal }) })

  it.each([
    ["fast", 12],
    ["normal", 22],
    [undefined, 22],
    ["slow", 32],
    ["none", 32],
  ])("follows the speed of the table: %s", async (pace, goal) => {
    seed({ players: [ann, bob], settings: pace ? { pace } : {} })
    h.playerId = "p1"
    expect((await call(start, {}, CODE, measured)).status).toBe(200)
    expect(stored().state).toMatchObject({ goal })
  })

  it("stays the one of the table for a rematch", async () => {
    seed({ status: "over", players: [ann, bob], settings: { pace: "fast" }, state: { players: ["p1", "p2"], turn: 3, length: 3 } satisfies TestState })
    for (const id of ["p1", "p2"]) {
      h.playerId = id
      await call(replay, {}, CODE, measured)
    }
    expect(stored().state).toMatchObject({ goal: 12 })
  })
})

describe("a game that is paused and taken up again", () => {
  const ago = (ms: number) => new Date(Date.now() - ms).toISOString()
  const HOUR = 60 * 60_000
  /** A table whose game has been paused for an hour, `back` of its players being at it now. */
  const paused = (ids: string[], back: string[], partial: Partial<StoredRow> = {}) =>
    playing(ids, 0, 10, { status: "paused", paused_at: ago(HOUR), paused_by: "p1", updated_at: ago(HOUR), seen: Object.fromEntries(ids.map((id) => [id, ago(back.includes(id) ? 1_000 : HOUR)])), ...partial })

  it("is paused for everybody by any of its players, and takes no move while it is", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p2"
    const answer = await (await call(pauseGame)).json()
    expect(answer).toMatchObject({ status: "paused", pause: { by: "p2" }, waitingFor: [], takeovers: [], deadlineInMs: null })
    expect(await tracked()).toEqual([{ event: "game_paused", distinctId: "p2", properties: { game: SLUG, players: 2, by: "player" } }])
    h.playerId = "p1"
    const move = await call(action, { type: "move" })
    expect([move.status, await move.json()]).toEqual([409, { error: "GAME_PAUSED" }])
    // Pausing it again changes nothing
    const version = stored().version
    await call(pauseGame)
    expect(stored()).toMatchObject({ version, paused_by: "p2" })
  })

  it("is not paused by somebody who does not sit at it, in a ranked game, or when it has not started", async () => {
    playing(["p1", "p2"], 0)
    h.playerId = "p9"
    expect((await call(pauseGame)).status).toBe(403)
    playing(["p1", "p2"], 0, 10, { settings: { ranked: true } })
    h.playerId = "p1"
    expect(await (await call(pauseGame)).json()).toEqual({ error: "RANKED_TABLE_LOCKED" })
    seed()
    expect(await (await call(pauseGame)).json()).toEqual({ error: "GAME_NOT_STARTED" })
  })

  it("goes on when everybody is back, and in a game of two not before", async () => {
    paused(["p1", "p2"], [])
    h.playerId = "p1"
    expect(await (await call(resumeGame)).json()).toEqual({ error: "PLAYERS_MISSING" })
    paused(["p1", "p2"], ["p2"])
    expect(await (await call(resumeGame)).json()).toMatchObject({ status: "playing", waitingFor: ["p1"] })
    expect(await tracked()).toEqual([{ event: "game_resumed", distinctId: "p1", properties: { game: SLUG, players: 2, absent: 0, paused_hours: 1 } }])
    // Somebody else pressed at the same moment
    const version = stored().version
    expect((await call(resumeGame)).status).toBe(200)
    expect(stored().version).toBe(version)
  })

  it("goes on without the player who is missing when more than half are back, but not while one of those is in another game", async () => {
    paused(["p1", "p2", "p3"], ["p2"])
    h.playerId = "p1"
    h.busy = ["p2"]
    expect(await (await call(resumeGame)).json()).toEqual({ error: "PLAYER_BUSY" })
    h.busy = ["p3"]
    expect((await call(resumeGame)).status).toBe(200)
    expect(stored().status).toBe("playing")
    h.busy = []
  })

  it("gives its clocks the time they had left", async () => {
    const clock = { endsAt: Date.now() - HOUR + 5_000, seconds: 10 }
    paused(["p1", "p2"], ["p2"], { state: { players: ["p1", "p2"], turn: 0, length: 10, clock } })
    h.playerId = "p1"
    await call(resumeGame)
    const left = (stored().state as { clock: { endsAt: number } }).clock.endsAt - Date.now()
    expect(left).toBeGreaterThan(4_000)
    expect(left).toBeLessThanOrEqual(5_100)
  })

  it("stays paused when a player gives it up, plays their seat once the others go on, and is written down when the last one does", async () => {
    paused(["p1", "p2", "p3"], ["p2", "p3"])
    h.playerId = "p1"
    await call(leave)
    expect(stored()).toMatchObject({ status: "paused", players: [{ id: "p1", left: true }, { id: "p2" }, { id: "p3" }], state: { turn: 0 } })
    h.playerId = "p2"
    await call(resumeGame)
    expect(stored()).toMatchObject({ status: "playing", state: { turn: 1 } })

    paused(["p1", "p2"], [], { players: [{ id: "p1", nickname: "P1", left: true }, { id: "p2", nickname: "P2" }] })
    h.abandon.mockClear()
    await call(leave)
    expect(h.abandon).toHaveBeenCalledTimes(1)
    expect(h.rows.size).toBe(0)
  })

  it("is paused by whoever looks at it first once everybody has been gone for ten minutes, from the last time somebody was there", async () => {
    const last = ago(20 * 60_000)
    const updated = ago(30 * 60_000)
    playing(["p1", "p2"], 0, 10, { actions: { p1: 2 }, updated_at: updated, seen: { p1: last, p2: updated } })
    h.playerId = "p1"
    const answer = await (await call(read)).json()
    expect(answer).toMatchObject({ status: "paused", pause: { at: last, by: null } })
    expect(stored().updated_at).toBe(updated)
  })

  it("is left as it is while one of its players is there, when it is ranked, and when nobody has played", async () => {
    const gone = { actions: { p1: 2 }, updated_at: ago(HOUR), seen: { p1: ago(HOUR) } }
    h.playerId = "p1"
    for (const partial of [{ ...gone, seen: { p2: ago(60_000) } }, { ...gone, ranked: true }, { ...gone, actions: {} }]) {
      playing(["p1", "p2"], 0, 10, partial)
      expect(await (await call(read)).json()).toMatchObject({ status: "playing" })
    }
  })
})
