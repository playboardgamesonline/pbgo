import { type Category, CATEGORIES } from "./types"

/** The upper part of the sheet reaches this total: it is worth `UPPER_BONUS` more */
export const UPPER_TARGET = 63
export const UPPER_BONUS = 35
export const FULL_HOUSE = 25
export const SMALL_STRAIGHT = 30
export const LARGE_STRAIGHT = 40
export const YAMS = 50
export const EXTRA_YAMS = 100

const UPPER: Partial<Record<Category, number>> = { ones: 1, twos: 2, threes: 3, fours: 4, fives: 5, sixes: 6 }

const counts = (dice: readonly number[]) => [1, 2, 3, 4, 5, 6].map((face) => dice.filter((die) => die === face).length)
const sum = (dice: readonly number[]) => dice.reduce((a, b) => a + b, 0)
const run = (dice: readonly number[], length: number) => {
  const faces = new Set(dice)
  for (let start = 1; start + length - 1 <= 6; start++) if (Array.from({ length }, (_, k) => start + k).every((face) => faces.has(face))) return true
  return false
}

export const isYams = (dice: readonly number[]) => dice.length > 0 && counts(dice).includes(dice.length)

/** What a box scores for five dice: the sum of the dice of its face for the upper part; the sum of every die for three or four of a kind and the chance; a fixed score for the full house, the straights and the Yam's; 0 when the dice do not make it */
export function scoreOf(category: Category, dice: readonly number[]): number {
  const face = UPPER[category]
  if (face !== undefined) return dice.filter((die) => die === face).length * face
  const c = counts(dice)
  switch (category) {
    case "threeKind":
      return c.some((n) => n >= 3) ? sum(dice) : 0
    case "fourKind":
      return c.some((n) => n >= 4) ? sum(dice) : 0
    case "fullHouse":
      return c.includes(3) && c.includes(2) ? FULL_HOUSE : 0
    case "smallStraight":
      return run(dice, 4) ? SMALL_STRAIGHT : 0
    case "largeStraight":
      return run(dice, 5) ? LARGE_STRAIGHT : 0
    case "yams":
      return isYams(dice) ? YAMS : 0
    case "chance":
      return sum(dice)
    default:
      return 0
  }
}

export const isCategory = (value: unknown): value is Category => typeof value === "string" && (CATEGORIES as readonly string[]).includes(value)

/** The total of the upper part, its bonus, and the total of the sheet */
export function totalsOf(scores: readonly (number | null)[], extra: number): { upper: number; bonus: number; total: number } {
  const upper = scores.slice(0, 6).reduce<number>((a, b) => a + (b ?? 0), 0)
  const lower = scores.slice(6).reduce<number>((a, b) => a + (b ?? 0), 0)
  const bonus = upper >= UPPER_TARGET ? UPPER_BONUS : 0
  return { upper, bonus, total: upper + bonus + lower + extra }
}
