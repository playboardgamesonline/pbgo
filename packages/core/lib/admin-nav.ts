import { profilePath, type Handle } from "@pbgo/accounts"
import {
  Activity01Icon,
  Activity03Icon,
  Cards01Icon,
  Search01Icon,
  PieChart01Icon,
  DashboardSquare01Icon,
  UserGroupIcon,
  Analytics01Icon,
  Bug01Icon,
  DiceIcon,
  Globe02Icon,
  IdIcon,
  Message01Icon,
  MusicNote01Icon,
  PaintBoardIcon,
  Rocket01Icon,
  TaskDone01Icon,
  TextIcon,
} from "@hugeicons/core-free-icons"

export type AdminPath =
  | "identity"
  | "mechanics"
  | "visual"
  | "audio"
  | "copy"
  | "tasks/launch"
  | "tasks/backlog"
  | "tasks/bugs"
  | "tasks/feedback"
  | "monitoring/games"
  | "monitoring/audience"
  | "monitoring/health"

export type CountKey = "launch" | "backlog" | "bugs" | "feedback"

export type NavItem = { path: AdminPath; label: string; description: string; icon: typeof IdIcon; count?: CountKey }

/** Sidebar of a game in the gamemaster: Setup (site settings), Tasks (project follow-up), Monitoring (live status). Paths are relative to `/gamemaster/<slug>`. */
export const ADMIN_NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Setup",
    items: [
      { path: "identity", label: "Identity", description: "Name, description, credits, favicon, logo and share image.", icon: IdIcon },
      { path: "mechanics", label: "Mechanics", description: "Players, game options, rules and absent players.", icon: DiceIcon },
      { path: "visual", label: "Visual", description: "Colors, fonts, decorations and table.", icon: PaintBoardIcon },
      { path: "audio", label: "Audio", description: "Music, ambience, sound effects and default volumes.", icon: MusicNote01Icon },
      { path: "copy", label: "Copy", description: "Every text of the game, screen by screen.", icon: TextIcon },
    ],
  },
  {
    group: "Tasks",
    items: [
      { path: "tasks/launch", label: "Launch", description: "What is left before going live, checked automatically.", icon: Rocket01Icon },
      { path: "tasks/backlog", label: "Backlog", description: "Features and improvements, by category and priority.", icon: TaskDone01Icon, count: "backlog" },
      { path: "tasks/bugs", label: "Bugs", description: "Problems to fix, by severity.", icon: Bug01Icon, count: "bugs" },
      { path: "tasks/feedback", label: "Feedback", description: "Messages sent by players from the game.", icon: Message01Icon, count: "feedback" },
    ],
  },
  {
    group: "Monitoring",
    items: [
      { path: "monitoring/games", label: "Games", description: "Games played, players and completion.", icon: Cards01Icon },
      { path: "monitoring/audience", label: "Audience", description: "Visitors, pages and countries (Vercel Web Analytics).", icon: Analytics01Icon },
      { path: "monitoring/health", label: "Health", description: "Services, deployment and the other PBGO games.", icon: Activity01Icon },
    ],
  },
]

export const ADMIN_ITEMS = ADMIN_NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: g.group })))

export const findAdminItem = (path: string) => ADMIN_ITEMS.find((i) => i.path === path)

/** The gamemaster: one back office for every game (`/gamemaster`), with a game switcher in its sidebar. */
export const GAMEMASTER_PATH = "/gamemaster"

/** The Live page: players online and tables of every game together, drawn again every few seconds. Not a game's page, so `live` cannot be a game's slug (`RESERVED_SLUGS`). */
export const LIVE_PATH = `${GAMEMASTER_PATH}/live`

/** A member's whole profile in the gamemaster, what they keep private included. The id of an account in place of the handle finds the same member. */
export const playerHref = (handle: Handle) => `${GAMEMASTER_PATH}/players/${profilePath(handle).split("/").at(-1)}`

/** A page of the platform's own sidebar: the whole site, every game together. `href` is absolute; an item with no `href` is planned and shown greyed out. */
export type PlatformItem = { key: string; href?: string; label: string; description: string; icon: typeof IdIcon; count?: "feedback" | "bugs" }

/**
 * Sidebar of the platform (the "Platform" choice of the switcher): what the gamemaster looks at for the whole site rather than one game. Each page sits next to
 * `/gamemaster/<slug>`, so its segment cannot be a game's slug (`RESERVED_SLUGS`).
 */
export const PLATFORM_NAV: PlatformItem[] = [
  { key: "dashboard", href: GAMEMASTER_PATH, label: "Dashboard", description: "What was played, by whom and what needs a look, for every game together.", icon: DashboardSquare01Icon },
  { key: "live", href: LIVE_PATH, label: "Live", description: "Players online and every open table, now.", icon: Activity03Icon },
  { key: "games", href: `${GAMEMASTER_PATH}/games`, label: "Games", description: "A card for each game: how much it is played, by how many people, and whether they come back to it.", icon: Cards01Icon },
  { key: "feedback", href: `${GAMEMASTER_PATH}/feedback`, label: "Feedback & bugs", description: "What players sent and the bugs still open, every game together.", icon: Message01Icon, count: "feedback" },
  { key: "searches", href: `${GAMEMASTER_PATH}/searches`, label: "Searches", description: "The games people would like to play here and the platform does not have, and the words they type in the search.", icon: Search01Icon },
  { key: "players", href: `${GAMEMASTER_PATH}/players`, label: "Players", description: "Every player by name: the members, the guests, their groups and who comes back.", icon: UserGroupIcon },
  { key: "audience", href: `${GAMEMASTER_PATH}/audience`, label: "Audience", description: "Who the players are as a whole: where they come from, what they say of themselves and what they keep private.", icon: Globe02Icon },
  { key: "health", href: `${GAMEMASTER_PATH}/health`, label: "Health", description: "Errors in the browser, stuck tables, services and every game of the registry.", icon: Activity01Icon },
  { key: "usage", href: `${GAMEMASTER_PATH}/usage`, label: "Usage & limits", description: "What the platform uses of each service's free plan, and how far it is from paying.", icon: PieChart01Icon },
]

export const platformItem = (key: string) => PLATFORM_NAV.find((i) => i.key === key)

/** Where a visitor without a session signs in. */
export const LOGIN_PATH = `${GAMEMASTER_PATH}/login`

/**
 * Where the login page goes once signed in: its `next` parameter, but only a page of the gamemaster. Anything else (another site,
 * `//host`, a backslash that browsers read as a slash, the login page or the API) goes to the overview, so the parameter cannot be
 * used as an open redirect.
 */
export function safeNext(next: unknown): string {
  if (typeof next !== "string" || !/^\/gamemaster(?:[/?#]|$)/.test(next) || /[\\\u0000-\u001f\u007f]/.test(next)) return GAMEMASTER_PATH
  const path = next.split(/[?#]/, 1)[0]
  const own = (base: string) => path === base || path.startsWith(`${base}/`)
  return own(LOGIN_PATH) || own(`${GAMEMASTER_PATH}/api`) ? GAMEMASTER_PATH : next
}

/** URL of a gamemaster page of a game: `/gamemaster/<slug>/<path>` (`/gamemaster/<slug>` for the first page). */
export const adminHref = (slug: string, path?: AdminPath | "") => (path ? `${GAMEMASTER_PATH}/${slug}/${path}` : `${GAMEMASTER_PATH}/${slug}`)

/** Admin API of a game: `/gamemaster/api/<slug>`, below the path of the session cookie like the pages. */
export const adminApiBase = (slug: string) => `${GAMEMASTER_PATH}/api/${slug}`

/**
 * Preview of a game's board (`game`) for the iframe of Setup pages. It sits below `/gamemaster` so the session cookie reaches it;
 * `next.config.ts` rewrites it to `/<slug>/preview/<kind>`, which renders in the game's own layout and skin. A game has no home to preview.
 */
export const previewHref = (slug: string, kind: "game") => `${GAMEMASTER_PATH}/${slug}/preview/${kind}`

/** Page of the sidebar shown by an admin pathname (`/gamemaster/<slug>/<path>`), null on the overview and unknown pages. */
export function sectionOf(pathname: string | null | undefined): AdminPath | null {
  const [, root, , ...path] = (pathname ?? "").split("/")
  return root === "gamemaster" ? (findAdminItem(path.join("/"))?.path ?? null) : null
}

/** Where the switcher goes: the platform's dashboard for `null`, else the same page of the chosen game, else its first page (Identity). Every game has every page. */
export const switchHref = (slug: string | null, pathname: string | null | undefined) => (slug === null ? GAMEMASTER_PATH : adminHref(slug, sectionOf(pathname) ?? "identity"))
