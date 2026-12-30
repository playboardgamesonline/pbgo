import type { GameLength, OptionDefinitions, OptionValues } from "@pbgo/engine-kit"

/** The key of the one aid: a Guard cannot name a value whose every copy lies face up on the table already. A helper of the lobby switches it under the same key (in Love Letter's game of the platform's Sanity project). */
export const GUESS_HINTS = "guess-hints"

/**
 * The options of a table: the standard game as the booklet has it, for 2 to 6 players (the classic version, p. 14, is out of scope), and one aid, `guess-hints`: when a Guard names a value, the values whose every copy has been played already, and so cannot be in a hand, are greyed and
 * cannot be named (the owner's call, 2026-12-05). On by default; a table with no helper (a ranked one) plays without it, and then every value but the Guard can be named, as at a real table. The rules are the same either way: the aid only hides a guess that is sure to miss.
 */
export const OPTIONS: OptionDefinitions = {
  [GUESS_HINTS]: { type: "boolean", defaultValue: true },
}

/** Whether the table greys the values that cannot be in a hand when a Guard names one: the option, on unless a table switched it off. */
export function guessHintsOn(options: OptionValues): boolean {
  return options[GUESS_HINTS] !== false
}

/** The favor tokens that win the game, by number of players: 6, 5, 4, 3 and 3 for 2 to 6 players (rulebook, p. 7). The rules fix them; no option moves them. */
const TOKENS_TO_WIN: Readonly<Record<number, number>> = { 2: 6, 3: 5, 4: 4, 5: 3, 6: 3 }

/** How many favor tokens a player needs to win a game of `players`. A table the game does not seat is a bug of the game: `setup` refuses it first. */
export function tokensToWin(players: number): number {
  const tokens = Object.hasOwn(TOKENS_TO_WIN, players) ? TOKENS_TO_WIN[players] : undefined
  if (tokens === undefined) throw new RangeError(`There is no game of ${players} players: the booklet has 2 to 6`)
  return tokens
}

/** The favor tokens that win the game: the booklet's (`tokensToWin`), and about half of them at a fast table: 3 for two or three players, 2 for more. */
export function goalFor(length: GameLength, players: number): number {
  if (length !== "short") return tokensToWin(players)
  return players <= 3 ? 3 : 2
}
