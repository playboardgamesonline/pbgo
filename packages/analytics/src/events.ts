import type { LANGUAGES, PLATFORM_LANGUAGES } from "@pbgo/studio-kit/constants"
import type { ErrorCode } from "./error-code"
import type { GroupId } from "./group-id"

/** `fr` | `en` | `es` | `de`: derived from the single source of the languages. */
export type Locale = (typeof LANGUAGES)[number]["id"]

/** Any language a visitor can choose (the platform's thirteen, the four above among them): the hub's own language picker reports one of them. */
export type Language = (typeof PLATFORM_LANGUAGES)[number]["id"]

/** The providers that sign somebody in. */
export type AuthProvider = "google" | "discord" | "steam"

/** How somebody signs in or up: an e-mail address and a password, the code or the link of the sign-up's e-mail, or a provider. */
export type SignInMethod = "password" | "email_code" | "email_link" | AuthProvider

/** What a member changed on their account. Never the new value, and never an address. */
export type AccountChange = "email" | "password" | "mfa_enabled" | "mfa_disabled" | "provider_link_started" | "provider_unlinked" | "other_devices_signed_out"

/** A service that can be linked to an account: the providers above, and Twitch, which signs nobody in. */
export type AccountService = AuthProvider | "twitch"

/** The settings of a member whose change is counted (the key only). The language, the username and the history have events of their own. */
export type SettingKey = "country" | "birthdate" | "time_format" | "reduce_motion" | "reduce_transparency"

/** What the host of a table can set: who may join it (`visibility`, and the rank and the language a public table asks), how fast it is played and how many seats it has. */
export type TableSettingKey = "visibility" | "min_rank" | "language" | "pace" | "seats"

/** Who may find a table: a public one is listed, a private one is reached by its link. */
export type TableVisibility = "public" | "private"

/** Where a friend request is sent from (PLT-23): the form that takes a username and a tag, or the button of a profile. */
export type FriendRequestSource = "form" | "profile"

/** Where a list of tables is drawn. */
export type TableListSource = "game_page" | "tables_tab" | "games_tab" | "home"

/** The list a visitor can search: the games of `/games`. */
export type SearchedList = "games"

/** The order of the games' list. */
export type GameOrder = "trending" | "name" | "newest"

/** The system a button that installs the web app is named for (`installPlatform` of the hub). */
export type InstallPlatform = "mac" | "windows" | "mobile" | "other"

/** How a browser installs the web app (`installWay` of the hub): its own window, or ours with the steps of an iPhone or an iPad, of Safari on a Mac, or of the other browsers. */
export type InstallWayKey = "prompt" | "ios" | "android" | "mac-safari" | "other"

/** The game routes that can refuse a request: the table's own, the feedback, and the routes a game adds (`other`). */
export type GameRoute = "create" | "read" | "join" | "leave" | "action" | "chat" | "options" | "pause" | "ready" | "replay" | "restart" | "resume" | "settings" | "start" | "takeover" | "feedback" | "other"

/**
 * Events sent by the server, from the API routes, after the write they describe. snake_case, one property `game` = the slug
 * on each. No name, no chat text, no table code: nothing a player typed. One event per action, never one per move
 * (the free tier is 1M events a month): the move count travels on `game_finished`.
 */
export type ServerEvents = {
  game_created: { game: string; options: Record<string, unknown>; max_players: number; locale: Locale; visibility: TableVisibility }
  /** `seat` is 0-based, `players` counts the table after the join. */
  player_joined: { game: string; seat: number; players: number; visibility: TableVisibility }
  /** The game begins: the last player has said they are ready (PLT-107; before it, the host's start). Sent for the host, whoever was the last. */
  game_started: { game: string; players: number; options: Record<string, unknown>; visibility: TableVisibility; group?: GroupId }
  /**
   * `duration_s` and `moves_count` are approximations: a table has no start date and no move counter, so they come from the
   * row (`updated_at - created_at` and `version`, which every write bumps: joins, options, votes too). `approximate` says so.
   * A precise value needs a column. Absent when the row has no dates.
   */
  game_finished: {
    game: string
    /** The group that played it: a hash of the sorted player ids of the table (`groupOf` of core), never its code. The same people at another table of the game are the same group. Absent for a table of one. */
    group?: GroupId
    duration_s?: number
    players: number
    moves_count: number
    ended_by: "natural"
    approximate: true
  }
  /** A player left a table that had begun, from its ready check, from a game in progress (PLT-120), from one that is paused or from a finished game (the "Continue" of the end screen, which is no longer a vote for a rematch); a lobby that is left is no event. */
  game_left: { game: string; phase: "starting" | "playing" | "paused" | "over" }
  /** A game stopped until its players take it up again: a player paused it, or everybody had gone (`deserted`, sent with an identifier that is used once) */
  game_paused: { game: string; players: number; by: "player" | "deserted" }
  /** The players of a game in play agreed to start it again: the one they were playing is dropped, with no result */
  game_restarted: { game: string; players: number }
  /** A player took up a paused game again: how many hours it had stopped for, and how many of its players were not back yet */
  game_resumed: { game: string; players: number; absent: number; paused_hours: number }
  /**
   * A table that nobody sits at any more went at once (PLT-21), and `reason` says how it came to be empty: the last player left the lobby, its ready check or the game, or a ready check ran out of time with nobody ready.
   * No person is behind it: it is sent with an identifier that is used once.
   */
  table_deleted: { game: string; reason: "lobby_left" | "ready_check_left" | "game_left" | "nobody_ready" }
  /** Somebody sent feedback: the game, its type and whether it came with a screenshot and an address. Never the text, the address or the name. No person is behind it. */
  feedback_sent: { game: string; type: "review" | "bug" | "suggestion" | "other"; with_screenshot: boolean; with_email: boolean }
  /**
   * A request to a game route was refused or failed: which route, the error code and the HTTP status. Never what was sent. Not the rate limit, nor the codes of a request that no player made (an unknown table, an unknown player): those are bots and
   * stale tabs. A few a minute at most, per server instance. No person is behind it.
   */
  game_route_error: { game: string; route: GameRoute; code: ErrorCode; status: number }
  /** Somebody signed in with a provider or with the link of the sign-up's e-mail (the browser reports the others: `ClientEvents`). `new_account` says that it made the account. No person is behind it. */
  signed_in: { method: AuthProvider | "email_link"; new_account: boolean }
  /** Somebody signed out. No person is behind it. */
  signed_out: Record<string, never>
  /** An account was closed on its member's word (`requested`), reopened with the link of the e-mail (`reopened`) or deleted at once (`deleted_now`), or deleted by the nightly clean-up when its days were over (`purged`). No person is behind it. */
  account_deletion: { step: "requested" | "reopened" | "deleted_now" | "purged" }
  /**
   * A member sent a friend request that waits for an answer (PLT-23): `source` says where from, the form that takes a username and a tag or the button of a profile. Not the request that accepts one the other had sent: that is `friend_request_answered`.
   * Never a name or a tag, and no account. No person is behind it.
   */
  friend_request_sent: { source: FriendRequestSource }
  /** A friend request was answered: accepted (by the member it was sent to, or by sending one to a member who had sent one), declined by the one who got it, or cancelled by the one who sent it. No person is behind it. */
  friend_request_answered: { answer: "accepted" | "declined" | "cancelled" }
  /** A member removed a friend. No person is behind it. */
  friend_removed: Record<string, never>
  /** A member blocked another, and `were_friends` says whether they were friends. Never who. No person is behind it. */
  member_blocked: { were_friends: boolean }
  rematch_started: { game: string }
  takeover_vote_started: { game: string }
  takeover_completed: { game: string }
  turn_auto_played: { game: string; reason: "takeover" }
  /** Never the text, never the reaction. */
  chat_message_sent: { game: string; kind: "text" | "reaction" }
  /** A visitor pressed Play: the slugs of the games they look for, how the table counts and, when one could be made, the wait the screen estimated for the table that should fill first, in seconds. */
  quick_play_started: { mode: "normal" | "ranked"; games: string[]; estimate_s?: number }
  /** A search found its table, which has begun: `how` says whether the visitor sat at a lobby that was open or opened it, `wait_s` how long they waited. */
  quick_play_matched: { game: string; mode: "normal" | "ranked"; how: "joined" | "opened"; wait_s: number; players: number }
  /** A visitor stopped looking: the slugs of the games they looked for, and how long they had waited when it is known. */
  quick_play_cancelled: { mode: "normal" | "ranked"; games: string[]; wait_s?: number }
}

/** Events sent by the browser, on top of the pageviews, clicks, web vitals and exceptions PostHog captures by itself. */
export type ClientEvents = {
  /** Somebody went from the game, by leaving it or by closing the page (`kind`), and a player who stayed answered what they do; `alone` when nobody else was there. Never who. */
  departure_answered: { game: string; kind: "left" | "absent"; alone: boolean; choice: "continue" | "restart" | "find" | "leave" }
  game_opened_from_hub: { game: string }
  /** The link of a table was copied: from the visitor's lobby, or from the wait of a search (`search`), which offers it when the wait is long. */
  invite_link_copied: { game: string; from?: "lobby" | "search" }
  /** A visitor who looks for a table left the page while they waited (closed the tab, went to another site, or reloaded): the slugs of the games, how the table counts and the seconds waited. With `quick_play_matched` and `quick_play_cancelled` it says how every search ends. */
  quick_play_page_left: { mode: "normal" | "ranked"; games: string[]; wait_s: number }
  /** A visitor pressed "I want to play this" on the page of a game that is not live yet: which games are wanted. */
  game_wanted: { game: string }
  /** A visitor pressed "I'm interested" on the Tournaments tab, which has none yet: once per device, never who. */
  tournaments_wanted: Record<string, never>
  /** A signed-in member asked to be e-mailed when a game to come goes live ("Notify me when it's live"), or took it back: how many ask, never who. */
  game_alert_set: { game: string; on: boolean }
  /** A signed-in member turned the newsletter on or off in the settings: how many, never who. */
  newsletter_set: { on: boolean }
  /** A signed-in member accepted the new terms in the window of the hub: whether they could still put it off: how many, never who. */
  terms_accepted: { required: boolean }
  /** The notice of a game that went live, on the front page: its link was followed, or it was closed. */
  launch_notice_opened: { game: string }
  launch_notice_closed: { game: string }
  rules_opened: { game: string }
  /** The end screen of a finished game came up for one of its players. `game_finished` names only the player whose move ended the game: this one is sent by each of them, so that a visit can be followed to the end of a game. */
  game_end_seen: { game: string; players: number }
  /**
   * A visitor pressed a button that installs the platform's web app (the footer's call, the account menu's row): the system the button was named for and how this browser installs it (`prompt`: its own
   * window opened; otherwise ours, with the steps). With `app_installed` it says how many presses end in an install where the browser tells.
   */
  app_install_clicked: { platform: InstallPlatform; way: InstallWayKey }
  /**
   * The browser says the web app was installed (`appinstalled`: Chrome, Edge and the other Chromium browsers, on a computer and on Android, from our button or their own menu). Safari, on an iPhone, an
   * iPad or a Mac, says nothing: those installs show as events with `display_mode: "standalone"` (`display-mode.ts`) once the app is opened.
   */
  app_installed: { platform: InstallPlatform }
  /** The sign-in or the sign-up was started: the form was sent, or the visitor left for a provider. */
  auth_started: { flow: "signin" | "signup"; method: "password" | "email_code" | AuthProvider }
  /**
   * A guest who opens (`create`) or joins a table is offered an account first, and may go on without one. Each step is an event: the window was `shown`, then one way out of it: they went on with an account, new or theirs (`signup`, `method` says how: with an e-mail address, once the code is sent), went on
   * as a `guest` or `closed` it with no table; and `returned`, back signed in, their table opening or joined. `shown` less the ways out is who left the page.
   */
  table_account_asked: { game: string; action: "create" | "join"; step: "shown" | "signup" | "guest" | "closed" | "returned"; method?: AuthProvider | "email" }
  /** The sign-up form was accepted and the card turned to the code of the e-mail (`resent`: a new code was asked for). An address that already has an account goes through the same step. */
  signup_code_sent: { resent: boolean }
  /** Somebody signed in with an e-mail address and a password, or with the code of an e-mail (the server reports the others: `ServerEvents`). */
  signed_in: { method: "password" | "email_code"; new_account: boolean }
  /** A member changed something on their account, once it was kept. `service` is the one it was done for, when it was a service. */
  account_changed: { change: AccountChange; service?: AccountService }
  /** A member changed one of their settings, once it was kept: which one, never to what. */
  setting_changed: { setting: SettingKey }
  /** The host of a table changed a setting of it, once it was kept; `visibility` is who may join it now. */
  table_setting_changed: { game: string; setting: TableSettingKey; visibility: TableVisibility }
  /** A visitor picked a table of a list of the tables that are open to everyone. */
  public_table_clicked: { game: string; from: TableListSource }
  /**
   * A visitor searched, filtered or sorted a list, and stopped for a second: whether a text was typed, how many filters are on, how many results there are and, for the games, in which order. Never the text typed.
   */
  list_searched: { list: SearchedList; with_text: boolean; filters: number; results: number; sort?: GameOrder }
  /** A button of a game's page. The ones that play have their own events. */
  game_page_clicked: { game: string; target: "create_table" | "buy" }
  language_changed: { from: Language; to: Language }
  cookie_consent: { choice: "accepted" | "refused"; marketing: boolean }
  /**
   * A member's profile was opened (PLT-39): `own` is the visitor's own, `hidden` is that its games are not shown to the visitor (the member keeps them private), and `from` is where the link they followed was drawn (`?from=` of the address: a seat's card,
   * a leaderboard, the games of another profile, the member's own account; `direct` when it says nothing). Never a nickname or a tag: the address of the page is scrubbed too (`scrub.ts`).
   */
  profile_viewed: { own: boolean; hidden: boolean; from: "seat" | "leaderboard" | "history" | "account" | "direct" }
  /** A member changed what their profile says (PLT-39): which fields changed (`favorites` is the favourite games), never what they became, and where: the first page of a new account, or the window that edits a profile. */
  profile_updated: { from: "welcome" | "editor"; avatar: boolean; nickname: boolean; tag: boolean; pronouns: boolean; country: boolean; city: boolean; favorites: boolean; bio: boolean; languages: boolean }
  /** A change of the profile was refused: somebody else goes by that nickname and tag, it is not what a profile can have (a favourite that is not a game included), or it cannot be saved yet (PLT-39). */
  profile_update_refused: { reason: "taken" | "invalid" | "unavailable" }
  /** A member chose to hide their games from the other players, or to show them again (PLT-39: "Activity" of the privacy settings). */
  profile_history_hidden: { hidden: boolean }
}
