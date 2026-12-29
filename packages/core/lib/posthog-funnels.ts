/**
 * The funnels of the platform, written once: the dashboard of the gamemaster asks PostHog for them (`loadFunnels` of
 * `server/posthog.ts`), and the insights of the PostHog dashboard "Funnels" are made of the same queries, so both say the same numbers.
 * Pure (no I/O).
 *
 * A funnel follows a visit (PostHog's `$session_id`), not a person: a guest is another player id in each game. The events of the server
 * carry the visit only for a visitor who accepted the cookies, so a funnel that starts with a page counts those visits alone (`FOLLOWED`):
 * with the others, everybody who refused would look like somebody who never tried to play.
 */

/** A page of a visit that can be followed: the recorder is off, whatever happens, for a visitor who did not accept. */
export const FOLLOWED = "(ifNull(properties.$recording_status, 'disabled') != 'disabled' or properties.$is_identified = true)"

/** The address of a board, `/<slug>/game/:code`: with its code, since `/fr/game/<slug>` is a page of the hub. */
export const BOARD_PATH = "match(properties.$pathname, '^/[^/]+/game/:code')"

/** The page of a table that waits, where an invitation leads: `/game/<slug>/:code`, under any language. */
const LOBBY_PATH = "match(properties.$pathname, '^(/[a-z][a-z])?/game/[^/]+/:code$')"

const ON_A_BOARD = `event = '$pageview' and ${BOARD_PATH}`
/** The end screen, which every player's browser reports (`game_end_seen`); in the visits before that event existed, the player whose move ended the game is the only one counted */
const FINISHED = "event in ('game_end_seen', 'game_finished')"

export type FunnelStep = { label: string; where: string }
export type FunnelDef = { key: string; title: string; description: string; steps: readonly FunnelStep[] }

export const FUNNELS: readonly FunnelDef[] = [
  {
    key: "visit",
    title: "From a visit to a game",
    description: "Visits that accepted the cookies, the only ones that can be followed",
    steps: [
      { label: "Came to the site", where: `event = '$pageview' and ${FOLLOWED}` },
      { label: "Tried to play", where: "event in ('player_joined', 'game_created', 'quick_play_started')" },
      { label: "Began a game", where: ON_A_BOARD },
      { label: "Finished a game", where: FINISHED },
    ],
  },
  {
    key: "search",
    title: "From Play to a game",
    description: "Visits in which somebody looked for a table",
    steps: [
      { label: "Pressed Play", where: "event = 'quick_play_started'" },
      { label: "Found a table", where: "event = 'quick_play_matched'" },
      { label: "Finished a game", where: FINISHED },
    ],
  },
  {
    key: "signup",
    title: "From the login to a game",
    description: "Visits in which somebody started to log in, members included",
    steps: [
      { label: "Started the login", where: "event = 'auth_started'" },
      { label: "Made an account", where: "event = '$pageview' and properties.$pathname = '/me/welcome'" },
      { label: "Sat at a table", where: "event in ('player_joined', 'game_created')" },
      { label: "Finished a game", where: FINISHED },
    ],
  },
  {
    key: "invite",
    title: "From an invitation to a game",
    description: "Visits that began on the link of a table",
    steps: [
      { label: "Opened the link", where: `event = '$pageview' and ${LOBBY_PATH} and session.$entry_pathname = properties.$pathname and ${FOLLOWED}` },
      { label: "Sat down", where: "event = 'player_joined'" },
      { label: "Began the game", where: ON_A_BOARD },
      { label: "Finished it", where: FINISHED },
    ],
  },
]

/** The query of a funnel over the days that end now (`-24h`, `-7d`, `-30d`), as PostHog's API and its insights take it. */
export const funnelQuery = (funnel: FunnelDef, dateFrom: string) => ({
  kind: "FunnelsQuery",
  series: funnel.steps.map((s) => ({ kind: "EventsNode", event: null, custom_name: s.label, properties: [{ type: "hogql", key: s.where, value: null }] })),
  dateRange: { date_from: dateFrom },
  filterTestAccounts: true,
  funnelsFilter: { funnelVizType: "steps", funnelOrderType: "ordered", funnelWindowInterval: 1, funnelWindowIntervalUnit: "day", funnelAggregateByHogQL: "properties.$session_id" },
})
