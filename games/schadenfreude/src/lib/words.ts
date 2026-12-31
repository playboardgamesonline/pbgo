import type { Suit } from "@schadenfreude/engine"
import { missing } from "@pbgo/core/lib/missing"

/** The words of the board: the fields of the "Board" tab of `texts` in the game's Sanity project, which holds them in every language. The seed's test keeps this list equal to the Studio's and to the seed's */
export const WORD_KEYS = [
  "momentCancelled",
  "start",
  "goal",
  "roundNumber",
  "led",
  "playPrompt",
  "followPrompt",
  "playHere",
  "pick",
  "named",
  "jester",
  "total",
  "out",
  "plays",
  "takes",
  "cancels",
  "scores",
  "overTheTop",
  "nobody",
  "aid",
  "dagger",
  "potion",
  "axe",
  "helm",
] as const

export type Words = Record<(typeof WORD_KEYS)[number], string>

/** What the board reads when Sanity cannot be: each word says that it is missing */
export const MISSING_WORDS = Object.fromEntries(WORD_KEYS.map((key) => [key, missing(key)])) as Words

/** A text with its `{name}` holes filled */
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (hole, name: string) => (name in values ? String(values[name]) : hole))

/** A number as the table writes it: a real minus */
export const figure = (value: number) => String(value).replace("-", "−")

/** Points with their sign, for what a round gives */
export const signed = (points: number) => (points > 0 ? `+${points}` : figure(points))

/** What a card is called: "7 of axes", "Jester 10" */
export const nameOf = (card: { suit: Suit | null; value: number }, words: Words) => (card.suit === null ? fill(words.jester, { value: card.value }) : fill(words.named, { value: figure(card.value), suit: words[card.suit] }))
