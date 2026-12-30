import type { PublicGame } from "./game-types"
import { restartOpen } from "./restart"

/**
 * What the players who stay are asked when somebody goes from a game in play: `left`, a player left it (their seat is played by the server from then on), or `absent`, the game waits for a player who closed the page (not seen for `PRESENCE_WINDOW_MS`).
 * Pure: the board asks each time the table is read, and `known` holds what the player was asked already (`departureKey`).
 */
export type Departed = {
  kind: "left" | "absent"
  /** Who went, in seat order */
  gone: string[]
  /** Nobody else is there: a game that everybody left stops, and one whose other players are away can wait for them */
  alone: boolean
  /** Enough players are there to start again without those who went */
  restart: boolean
}

export const departureKey = (kind: Departed["kind"], playerId: string): string => `${kind}:${playerId}`

type Table = Pick<PublicGame, "status" | "players" | "present" | "waitingFor" | "replay" | "meId">

export function departedOf(game: Table, known: ReadonlySet<string>, minPlayers: number): Departed | null {
  const { meId } = game
  if (game.status !== "playing" || !meId || restartOpen(game)) return null
  const seated = game.players.filter((player) => !player.left).map(({ id }) => id)
  if (!seated.includes(meId)) return null
  const enough = Math.max(2, minPlayers)
  const left = game.players.filter((player) => player.left && !known.has(departureKey("left", player.id))).map(({ id }) => id)
  if (left.length > 0) return { kind: "left", gone: left, alone: seated.length === 1, restart: seated.length >= enough }
  const away = seated.filter((id) => id !== meId && !game.present.includes(id))
  const gone = away.filter((id) => game.waitingFor.includes(id) && !known.has(departureKey("absent", id)))
  if (gone.length === 0) return null
  return { kind: "absent", gone, alone: away.length === seated.length - 1, restart: seated.length - gone.length >= enough && away.length < seated.length - 1 }
}

/** What stays known once the table is read again: a player who is back at the table is asked about again if they go once more. The same set when nothing changes. */
export function stillKnown(known: ReadonlySet<string>, present: readonly string[]): ReadonlySet<string> {
  const back = present.map((id) => departureKey("absent", id)).filter((key) => known.has(key))
  return back.length === 0 ? known : new Set([...known].filter((key) => !back.includes(key)))
}
