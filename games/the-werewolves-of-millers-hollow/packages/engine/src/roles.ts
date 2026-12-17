import type { OptionValues } from "@pbgo/engine-kit"

/**
 * The characters of the base game (p. 3), as the keys of the catalogue: a card is an index of the deck of the game, and what it shows is one of these. The Sheriff is not here: it is an office the village elects,
 * not a card that is dealt (p. 8).
 */
export const ROLE_KEYS = ["werewolf", "villager", "seer", "hunter", "witch", "cupid", "littleGirl", "thief"] as const
export type RoleKey = (typeof ROLE_KEYS)[number]

/** The special characters a table may play with, one switch each (reading "Which characters a table plays with"), in the order of the night. */
export const SPECIALS = ["thief", "cupid", "littleGirl", "witch", "hunter"] as const satisfies readonly RoleKey[]
export type Special = (typeof SPECIALS)[number]

/** The two sides (p. 3); a pair of lovers of the two sides plays on its own (p. 6). */
export type Side = "werewolves" | "villagers"

/** Who won: a side, a pair of lovers of the two sides, or nobody when nobody is left (reading "Nobody left"). */
export type Winner = Side | "lovers" | "nobody"

export const sideOf = (role: RoleKey): Side => (role === "werewolf" ? "werewolves" : "villagers")

/** The number of Werewolves at a table of `players` (the chart, p. 10). */
export function wolvesFor(players: number): number {
  if (players >= 18) return 4
  return players >= 12 ? 3 : 2
}

/** The special characters the table plays with, in the order of the night. */
export const specialsOf = (options: OptionValues): Special[] => SPECIALS.filter((key) => options[key] === true)

/**
 * The deck of a table: the Werewolves of the chart, the Seer, the special characters on, Simple Villagers up to one card per player, and two more Simple Villagers with the Thief (pp. 9–10). Every special character
 * and the Werewolves of the chart fit at 8 players: 2 + 1 + 5 = 8.
 */
export function deckFor(players: number, options: OptionValues): RoleKey[] {
  const specials = specialsOf(options)
  const wolves = wolvesFor(players)
  const villagers = players - wolves - 1 - specials.length + (specials.includes("thief") ? 2 : 0)
  if (villagers < 0) throw new RangeError(`${players} players cannot hold ${wolves} Werewolves, the Seer and ${specials.length} special characters`)
  return [...Array<RoleKey>(wolves).fill("werewolf"), "seer", ...specials, ...Array<RoleKey>(villagers).fill("villager")]
}
