import "server-only"
import type { PlayableGame } from "../lib/binding"
import type { PublicGame } from "../lib/game-types"
import { readGame, servedGame } from "./games"
import { seatedPlayers } from "./table-rules"

/**
 * What the gamemaster sees of a table they watch (`/gamemaster/<slug>/watch/<code>`): the table as one of its seats sees it, so that the game's own board draws it as it draws it for that player (a board is drawn for a seat, never for
 * nobody). The seat is the one asked for while it sits at the table, else the first that does. Read only: nothing is written, the gamemaster is not seen at the table (no presence) and is not one of its players for any route, so a move from the
 * watching screen is refused by the server as a stranger's. It reads the table as it is and settles nothing (a deadline is the players' boards to play).
 */
export async function watchTable(game: PlayableGame, code: string, seat: string | null): Promise<PublicGame> {
  const row = await readGame(game, code)
  const seated = seatedPlayers(row.players)
  const viewer = seated.find((player) => player.id === seat)?.id ?? seated[0]?.id ?? null
  return servedGame(game, row, viewer)
}
