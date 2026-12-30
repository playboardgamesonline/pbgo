import type { PublicGame, PublicPlayer } from "./game-types"

/**
 * Where the vote to start a game in play again stands (`POST …/restart`). Everybody who is at the table has to agree, and more than half of its players: an absent player never blocks it, and nobody throws away a game of two alone. A player
 * who left the game is not asked, and one who closed the page can be left out of the new game (`withoutVote`), unless they are back before it begins. The votes are kept in `games.replay`, the votes for a rematch, which only a table that is over has: a table that changes status forgets them (`updateGame`). Pure, read by the server and by the board alike.
 */
export type RestartVote = {
  /** Who agreed and is still in the game, in seat order: empty when nobody asks for it */
  agreed: string[]
  /** Who is at the table and has not answered, in seat order */
  waiting: string[]
  /** Who the new game begins without: named by the one who asked, and still away */
  without: string[]
  /** Everybody whose word is needed has given it */
  complete: boolean
}

/** How `games.replay` says that a new game would begin without a player who went away, beside the ids of those who agreed */
export const withoutVote = (playerId: string): string => `without:${playerId}`

export function restartOf(players: readonly Pick<PublicPlayer, "id" | "left">[], present: readonly string[], votes: readonly string[]): RestartVote {
  const still = players.filter((player) => !player.left).map(({ id }) => id)
  const without = still.filter((id) => votes.includes(withoutVote(id)) && !present.includes(id) && !votes.includes(id))
  const seated = still.filter((id) => !without.includes(id))
  const agreed = seated.filter((id) => votes.includes(id))
  const waiting = seated.filter((id) => present.includes(id) && !votes.includes(id))
  return { agreed, waiting, without, complete: waiting.length === 0 && agreed.length * 2 > seated.length }
}

/** Whether a vote to start the game again is open at a table in play */
export const restartOpen = (game: Pick<PublicGame, "status" | "players" | "present" | "replay">): boolean => game.status === "playing" && restartOf(game.players, game.present, game.replay).agreed.length > 0

/**
 * Whether the vote that `before` showed was called off, rather than won: the table was in play and still is, nobody asks any more, and its clock did not move (`updatedAt`: votes leave it as it is, a new game and a move do not).
 */
export const restartCalledOff = (before: Pick<PublicGame, "status" | "players" | "present" | "replay" | "updatedAt">, now: Pick<PublicGame, "status" | "players" | "present" | "replay" | "updatedAt">): boolean =>
  restartOpen(before) && now.status === "playing" && !restartOpen(now) && before.updatedAt === now.updatedAt
