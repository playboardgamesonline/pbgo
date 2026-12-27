/** A game that a player has not finished, as they are told of it when they come back (`readOpenGames` of the server): no id of a seat, only what the page says. */
export type OpenGame = {
  /** The slug of the game */
  game: string
  code: string
  /** `playing`: somebody was at the table a moment ago. `paused`: a player paused it, or everybody left */
  status: "playing" | "paused"
  ranked: boolean
  /** The other players, and which of them are at the table now */
  players: Array<{ nickname: string; avatarUrl: string | null; present: boolean }>
  /** When the game stopped, or was last played (ISO) */
  at: string
  /** This browser holds the seat: a game is only taken up again where it was played */
  here: boolean
}

const SLUG = /^[a-z0-9-]{1,64}$/
const CODE = /^[A-Z0-9]{4,12}$/

/** Reads the open games of an answer strictly: the game and the code build an address, so an entry that has not a slug and a code is dropped, and an answer that is no list is an empty one (a server that does not know them yet). */
export function readOpenAnswer(value: unknown): OpenGame[] {
  if (!Array.isArray(value)) return []
  return value.filter((entry): entry is OpenGame => {
    const { game, code, players, at } = (entry ?? {}) as Partial<OpenGame>
    return typeof game === "string" && SLUG.test(game) && typeof code === "string" && CODE.test(code) && Array.isArray(players) && typeof at === "string"
  })
}

/** The key of local storage that holds the open games this device was told of and that were put off (docs/legal.md names it). */
export const RESUME_LATER_KEY = "pbgo:resume-later"

/** How long "Later" lasts. */
export const RESUME_LATER_MS = 12 * 60 * 60 * 1000

type Later = Record<string, { at: number; friends: boolean }>

const keyOf = ({ game, code }: Pick<OpenGame, "game" | "code">) => `${game}/${code}`
const friendsAt = ({ players }: Pick<OpenGame, "players">) => players.some((player) => player.present)

function readLater(): Later {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(RESUME_LATER_KEY) ?? "{}")
    return typeof kept === "object" && kept !== null ? (kept as Later) : {}
  } catch {
    return {}
  }
}

/** Keeps that the player answered "Later" for a game, and drops the answers that are too old to count. */
export function putOff(open: Pick<OpenGame, "game" | "code" | "players">, now = Date.now()): void {
  const kept = Object.fromEntries(Object.entries(readLater()).filter(([, later]) => now - later?.at < RESUME_LATER_MS))
  try {
    window.localStorage.setItem(RESUME_LATER_KEY, JSON.stringify({ ...kept, [keyOf(open)]: { at: now, friends: friendsAt(open) } } satisfies Later))
  } catch {
    // A browser that keeps nothing tells the player again on the next page load
  }
}

/** The game to tell the player of: the first that this browser can go on with and that was not put off, unless somebody has come back to its table since. */
export function gameToOffer(games: readonly OpenGame[], now = Date.now()): OpenGame | null {
  const later = readLater()
  return (
    games.find((open) => {
      const kept = later[keyOf(open)]
      return open.here && !(kept && now - kept.at < RESUME_LATER_MS && (kept.friends || !friendsAt(open)))
    }) ?? null
  )
}
