/**
 * Rate limiting: pure logic (no Next, no cookies), shared by the API routes through `server/rate-limit.ts` and tested in `rate-limiter.test.ts`.
 *
 * Every rule lives in `RATE_LIMITS`. A request is counted against:
 * - its route rule in its game, keyed per player (the id of the player cookie) when the route allows it, else per IP — never per table, so a
 *   whole table acting at once (Courtisans opening: every player sends `readMissions`, with client retries) never shares a budget;
 * - a per-IP ceiling across all game routes of every game, so dropping the player cookie for a new one (it costs nothing) doesn't bypass the per-player rules.
 *
 * The admin login belongs to no game (one admin account for all of them): its rule, `adminLogin`, is keyed per IP without a game scope.
 *
 * LIMITATION: `MemoryRateLimitStore` keeps its counters in the memory of one server instance. On Vercel every lambda instance
 * has its own counters (and loses them on cold start), so the effective limit is "per instance": it stops bursts from one client
 * hitting a warm instance, not a distributed attack. To share counters, implement `RateLimitStore` on a shared backend
 * (Upstash Redis, a Supabase table/RPC…) and install it with `setRateLimitStore()`; nothing else changes.
 */

export type RateLimitRule = {
  /** Allowed requests per window */
  limit: number
  windowMs: number
  /** Key the rule per player cookie when present (default), or always per IP (routes that create the player, e.g. create game) */
  by?: "player" | "ip"
}

/** All limits, in one place. Sized well above normal play: a human clicks far less than this, scripts don't. */
export const RATE_LIMITS = {
  /** Create a table: per IP, a player cookie is minted on the fly */
  create: { limit: 10, windowMs: 60_000, by: "ip" },
  join: { limit: 20, windowMs: 60_000 },
  leave: { limit: 20, windowMs: 60_000 },
  /** Host tweaking options in the lobby (each click is a request) */
  options: { limit: 30, windowMs: 10_000 },
  /** Host setting who may join, the speed and the seats in the lobby (each click is a request, like the options) */
  settings: { limit: 30, windowMs: 10_000 },
  start: { limit: 10, windowMs: 60_000 },
  /** "I'm ready" of the ready check (PLT-107): one request per player, a few more for one that lost a race */
  ready: { limit: 20, windowMs: 10_000 },
  /** The host removes a player from the ready check: one request per player removed */
  kick: { limit: 20, windowMs: 60_000 },
  /** A player pauses the game, or takes it up again (core `pause` and `resume`) */
  pause: { limit: 20, windowMs: 60_000 },
  /** A player asks to start the game again, or answers (core `restart`) */
  restart: { limit: 20, windowMs: 60_000 },
  /** Game moves (including Courtisans `readMissions` and its retries): per player, never per table */
  action: { limit: 20, windowMs: 10_000 },
  /** The countdown of a table's deadline came to 0 (`POST …/tick`): each board sends one, and a few more when the server's clock is a hair behind the board's */
  tick: { limit: 20, windowMs: 10_000 },
  /** The made-up table of the preview of a game in play (`POST /gamemaster/api/<slug>/sandbox`): every move, every turn played for a made-up player, every seat looked from. Never on the production deployment but for the gamemaster */
  sandbox: { limit: 60, windowMs: 10_000, by: "ip" },
  replay: { limit: 10, windowMs: 60_000 },
  /** What the game that just ended did to a member's rank points (`GET …/rank`): the end screen asks every couple of seconds until the game is written down, which it is in a moment */
  rank: { limit: 30, windowMs: 60_000 },
  /** The picture of a finished game kept for the link of a post (`POST …/share`): one for each press of a network, and a file each */
  share: { limit: 10, windowMs: 10 * 60_000 },
  /** Votes to play for the players the game waits for and who don't play (core `takeover`) */
  vote: { limit: 10, windowMs: 60_000 },
  /** Feedback form: fast in-memory gate in front of the durable checks done in the database (room to resend after a validation error) */
  feedback: { limit: 3, windowMs: 10_000 },
  /** The beat of a signed-in member who has the site open, about every 45 s (`PresenceBeat`): per IP, since the route belongs to no game; room for a few members behind one address */
  presence: { limit: 30, windowMs: 60_000, by: "ip" },
  /** The search of a visitor who presses Play (`POST /api/hub/play`, and `…/cancel`): the press, then a call every few seconds while it lasts, so per IP (the route belongs to no game) with room for a few members behind one address. Opening a table is limited as `create` is */
  play: { limit: 60, windowMs: 60_000, by: "ip" },
  /** The deletion of an account (PLT-36): closing it (the e-mail with the link goes first), then, from that link, reopening it or deleting it now. Per IP, since the route belongs to no game. A person does each of these once or twice; the e-mail costs a send */
  accountDeletion: { limit: 10, windowMs: 60 * 60_000, by: "ip" },
  /** A member with no address (Steam) asks for the code that adds one to their account (`POST /api/hub/account/email`, intent `send`): each costs an e-mail, and a person asks once or twice, so five an hour per IP */
  emailCodeSend: { limit: 5, windowMs: 60 * 60_000, by: "ip" },
  /** The code typed (intent `verify`): ten tries in 10 minutes per IP, against a code of six digits that works 10 minutes and is replaced by the next one */
  emailCodeVerify: { limit: 10, windowMs: 10 * 60_000, by: "ip" },
  /** The way back from an external provider's sign-in (Steam: `/auth/steam/callback`): it asks the provider, reads and writes the database and makes a member, so per IP, whatever the cookies; a human signs in once, a script is stopped */
  externalSignIn: { limit: 20, windowMs: 60_000, by: "ip" },
  /** A member declaring their date of birth (PLT-125): it is kept once, so a human sends it a few times at most (typos, a refusal); per IP, since the route belongs to no game, with room for a few members behind one address */
  birthdate: { limit: 20, windowMs: 10 * 60_000, by: "ip" },
  /** A member asking to be told by e-mail when a game goes live, or taking it back (`POST /api/hub/game-alerts`): a press of a button, per IP, with room for a few members behind one address */
  gameAlert: { limit: 30, windowMs: 10 * 60_000, by: "ip" },
  /** Whether a member asked for a game, or the list of what they asked for (`GET /api/hub/game-alerts`): once per page of a game to come and per visit of the settings, per IP */
  gameAlertRead: { limit: 120, windowMs: 60_000, by: "ip" },
  /** A member starring a game, or taking the star back (`POST /api/hub/favorites`): a press on the star of a card, and somebody who goes through the whole catalog presses many, per IP */
  favorite: { limit: 120, windowMs: 10 * 60_000, by: "ip" },
  /** The games a member starred (`GET /api/hub/favorites`): once per page that draws a star, per IP */
  favoriteRead: { limit: 120, windowMs: 60_000, by: "ip" },
  /** The games of BoardGameGeek for the words a visitor types (`GET /api/hub/bgg`): about one each time they stop typing, per IP, since each one the edge does not hold may ask BoardGameGeek */
  bggSearch: { limit: 60, windowMs: 60_000, by: "ip" },
  /** The pictures of those games (`GET /api/hub/bgg/<id>/picture`): four a search */
  bggPicture: { limit: 240, windowMs: 60_000, by: "ip" },
  /** A visitor saying they would like to play one of those games, or taking it back (`POST /api/hub/wishes`), and the list of what a member said (`GET`) */
  wish: { limit: 60, windowMs: 10 * 60_000, by: "ip" },
  wishRead: { limit: 120, windowMs: 60_000, by: "ip" },
  /** The words of a search, counted once the visitor is done with them (`POST /api/hub/search-terms`) */
  searchTerm: { limit: 60, windowMs: 10 * 60_000, by: "ip" },
  /** A guest asking for the e-mail of a launch (`POST /api/hub/game-alerts/guest`): it goes to the form of Loops, which limits each address of ours too, so a few in ten minutes per IP: a person asks for a game or two */
  gameAlertGuest: { limit: 5, windowMs: 10 * 60_000, by: "ip" },
  /** A member turning the newsletter on or off (`POST /api/hub/newsletter`): a press of a switch, per IP, with room for a few members behind one address */
  newsletter: { limit: 30, windowMs: 10 * 60_000, by: "ip" },
  /** Whether a member gets the newsletter (`GET /api/hub/newsletter`): once per visit of the settings, per IP */
  newsletterRead: { limit: 120, windowMs: 60_000, by: "ip" },
  /** Whether a member is asked to accept the terms in force (`GET /api/hub/terms`): once per page load of the hub, per IP */
  termsRead: { limit: 120, windowMs: 60_000, by: "ip" },
  /** A member accepting them (`POST /api/hub/terms`): once, per IP, with room for several members behind one address */
  termsAccept: { limit: 30, windowMs: 10 * 60_000, by: "ip" },
  /** The events Loops sends to its webhook (`POST /api/hub/loops-webhook`): signed, from Loops' few addresses, in bursts when a campaign goes out */
  loopsWebhook: { limit: 600, windowMs: 60_000, by: "ip" },
  /** The e-mails Supabase Auth asks the site to send (`POST /api/hub/auth-mail`, its Send Email hook): signed, from Supabase's servers, one per sign-up or change of address */
  authMailHook: { limit: 600, windowMs: 60_000, by: "ip" },
  /** A member's own handle (`GET /api/hub/profile`, PLT-39), asked once per page load: per IP, with room for several members behind one address */
  profileRead: { limit: 120, windowMs: 60_000, by: "ip" },
  /** A member changing their nickname and tag (`POST /api/hub/profile`, PLT-39): a few tries when a pair is taken, per IP */
  profile: { limit: 20, windowMs: 10 * 60_000, by: "ip" },
  /** The search of a city while a member types it (`GET /api/hub/cities`, PLT-139): a call after a pause in the typing, so a few a second at most while it lasts. Per IP, since the route belongs to no game and a visitor needs no session, with room for a few members behind one address */
  cities: { limit: 150, windowMs: 60_000, by: "ip" },
  /** A member taking an account at an external provider off theirs (Steam: `POST /api/hub/unlink-external`): it reads and writes the database, and a human does it once in a while (a mistake, a change of mind), so a few per 10 minutes, per IP, whatever the cookies, with room for a few members behind one address */
  externalUnlink: { limit: 10, windowMs: 10 * 60_000, by: "ip" },
  /** The whole social state of a member (`GET /api/hub/friends`, PLT-23): the panel of every page of the hub asks for it about every 20 s while a tab is in view, and after each action. Per IP, since the route belongs to no game, with room for a few members and tabs behind one address */
  friendsRead: { limit: 120, windowMs: 60_000, by: "ip" },
  /** The table that the leader of a member's group opened for it (`GET /api/hub/groups/table`, PLT-141): every tab of a member who is in a group asks for it every few seconds while it is in view, and the leader's home while it waits. Per IP, since the route belongs to no game, with room for a few members and tabs behind one address */
  partyRead: { limit: 240, windowMs: 60_000, by: "ip" },
  /** A member sending a friend request (`POST /api/hub/friends/request`): a few at a time, a typo or a name that does not exist counts too. Per IP, with room for a few members behind one address */
  friendRequest: { limit: 30, windowMs: 10 * 60_000, by: "ip" },
  /** A member answering a request, removing a friend, blocking or unblocking (the other `POST`s of `/api/hub/friends`): one press each, and a list of requests is answered one by one. Per IP, with room for a few members behind one address */
  friendAction: { limit: 60, windowMs: 10 * 60_000, by: "ip" },
  /** A member leaving their group, removing a member or handing the lead over (`POST /api/hub/groups/<action>`, PLT-23): one press each. Per IP, with room for a few members behind one address */
  groupAction: { limit: 60, windowMs: 10 * 60_000, by: "ip" },
  /** A member inviting a friend to their table (`POST /api/hub/invitations/send`, PLT-109): one press for each friend, a few per table; also limited by the cap of invitations that wait. Per IP, with room for a few members behind one address */
  invitationSend: { limit: 40, windowMs: 10 * 60_000, by: "ip" },
  /** A member accepting or declining an invitation (the other `POST`s of `/api/hub/invitations`): one press each. Per IP, with room for a few members behind one address */
  invitationAnswer: { limit: 60, windowMs: 10 * 60_000, by: "ip" },
  /** The conversation with a friend (`GET /api/hub/messages`, PLT-25): the chat window asks when it opens and about every 5 s while it is open and in view, so per IP with room for a few members and tabs behind one address */
  messagesRead: { limit: 240, windowMs: 60_000, by: "ip" },
  /** A member writing to a friend (`POST /api/hub/messages/send`): a message a few seconds apart in a chat, a burst now and then. Per IP, with room for a few members behind one address */
  messageSend: { limit: 60, windowMs: 60_000, by: "ip" },
  /** A member marking a conversation as read (`POST /api/hub/messages/read`): once when a chat opens and when something arrives in it. Per IP */
  messageRead: { limit: 120, windowMs: 60_000, by: "ip" },
  /** Admin login (shared by every game): per IP, whatever the cookies, so a password can't be guessed by a script. A human mistypes it a few times at most */
  adminLogin: { limit: 5, windowMs: 10 * 60_000, by: "ip" },
  /** Ceiling per IP across every limited route (several players behind one NAT stay well below it) */
  ip: { limit: 200, windowMs: 10_000, by: "ip" },
} as const satisfies Record<string, RateLimitRule>

export type RateLimitName = Exclude<keyof typeof RATE_LIMITS, "ip">

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterMs: number }

/** Counter backend. Async so a shared store (Redis, database) can implement it as is. */
export interface RateLimitStore {
  hit(key: string, rule: RateLimitRule, now?: number): Promise<RateLimitResult>
}

/**
 * Sliding-window log in memory: each key keeps the timestamps of its accepted requests in the window (at most `limit` of them).
 * Rejected requests are not recorded, so a client hammering a route gets through again once its window has slid.
 * Expired keys are swept regularly and the number of keys is capped (oldest dropped first) to bound memory.
 */
export class MemoryRateLimitStore implements RateLimitStore {
  private hits = new Map<string, { stamps: number[]; windowMs: number }>()
  private calls = 0

  constructor(private maxKeys = 10_000) {}

  get size() {
    return this.hits.size
  }

  async hit(key: string, rule: RateLimitRule, now = Date.now()): Promise<RateLimitResult> {
    if (++this.calls % 500 === 0) this.sweep(now)
    const entry = this.hits.get(key)
    const stamps = (entry?.stamps ?? []).filter((t) => t > now - rule.windowMs)
    if (stamps.length >= rule.limit) {
      this.hits.set(key, { stamps, windowMs: rule.windowMs })
      return { ok: false, remaining: 0, retryAfterMs: stamps[0]! + rule.windowMs - now }
    }
    stamps.push(now)
    // re-insert so Map order stays "least recently used first" for the cap below
    this.hits.delete(key)
    this.hits.set(key, { stamps, windowMs: rule.windowMs })
    if (this.hits.size > this.maxKeys) this.hits.delete(this.hits.keys().next().value!)
    return { ok: true, remaining: rule.limit - stamps.length, retryAfterMs: 0 }
  }

  /** Drops keys whose last request is out of their window */
  sweep(now = Date.now()) {
    for (const [key, { stamps, windowMs }] of this.hits) if ((stamps.at(-1) ?? 0) <= now - windowMs) this.hits.delete(key)
  }
}

/** Client IP from the proxy headers (Vercel sets them; the first `x-forwarded-for` entry is the client). */
export function clientIp(headers: Headers): string | null {
  const forwarded = (headers.get("x-vercel-forwarded-for") ?? headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim()
  return forwarded || headers.get("x-real-ip")?.trim() || null
}

/**
 * Keys to count a request against: the route rule (per player, else per IP), within `scope` (the game) when given, and the
 * per-IP ceiling, shared by every game. Empty when the client can't be identified at all (no cookie, no IP): better not to
 * limit than to put every such client in one bucket.
 */
export function rateLimitKeys(
  name: RateLimitName,
  client: { playerId?: string | null; ip?: string | null },
  scope?: string,
): [string, RateLimitRule][] {
  const rule: RateLimitRule = RATE_LIMITS[name]
  const subject = rule.by !== "ip" && client.playerId ? `player:${client.playerId}` : client.ip ? `ip:${client.ip}` : null
  const keys: [string, RateLimitRule][] = []
  if (client.ip) keys.push([`ip:${client.ip}`, RATE_LIMITS.ip])
  if (subject) keys.push([`${scope ? `${scope}:` : ""}${name}:${subject}`, rule])
  return keys
}

/** Counts the request on every key; stops at the first refusal (the following keys are not charged). */
export async function checkRateLimit(store: RateLimitStore, keys: [string, RateLimitRule][], now = Date.now()): Promise<RateLimitResult> {
  let last: RateLimitResult = { ok: true, remaining: Infinity, retryAfterMs: 0 }
  for (const [key, rule] of keys) {
    const result = await store.hit(key, rule, now)
    if (!result.ok) return result
    last = { ok: true, remaining: Math.min(last.remaining, result.remaining), retryAfterMs: 0 }
  }
  return last
}
