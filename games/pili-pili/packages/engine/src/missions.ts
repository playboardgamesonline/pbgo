/**
 * The 36 Mission cards of the box (rules spec, Standard missions and Expert missions; booklet pp. 14–19), as data. A card listed twice in the spec is two cards of the deck with different deal counts, so
 * each has an entry of its own.
 *
 * The keys are a contract, like the faces of the cards: what a view says, what the owner's art files are named after and what the texts of the game name. Append only, never rename. The state holds a mission
 * as its index in `MISSION_KEYS`.
 */

/** Which way a card goes when it is passed: to the next player clockwise (`cw`, the player on the left: the seat after) or counter-clockwise (`ccw`, the seat before), reading "The direction of the arrows". */
export type Direction = "cw" | "ccw"

/** What a mission does, by the name the code gives it. */
export type MissionKind =
  | "pass"
  | "pass-hand"
  | "no-bet"
  | "forehead"
  | "one-more"
  | "face-up"
  | "bet-kept"
  | "together"
  | "reversed"
  | "three-seconds"
  | "first-last"
  | "blind"
  | "no-copy"
  | "partner"
  | "high-low"
  | "hot"
  | "swap"

/**
 * One Mission card: what it does (`kind`), the cards dealt to each player (`deal`, the number in its corner), whether it is an Expert one (the red card symbol), and the parameters some kinds have: the cards
 * passed and their direction, the bet no player may make, the six hot numbers.
 */
export type Mission =
  | { kind: "pass"; deal: number; expert: false; count: number; direction: Direction }
  | { kind: "pass-hand"; deal: number; expert: false; direction: Direction }
  | { kind: "no-bet"; deal: number; expert: false; forbidden: number }
  | { kind: "hot"; deal: number; expert: true; numbers: readonly number[] }
  | { kind: Exclude<MissionKind, "pass" | "pass-hand" | "no-bet" | "hot">; deal: number; expert: boolean }

const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i)

/** Every Mission card, by key: the 18 standard ones (pp. 14–16), then the 18 Expert ones (pp. 17–19). */
export const MISSIONS = {
  // Standard
  "pass-1-cw-3": { kind: "pass", deal: 3, expert: false, count: 1, direction: "cw" },
  "pass-2-ccw-4": { kind: "pass", deal: 4, expert: false, count: 2, direction: "ccw" },
  "pass-2-cw-6": { kind: "pass", deal: 6, expert: false, count: 2, direction: "cw" },
  "pass-3-cw-5": { kind: "pass", deal: 5, expert: false, count: 3, direction: "cw" },
  "pass-3-ccw-7": { kind: "pass", deal: 7, expert: false, count: 3, direction: "ccw" },
  "pass-hand-cw-5": { kind: "pass-hand", deal: 5, expert: false, direction: "cw" },
  "pass-hand-ccw-3": { kind: "pass-hand", deal: 3, expert: false, direction: "ccw" },
  "no-bet-1": { kind: "no-bet", deal: 5, expert: false, forbidden: 1 },
  "no-bet-0": { kind: "no-bet", deal: 4, expert: false, forbidden: 0 },
  "forehead-2": { kind: "forehead", deal: 2, expert: false },
  "forehead-1": { kind: "forehead", deal: 1, expert: false },
  "one-more-2": { kind: "one-more", deal: 2, expert: false },
  "face-up-6": { kind: "face-up", deal: 6, expert: false },
  "face-up-4": { kind: "face-up", deal: 4, expert: false },
  "bet-kept-6": { kind: "bet-kept", deal: 6, expert: false },
  "bet-kept-3": { kind: "bet-kept", deal: 3, expert: false },
  "together-6": { kind: "together", deal: 6, expert: false },
  "together-4": { kind: "together", deal: 4, expert: false },
  // Expert
  "reversed-6": { kind: "reversed", deal: 6, expert: true },
  "three-seconds-6": { kind: "three-seconds", deal: 6, expert: true },
  "three-seconds-5": { kind: "three-seconds", deal: 5, expert: true },
  "first-last-4": { kind: "first-last", deal: 4, expert: true },
  "first-last-6": { kind: "first-last", deal: 6, expert: true },
  "blind-3": { kind: "blind", deal: 3, expert: true },
  "blind-5": { kind: "blind", deal: 5, expert: true },
  "no-copy-4": { kind: "no-copy", deal: 4, expert: true },
  "no-copy-6": { kind: "no-copy", deal: 6, expert: true },
  "partner-5": { kind: "partner", deal: 5, expert: true },
  "partner-3": { kind: "partner", deal: 3, expert: true },
  "high-low-7": { kind: "high-low", deal: 7, expert: true },
  "high-low-5": { kind: "high-low", deal: 5, expert: true },
  "hot-33-38": { kind: "hot", deal: 6, expert: true, numbers: range(33, 38) },
  "hot-3-8": { kind: "hot", deal: 5, expert: true, numbers: range(3, 8) },
  "hot-47-52": { kind: "hot", deal: 7, expert: true, numbers: range(47, 52) },
  "swap-7": { kind: "swap", deal: 7, expert: true },
  "swap-5": { kind: "swap", deal: 5, expert: true },
} as const satisfies Record<string, Mission>

export type MissionKey = keyof typeof MISSIONS

/** The keys of the Mission cards, in the order of `MISSIONS`: a mission of the state is its index here. */
export const MISSION_KEYS = Object.keys(MISSIONS) as MissionKey[]

/** The Mission card at `index` of `MISSION_KEYS`. */
export function missionAt(index: number): { key: MissionKey; mission: Mission } {
  const key = MISSION_KEYS[index]
  if (key === undefined) throw new RangeError(`No Mission card at ${index}`)
  return { key, mission: MISSIONS[key] }
}

/** The cards dealt to each player in a round with no mission (the first game of the booklet, p. 4). */
export const PLAIN_DEAL = 5

/** How long a player may look at their hand when the round starts: Three seconds (p. 17) and Blind (p. 18), in seconds. */
export const LOOK_SECONDS: Partial<Record<MissionKind, number>> = { "three-seconds": 3, blind: 5 }
