import { sessionHeaders } from "@pbgo/analytics/session-header"
import type { OptionValues } from "@pbgo/engine-kit"
import type { PublicGame, SavedState } from "./game-types"
import type { ChatMessage, ChatReaction } from "./chat"
import { missing } from "./missing"
import { isPreviewWindow } from "./preview"
import type { Profile } from "./profile"
import type { RankChange } from "./rank-change"
import type { TableSettingsInput } from "./table-settings"

/**
 * Error messages of the codes the platform words: the shared codes of the engines (`SHARED_ERROR_CODES` of engine-kit) and the codes of its own routes (English, the default
 * language; the others, where there are, are `ERROR_TRANSLATIONS` of studio-kit), replaceable in the admin (Copy page). A game's own codes have no message here: they come from Sanity.
 */
export const CORE_ERROR_MESSAGES: Record<string, string> = {
  // What an engine refuses with, in every game
  INVALID_PLAYERS: "This game can't be played with this many players.",
  INVALID_ACTION: "This action isn't possible.",
  INVALID_PHASE: "This isn't possible at this stage of the game.",
  GAME_OVER: "The game is over.",
  NOT_YOUR_TURN: "It's not your turn.",
  NOT_WAITING: "The game is no longer waiting for this player: they played in the meantime.",
  UNKNOWN_PLAYER: "You are not a player of this game.",
  UNKNOWN_CARD: "This card is not in your hand.",
  INVALID_TARGET: "You can't choose this player.",
  INVALID_TEXT: "This text can't be used. It may be empty or too long.",
  INVALID_NUMBER: "This number can't be used.",
  INVALID_CHOICE: "This choice isn't available.",
  INVALID_DRAWING: "This drawing can't be used.",
  DRAWING_FULL: "The sheet is full: there is no room for more strokes.",
  AUTOPLAY_UNSUPPORTED: "This game can't play for this player.",
  // What the routes of a game refuse with
  INVALID_NICKNAME: "Pick a nickname.",
  INVALID_CODE: "This game code is not valid.",
  GAME_NOT_FOUND: "No game matches this code.",
  GAME_IN_PROGRESS: "This game has already started.",
  GAME_NOT_STARTED: "The game hasn't started yet.",
  GAME_NOT_OVER: "This game isn't over yet.",
  GAME_FULL: "This game is full.",
  HOST_ONLY: "Only the host can do that.",
  GAME_PAUSED: "This game is paused.",
  PLAYERS_MISSING: "Some players still have to come back before the game can go on.",
  PAUSE_UNAVAILABLE: "The game can't be paused right now.",
  NOT_ENOUGH_PLAYERS: "More players are needed to start the game.",
  PLAYER_BUSY: "Someone at this table is in a game right now. Start when they are done.",
  RANK_TOO_LOW: "Your rank in this game is too low for this table.",
  LANGUAGE_MISMATCH: "This table asks its players to speak another language.",
  SETTINGS_UNAVAILABLE: "The table's settings can't be saved right now, try again later.",
  LEFT_GAME: "You left this game.",
  RANK_GAP: "Your rank is too far from the other players' ranks at this table.",
  RANKED_MEMBERS_ONLY: "Log in to play ranked games.",
  RANKED_TABLE_LOCKED: "A ranked table can't be changed.",
  RANKED_TABLE_NOT_FULL: "A ranked game starts by itself when the table is full.",
  CODE_UNAVAILABLE: "Couldn't open the table, try again.",
  CONNECTION_LOST: "The connection was lost. Check your network and try again.",
  STALE_MOVE: "The table has moved on since this move.",
  NOTHING_TO_TAKE_BACK: "This move can no longer be undone.",
  CONFLICT: "Someone played at the same time, try again.",
  DEBUG_DISABLED: "Debug is disabled on this server (DEBUG_GAMES=1).",
  INVALID_STATE: "This state can't be loaded into this table.",
  NOT_STALLED: "The game is still moving: wait a little before playing for them.",
  TAKEOVER_UNSUPPORTED: "This game doesn't allow playing for an absent player.",
  INVALID_REQUEST: "This request isn't valid.",
  SERVER_ERROR: "Something went wrong.",
  EMPTY_TEXT: "Write your message first.",
  INVALID_EMAIL: "This email address is not valid.",
  INVALID_IMAGE: "This image can't be read (PNG, JPG or WebP).",
  FILE_TOO_BIG: "This screenshot is too large (3 MB maximum).",
  TOO_MANY_REQUESTS: "Too many submissions: try again in a moment.",
  RATE_LIMITED: "Too many requests: wait a few seconds before trying again.",
  FORBIDDEN: "Action refused.",
  // What the age check refuses with (PLT-125): a game or an expansion that asks for an age, and the date of birth a member declares
  AGE_SIGN_IN_REQUIRED: "Log in to play age-restricted games and expansions.",
  AGE_DATE_REQUIRED: "Add your date of birth to play age-restricted games and expansions.",
  AGE_TOO_YOUNG: "You are not old enough for this game or expansion.",
  AGE_TABLE_NOT_ALLOWED: "Everybody at the table has to be logged in and old enough for this.",
  NOT_SIGNED_IN: "Log in first.",
  BIRTHDATE_INVALID: "This date of birth is not valid.",
  BIRTHDATE_UNDER_MINIMUM: "You must be at least 13 to use the site.",
  GAME_ALERT_INVALID: "This request could not be read. Reload the page and try again.",
  GAME_ALERT_UNKNOWN: "This game is not in our catalog.",
  GAME_ALREADY_LIVE: "This game is live already: you can play it now.",
  GAME_ALERTS_UNAVAILABLE: "We can't keep this request right now. Try again later.",
  BGG_UNAVAILABLE: "BoardGameGeek can't be searched right now, try again later.",
  WISH_UNKNOWN: "This game is not on BoardGameGeek.",
  WISHES_UNAVAILABLE: "We can't keep this request right now. Try again later.",
  FAVORITE_INVALID: "This request could not be read. Reload the page and try again.",
  FAVORITE_UNKNOWN: "This game is not in our catalog.",
  FAVORITES_UNAVAILABLE: "We can't keep your favorites right now. Try again later.",
  NEWSLETTER_INVALID: "This request could not be read. Reload the page and try again.",
  NEWSLETTER_NO_EMAIL: "Add an e-mail address to your account first.",
  NEWSLETTER_UNAVAILABLE: "We can't keep this choice right now. Try again later.",
  TERMS_INVALID: "This request could not be read. Reload the page and try again.",
  TERMS_OUTDATED: "The terms changed since you opened this page. Reload it to read them.",
  TERMS_UNAVAILABLE: "We can't keep your answer right now. Try again later.",
  BIRTHDATE_LOCKED: "Your date of birth is already saved and cannot be changed here. Write to us if it needs to be corrected.",
  // What the profile route refuses with (PLT-39): a username and a tag that somebody else has, a profile that is not what a profile can be, a favourite game that is not a game of the site, or a profile that cannot be saved yet
  PROFILE_TAKEN: "Somebody already goes by that username and tag. Choose another tag.",
  PROFILE_INVALID: "Something in this profile is not valid. Check the fields and try again.",
  PROFILE_GAME_UNKNOWN: "One of your favourite games is not on the site any more. Remove it and try again.",
  PROFILE_CITY_UNKNOWN: "This city is not on the list. Pick one from the list.",
  CITIES_UNAVAILABLE: "Cities can't be searched right now, try again later.",
  PROFILE_UNAVAILABLE: "Your profile can't be saved right now, try again later.",
  // What the routes of the friends refuse with (PLT-23). A member who blocked you is never one of these: your request seems to go. No number is in a message: the limits are `lib/friends.ts`'s
  FRIEND_INVALID: "Type a username and a tag, like Alex#0042.",
  FRIEND_NOT_FOUND: "No player goes by that username and tag.",
  FRIEND_SELF: "You can't add yourself.",
  FRIEND_BLOCKED: "You blocked this player. Unblock them first.",
  FRIEND_LIMIT: "You can't have more friends. Remove a friend to add another.",
  FRIEND_REQUESTS_LIMIT: "You have too many requests waiting. Cancel some, or wait for an answer.",
  FRIEND_REQUEST_UNAVAILABLE: "This player can't receive friend requests right now.",
  FRIEND_REQUEST_GONE: "This request is no longer there.",
  FRIEND_BLOCK_LIMIT: "You can't block more players. Unblock one first.",
  FRIENDS_UNAVAILABLE: "Friends can't be used right now, try again later.",
  // What the routes of the invitations to a table refuse with (PLT-109). A friend who blocked you is never one of these: your invitation seems to go. No number is in a message: the limits are `lib/invitations.ts`'s
  INVITE_INVALID: "This invitation isn't valid.",
  INVITE_NOT_FRIEND: "You can only invite your friends.",
  INVITE_NOT_AT_TABLE: "You can only invite friends to a table you sit at.",
  INVITE_LIMIT: "You have too many invitations waiting. Wait for answers.",
  INVITE_UNAVAILABLE: "This player can't receive invitations right now.",
  INVITE_GONE: "This invitation is no longer there.",
  INVITE_EXPIRED: "This invitation has expired.",
  INVITE_TABLE_GONE: "This table doesn't exist any more.",
  INVITE_TABLE_STARTED: "This game has already started.",
  INVITE_TABLE_FULL: "This table is full now.",
  INVITATIONS_UNAVAILABLE: "Invitations can't be used right now, try again later.",
  // What the routes of the groups refuse with (PLT-23), and the invitations to a group with the codes above. A member who blocked you is never one of these: your invitation or your request seems to go. No number is in a message: the cap is `lib/groups.ts`'s
  GROUP_INVALID: "This group action isn't valid.",
  GROUP_NOT_IN: "You are not in a group.",
  GROUP_NOT_LEADER: "Only the leader of the group can do that.",
  GROUP_MEMBER_NOT_FOUND: "This player is not in your group.",
  GROUP_FULL: "This group is full.",
  GROUP_ALREADY_IN: "Leave your group first.",
  GROUP_ALREADY_MEMBER: "This player is already in your group.",
  GROUP_TARGET_IN_GROUP: "This player is already in a group.",
  GROUP_GONE: "This group is no longer there.",
  GROUP_UNAVAILABLE: "You can't join this group right now.",
  GROUPS_UNAVAILABLE: "Groups can't be used right now, try again later.",
  // What the routes of the messages between friends refuse with (PLT-25). A member who blocked you is never one of these: you are only told that you can't write to them, as you are for a friend who was removed
  MESSAGE_INVALID: "Write a message that is not empty or too long.",
  MESSAGE_NOT_FRIEND: "You can only write to your friends.",
  MESSAGE_UNREAD_LIMIT: "Wait for your friend to read your messages before writing more.",
  MESSAGES_UNAVAILABLE: "Messages can't be used right now, try again later.",
  CROSS_ORIGIN: "This request did not come from this site.",
}

// The page shows one game at a time: `SkinProvider` sets the messages of its skin (Sanity, else the platform's translations of the core codes).
let overrides: Record<string, string> = {}

/** Called by `SkinProvider` with the messages of the skin shown. */
export function setErrorOverrides(messages: Record<string, string>) {
  overrides = messages
}

export class ApiClientError extends Error {
  constructor(public code: string) {
    super(overrides[code] ?? CORE_ERROR_MESSAGES[code] ?? missing(`errorMessages.${code}`))
  }
}

/** How long a call may take, in milliseconds: well over the slowest answer of the server, and short enough for a player who waits for their move */
export const REQUEST_TIMEOUT_MS = 15_000

/**
 * Admin previews: calls are not sent (the promise stays pending, no error shown). Every call carries the PostHog session of the page when the visitor accepted (`sessionHeaders`), so the server's events of that request (a table opened, joined,
 * started, a search) land in the session's replay. A call that has no answer after `REQUEST_TIMEOUT_MS` is lost, as one the network dropped: whoever sent it is never left waiting.
 */
async function apiRequest<T = PublicGame>(path: string, init?: RequestInit): Promise<T> {
  if (isPreviewWindow()) return new Promise<T>(() => {})
  // A request that never got an answer (no network, a page that went to sleep) has a code of its own: the browser's words for it are its own, in its own language ("Failed to fetch", "Load failed")
  const response = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...sessionHeaders() }, cache: "no-store", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }).catch(() => {
    throw new ApiClientError("CONNECTION_LOST")
  })
  const data = await response.json().catch(() => {
    // The answer stopped half way, or is no JSON: a call that worked has lost what it said, one that did not says what the server's own failures say
    throw new ApiClientError(response.ok ? "CONNECTION_LOST" : "SERVER_ERROR")
  })
  if (!response.ok) throw new ApiClientError(data.error ?? "SERVER_ERROR")
  return data as T
}

const post = <T = PublicGame>(path: string, body?: unknown) => apiRequest<T>(path, { method: "POST", body: JSON.stringify(body ?? {}) })

/** Sends a request to a route of the current game (`/api/<slug>/...`) with the same error handling as the game calls. */
export const gameRequest = apiRequest

export type ClientDebugCommand = "start" | "turn" | "over" | (string & {})

function buildApi(slug: string) {
  const games = `/api/${slug}/games`
  return {
    /** `profile` is the nickname of a guest; a signed-in visitor sends none, the server sits them down as their account (`resolveSeat`). `settings` are what the host chose before the table existed: who may join, the speed and the seats (PLT-21). */
    create: (profile: Partial<Profile>, settings?: TableSettingsInput) => post(games, settings ? { ...profile, settings } : profile),
    read: (code: string) => apiRequest(`${games}/${code}`),
    join: (code: string, profile: Partial<Profile>) => post(`${games}/${code}/join`, profile),
    leave: (code: string) => post(`${games}/${code}/leave`),
    options: (code: string, options: OptionValues) => post(`${games}/${code}/options`, { options }),
    /** The host sets who may join the table, how fast it is played and how many seats it has, all at once (PLT-21): what the panel shows is what is kept. */
    settings: (code: string, settings: TableSettingsInput) => post(`${games}/${code}/settings`, { settings }),
    start: (code: string) => post(`${games}/${code}/start`),
    /** "I'm ready", while the table is `starting` (PLT-107), sent by a player's board once it is loaded: the last player to say it begins the game */
    ready: (code: string) => post(`${games}/${code}/ready`),
    /** A player pauses the game for the table, and takes it up again once enough of the others are back (`lib/pause.ts`) */
    pause: (code: string) => post(`${games}/${code}/pause`),
    resume: (code: string) => post(`${games}/${code}/resume`),
    /** A player asks to start the game in play again, or answers who asked: with the last word that is needed a new game begins (`lib/restart.ts`) */
    restart: (code: string, agree: boolean, { without = [], answer = false }: { without?: string[]; answer?: boolean } = {}) => post(`${games}/${code}/restart`, { agree, without, answer }),
    /** The host removes a player from a table that is `starting`: the others start without them */
    kick: (code: string, playerId: string) => post(`${games}/${code}/kick`, { playerId }),
    /** `base`: the version of the table the move was made for, sent with the second try of a move whose answer was lost (`createMoveSender`): the server refuses it if the table has moved since */
    action: (code: string, action: { type: string } & Record<string, unknown>, base?: number) => post(`${games}/${code}/action`, base === undefined ? action : { ...action, base }),
    /** Takes the player's last move back, while the table says it can be (`PublicGame.takeBack`) */
    takeBack: (code: string) => post(`${games}/${code}/take-back`),
    /** The countdown of the table's deadline came to 0 (`PublicGame.deadlineInMs`): the server plays the deadline if it has passed, and answers with the table as it is then */
    tick: (code: string) => post(`${games}/${code}/tick`),
    replay: (code: string) => post(`${games}/${code}/replay`),
    /** What the game that has just ended did to the rank points of the member who asks: it is written down a moment after it ends, so the end screen asks again until it is (`RankChange`) */
    rank: (code: string) => apiRequest<RankChange>(`${games}/${code}/rank`),
    /** Votes to play for the players the game waits for (`playerIds`, by default all of them): they are played for once every present player has voted */
    takeover: (code: string, playerIds?: string[]) => post(`${games}/${code}/takeover`, { playerIds }),
    /** Route of the game itself (`ROUTES` of its server binding): same translated errors, same neutralization in the preview */
    custom: (code: string, route: string, body?: unknown) => post(`${games}/${code}/${route}`, body),
    debug: (code: string, command: ClientDebugCommand) => post(`${games}/${code}/debug`, { command }),
    /** Debug tools, never on a production deployment: the state of the table to keep, and a saved state to load into it */
    debugState: (code: string) => post<SavedState>(`${games}/${code}/debug`, { command: "state" }),
    debugLoad: (code: string, saved: SavedState) => post(`${games}/${code}/debug`, { command: "load", saved }),
    /** Chat message or reaction: the server sets the author from the player cookie and broadcasts it (`id` matches the optimistic copy) */
    chat: (code: string, body: { id: string } & ({ text: string } | { reaction: string })) => post<ChatMessage | ChatReaction>(`${games}/${code}/chat`, body),
    /** Shareable link of a table */
    link: (code: string) => `${window.location.origin}/${slug}/game/${code}`,
  }
}

export type GameApi = ReturnType<typeof buildApi>

const apis = new Map<string, GameApi>()

/** API client of a game, memoized per slug. In a component, use `useApi()` from `lib/binding-context`. */
export function createApi(slug: string): GameApi {
  let api = apis.get(slug)
  if (!api) apis.set(slug, (api = buildApi(slug)))
  return api
}
