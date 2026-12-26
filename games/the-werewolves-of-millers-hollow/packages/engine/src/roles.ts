import type { OptionValues } from "@pbgo/engine-kit"

/**
 * The characters, as the keys of the catalogue: a card is an index of the deck of the game, and what it shows is one of these. The base game's first (p. 3), then New Moon's, Characters' and The Village's (rules
 * spec of the expansions, "Components"). The Sheriff is not here: it is an office the village elects, not a card that is dealt (p. 8). New keys go at the end: a card is stored as an index of this list.
 */
export const ROLE_KEYS = [
  "werewolf",
  "villager",
  "seer",
  "hunter",
  "witch",
  "cupid",
  "littleGirl",
  "thief",
  // New Moon
  "villageIdiot",
  "elder",
  "scapegoat",
  "defender",
  "piper",
  // Characters
  "trustedVillager",
  "sister",
  "brother",
  "angel",
  "judge",
  "knight",
  "actor",
  "servant",
  "fox",
  "bearTamer",
  "manipulator",
  "wildChild",
  "wolfHound",
  "whiteWerewolf",
  "bigBadWolf",
  "cursedWolfFather",
  // The Village
  "pyromaniac",
  "raven",
] as const
export type RoleKey = (typeof ROLE_KEYS)[number]

/** The cards of the Werewolves' side: a simple Werewolf and the three who are more (Characters pp. 19–20). The Barber's razor knows these, and these only (The Village p. 11). */
export const WOLF_ROLES = ["werewolf", "whiteWerewolf", "bigBadWolf", "cursedWolfFather"] as const satisfies readonly RoleKey[]
export const isWolfRole = (role: RoleKey): boolean => (WOLF_ROLES as readonly RoleKey[]).includes(role)

/**
 * The characters a table may play with, one switch each (readings "Which characters a table plays with" and "Which characters fit 12 seats"), with the number of cards each one is: the base game's on by default,
 * the expansions' off. The Two Sisters are two cards and the Three Brothers three (Characters pp. 5–6).
 */
export const CHARACTERS = [
  { key: "thief", role: "thief", count: 1, base: true },
  { key: "cupid", role: "cupid", count: 1, base: true },
  { key: "littleGirl", role: "littleGirl", count: 1, base: true },
  { key: "witch", role: "witch", count: 1, base: true },
  { key: "hunter", role: "hunter", count: 1, base: true },
  { key: "villageIdiot", role: "villageIdiot", count: 1, base: false },
  { key: "elder", role: "elder", count: 1, base: false },
  { key: "scapegoat", role: "scapegoat", count: 1, base: false },
  { key: "defender", role: "defender", count: 1, base: false },
  { key: "piper", role: "piper", count: 1, base: false },
  { key: "trustedVillager", role: "trustedVillager", count: 1, base: false },
  { key: "sisters", role: "sister", count: 2, base: false },
  { key: "brothers", role: "brother", count: 3, base: false },
  { key: "angel", role: "angel", count: 1, base: false },
  { key: "judge", role: "judge", count: 1, base: false },
  { key: "knight", role: "knight", count: 1, base: false },
  { key: "actor", role: "actor", count: 1, base: false },
  { key: "servant", role: "servant", count: 1, base: false },
  { key: "fox", role: "fox", count: 1, base: false },
  { key: "bearTamer", role: "bearTamer", count: 1, base: false },
  { key: "manipulator", role: "manipulator", count: 1, base: false },
  { key: "wildChild", role: "wildChild", count: 1, base: false },
  { key: "wolfHound", role: "wolfHound", count: 1, base: false },
  { key: "whiteWerewolf", role: "whiteWerewolf", count: 1, base: false },
  { key: "bigBadWolf", role: "bigBadWolf", count: 1, base: false },
  { key: "cursedWolfFather", role: "cursedWolfFather", count: 1, base: false },
  { key: "pyromaniac", role: "pyromaniac", count: 1, base: false },
  { key: "raven", role: "raven", count: 1, base: false },
] as const satisfies readonly { key: string; role: RoleKey; count: number; base: boolean }[]
export type Special = (typeof CHARACTERS)[number]["key"]
export const SPECIALS: readonly Special[] = CHARACTERS.map((character) => character.key)

/** The characters that need the buildings of The Village (The Village pp. 16–17: "you must play with the buildings"). */
export const NEEDS_VILLAGE: readonly Special[] = ["pyromaniac", "raven"]

/**
 * The characters the Actor may be offered, a power that a night and a day can hold (reading "The Actor's three cards"): never a Werewolf, and none whose power is the first night's or the whole game's.
 */
export const ACTOR_ROLES = ["seer", "fox", "defender", "hunter", "bearTamer", "littleGirl", "knight", "raven"] as const satisfies readonly RoleKey[]

/**
 * New Moon's variants a table may play with, each a table option, off by default (reading "Which variants of New Moon"): "It surely isn't him!" (`chain`, p. 9), the Writing on the Wall (`wall`, p. 10) and
 * Lycanthropic Trance (`trance`, p. 20).
 */
export const VARIANTS = ["chain", "wall", "trance", "harvest"] as const
export type Variant = (typeof VARIANTS)[number]
export const variantsOf = (options: OptionValues): Variant[] => VARIANTS.filter((key) => options[key] === true)

/** Double You (New Moon p. 11): the characters each player shows or holds, a Simple Villager for every other seat, and the cards that say the side. */
export const DOUBLE_ROLES = ["seer", "hunter", "witch", "cupid", "defender", "elder", "scapegoat"] as const satisfies readonly RoleKey[]
export const DOUBLE_SPECIALS: readonly Special[] = ["cupid", "witch", "hunter", "elder", "scapegoat", "defender"]
/** How a table plays Double You: not at all, the small complication (a character shown and a side hidden) or the great one (two cards hidden). */
export type Double = "off" | "small" | "great"
export const doubleOf = (options: OptionValues): Double => (options.double === "small" || options.double === "great" ? options.double : "off")

/**
 * The two decks of Double You: one character card per player (the seven of the variant, then Simple Villagers; the second copy of the base game that a table of more than 9 needs gives Simple Villagers here), and
 * one side card per player, the Werewolves of the chart and Simple Villagers.
 */
export function doubleDecks(players: number): { faces: RoleKey[]; sides: RoleKey[] } {
  const faces: RoleKey[] = [...DOUBLE_ROLES, ...Array<RoleKey>(Math.max(0, players - DOUBLE_ROLES.length)).fill("villager")].slice(0, players)
  const wolves = wolvesFor(players)
  return { faces, sides: [...Array<RoleKey>(wolves).fill("werewolf"), ...Array<RoleKey>(players - wolves).fill("villager")] }
}

/** The two sides (p. 3); a pair of lovers of the two sides plays on its own (p. 6). */
export type Side = "werewolves" | "villagers"

/** Who won: a side, a pair of lovers of the two sides, a loner (Characters pp. 7, 19; New Moon p. 28), or nobody when nobody is left (reading "Nobody left"). */
export type Winner = Side | "lovers" | "angel" | "piper" | "whiteWerewolf" | "nobody"

/** The number of Werewolves at a table of `players` (the chart, p. 10). */
export function wolvesFor(players: number): number {
  if (players >= 18) return 4
  return players >= 12 ? 3 : 2
}

/** The special characters the table plays with. A character of The Village is played only with the buildings. */
export const specialsOf = (options: OptionValues): Special[] =>
  CHARACTERS.flatMap((character) => (options[character.key] === true && (!NEEDS_VILLAGE.includes(character.key) || options.village === true) ? [character.key] : []))

const characterOf = (key: Special) => CHARACTERS.find((character) => character.key === key)!

/** The Werewolves of a table: the chart's, or more when the table plays with more characters of the Werewolves' side than the chart has places (reading "Which characters fit 12 seats"). */
export function wolfCount(players: number, options: OptionValues): number {
  if (doubleOf(options) !== "off") return wolvesFor(players)
  const wolves = specialsOf(options).filter((key) => isWolfRole(characterOf(key).role)).length
  return Math.max(wolvesFor(players), wolves)
}

/**
 * The special characters dealt at a table of `players`: those the table plays with, as long as there are seats for them. When the mix holds more cards than seats (reading "Which characters fit 12 seats"),
 * the base game's characters, on by default, give their places first, from the last one of the list: what the host turned on in an expansion is played.
 */
export function dealtSpecials(players: number, options: OptionValues): Special[] {
  // Double You plays its own characters, whatever the host switched on (New Moon p. 11)
  if (doubleOf(options) !== "off") return [...DOUBLE_SPECIALS]
  const on = specialsOf(options)
  const wolves = wolfCount(players, options)
  let room = players - wolves - 1
  const kept = new Set<Special>()
  const byPriority = [...on.filter((key) => !characterOf(key).base), ...on.filter((key) => characterOf(key).base)]
  for (const key of byPriority) {
    const character = characterOf(key)
    const cost = isWolfRole(character.role) ? 0 : character.count
    if (cost <= room) {
      kept.add(key)
      room -= cost
    }
  }
  return on.filter((key) => kept.has(key))
}

/**
 * The deck of a table: the Werewolves of the chart (the characters of their side taking the places of simple Werewolves), the Seer, the other special characters dealt, Simple Villagers up to one card per
 * player, two more Simple Villagers with the Thief (pp. 9–10). The Actor's three cards are not in it (`actorCards`).
 */
export function deckFor(players: number, options: OptionValues): RoleKey[] {
  const specials = dealtSpecials(players, options).map(characterOf)
  const wolfSpecials = specials.filter((character) => isWolfRole(character.role))
  const others = specials.filter((character) => !isWolfRole(character.role))
  const wolves = wolfCount(players, options)
  const cards: RoleKey[] = [...wolfSpecials.map((character) => character.role), ...Array<RoleKey>(wolves - wolfSpecials.length).fill("werewolf"), "seer"]
  for (const character of others) cards.push(...Array<RoleKey>(character.count).fill(character.role))
  const thief = specials.some((character) => character.key === "thief")
  return [...cards, ...Array<RoleKey>(players - cards.length + (thief ? 2 : 0)).fill("villager")]
}

/** The Actor's three cards: the characters they may be offered that nobody was dealt first, then the others (reading "The Actor's three cards"), drawn by `pick`. */
export function actorCards(deck: readonly RoleKey[], options: OptionValues, pick: (from: readonly RoleKey[]) => RoleKey): RoleKey[] {
  const offered = ACTOR_ROLES.filter((role) => role !== "raven" || options.village === true)
  const free = offered.filter((role) => !deck.includes(role))
  const cards: RoleKey[] = []
  for (const pool of [free, offered]) {
    while (cards.length < 3) {
      const left = pool.filter((role) => !cards.includes(role))
      if (left.length === 0) break
      cards.push(pick(left))
    }
  }
  return cards
}
