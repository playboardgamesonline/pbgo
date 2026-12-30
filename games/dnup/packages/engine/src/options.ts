import type { GameLength, OptionDefinitions } from "@pbgo/engine-kit"

/**
 * The options of a table: none. What wins is the rules' (p. 2), and the rulebook names no variant, so the lobby has nothing to set (the plan, "Options and
 * aids", in the game's CLAUDE.md).
 */
export const OPTIONS: OptionDefinitions = {}

/** The letter tokens that win the game at three to five players: 4 or more (p. 2). */
export const TOKENS_TO_WIN = 4

/** The rounds that win the game at two players (p. 2). */
export const ROUNDS_TO_WIN = 2

/** The letter tokens the first player to play the last cards from their hand wins in a round, and the second (p. 2). */
export const FIRST_TOKENS = 2
export const SECOND_TOKENS = 1

/** What wins the game at a table of `players`: 2 rounds at two players, 4 letter tokens at three to five (p. 2). */
export function targetOf(players: number): number {
  return players === 2 ? ROUNDS_TO_WIN : TOKENS_TO_WIN
}

/** What wins the game: the rules' (`targetOf`), and at a fast table one round at two players, 3 letter tokens at three to five. */
export function goalFor(length: GameLength, players: number): number {
  if (length !== "short") return targetOf(players)
  return players === 2 ? 1 : 3
}
