// Plain data, no Sanity import: read by the schema, by the seed script (games/pili-pili/content) and by its tests. `content/parity/engine.test.ts` keeps these lists equal to the engine's.

/** The highest number printed on a card (p. 4). */
export const TOP_NUMBER = 55

/**
 * Every face of the deck, as the engine's catalogue keys it: the 55 numbered cards, `n-1` to `n-55`, then the Joker, `joker`. The same key in Sanity, in the art and in the engine: append only, never rename. A
 * numbered card is named by its number, so it has no name to translate; the Joker's name is the `joker` word of the board (`texts`).
 */
export type CardKey = `n-${number}` | "joker"
export const CARD_KEYS: readonly CardKey[] = [...Array.from({ length: TOP_NUMBER }, (_, i): CardKey => `n-${i + 1}`), "joker"]

/** What the Studio lists a card under: its number, or "Joker". */
export const CARDS: { title: string; value: string }[] = CARD_KEYS.map((key) => ({ title: key === "joker" ? "Joker" : key.slice(2), value: key }))

/**
 * The 36 Mission cards (pp. 14–19), as the engine's `MISSIONS` keys them, in its order: the 18 standard ones, then the 18 Expert ones. A card that comes twice with another deal count is two cards with a key
 * each. The same key in Sanity, in the art and in the engine: append only, never rename. The title is how the Studio lists a card: what it does, then the cards dealt; what it does is the engine's.
 */
export const MISSIONS = [
  { value: "pass-1-cw-3", title: "Pass one card, clockwise · 3 cards" },
  { value: "pass-2-ccw-4", title: "Pass two cards, counter-clockwise · 4 cards" },
  { value: "pass-2-cw-6", title: "Pass two cards, clockwise · 6 cards" },
  { value: "pass-3-cw-5", title: "Pass three cards, clockwise · 5 cards" },
  { value: "pass-3-ccw-7", title: "Pass three cards, counter-clockwise · 7 cards" },
  { value: "pass-hand-cw-5", title: "Pass the hand, clockwise · 5 cards" },
  { value: "pass-hand-ccw-3", title: "Pass the hand, counter-clockwise · 3 cards" },
  { value: "no-bet-1", title: "No bet of 1 · 5 cards" },
  { value: "no-bet-0", title: "No bet of 0 · 4 cards" },
  { value: "forehead-2", title: "Forehead · 2 cards" },
  { value: "forehead-1", title: "Forehead · 1 card" },
  { value: "one-more-2", title: "One more card · 2+1 cards" },
  { value: "face-up-6", title: "Cards face up · 6 cards" },
  { value: "face-up-4", title: "Cards face up · 4 cards" },
  { value: "bet-kept-6", title: "Bet kept, Pilis back · 6 cards" },
  { value: "bet-kept-3", title: "Bet kept, Pilis back · 3 cards" },
  { value: "together-6", title: "Together · 6 cards" },
  { value: "together-4", title: "Together · 4 cards" },
  { value: "reversed-6", title: "Expert · Reversed · 6 cards" },
  { value: "three-seconds-6", title: "Expert · Three seconds · 6 cards" },
  { value: "three-seconds-5", title: "Expert · Three seconds · 5 cards" },
  { value: "first-last-4", title: "Expert · First and last · 4 cards" },
  { value: "first-last-6", title: "Expert · First and last · 6 cards" },
  { value: "blind-3", title: "Expert · Blind · 3 cards" },
  { value: "blind-5", title: "Expert · Blind · 5 cards" },
  { value: "no-copy-4", title: "Expert · No copy · 4 cards" },
  { value: "no-copy-6", title: "Expert · No copy · 6 cards" },
  { value: "partner-5", title: "Expert · Partner · 5 cards" },
  { value: "partner-3", title: "Expert · Partner · 3 cards" },
  { value: "high-low-7", title: "Expert · Highest or lowest · 7 cards" },
  { value: "high-low-5", title: "Expert · Highest or lowest · 5 cards" },
  { value: "hot-33-38", title: "Expert · Hot numbers 33 to 38 · 6 cards" },
  { value: "hot-3-8", title: "Expert · Hot numbers 3 to 8 · 5 cards" },
  { value: "hot-47-52", title: "Expert · Hot numbers 47 to 52 · 7 cards" },
  { value: "swap-7", title: "Expert · Swap · 7 cards" },
  { value: "swap-5", title: "Expert · Swap · 5 cards" },
] as const satisfies readonly { value: string; title: string }[]

export type MissionKey = (typeof MISSIONS)[number]["value"]

/** The keys of the Mission cards, in the engine's order. */
export const MISSION_KEYS: MissionKey[] = MISSIONS.map((mission) => mission.value)

export const titleOf = (choices: readonly { title: string; value: string }[], value: unknown) => choices.find((choice) => choice.value === value)?.title
