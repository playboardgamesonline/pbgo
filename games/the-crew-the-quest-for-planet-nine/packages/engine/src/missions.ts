import type { Token } from "./catalogue"

/**
 * The 50 missions of the logbook, as the rules spec reads them from the fan-made mission sheet v1c (spec, "The 50 missions" and its open points). Data only: the rules that read it are in the other files.
 */

/** How the task cards are given out: taken in turn (pp. 8–9), the commander's decision (pp. 17–18) or the commander's distribution (p. 18). */
export type TaskDeal = "take" | "decision" | "distribution"

/** A goal a mission with no task card is completed by (open point "won with a card"): tricks won with a color 1, one or two; a trick won by each rocket, in any order or in the order 1 to 4. */
export type Goal = "one-one" | "two-ones" | "rockets" | "rockets-in-order"

/** What the member the commander picks after a round of answers must do (missions 5, 33, 41): win no trick, exactly one not with a rocket, the first and the last and no other, neither with a rocket. */
export type NamedRule = "no-trick" | "one-trick" | "first-and-last"

export type Mission = {
  number: number
  /** The task cards drawn (p. 8); 0 in a mission with none. */
  tasks: number
  /** The task tokens, in the order they are laid on the first task cards (p. 15). */
  tokens: readonly Token[]
  deal: TaskDeal
  /** A golden border around the number: at five players one task may be handed over (pp. 18–19). */
  gold: boolean
  /** The dead zone symbol: a communication puts no token on the card (p. 17). */
  deadZone: boolean
  /** The first trick the crew may communicate before: 1, or the number of the disruption symbol (p. 17). */
  radioFrom: number
  goal: Goal | null
  /** The answers of the round before the commander's pick: well or ill in mission 5, yes or no elsewhere (open point "missions 5, 33 and 41"). */
  named: NamedRule | null
  /** Mission 11: the commander names a member who does not communicate in the attempt. */
  silence: boolean
  /** Mission 12: right after the first trick every member draws a random card from the member on their right. */
  draws: boolean
  /** Missions 16 and 17: a trick won by a 9 loses the attempt. */
  noNine: boolean
  /** Missions 23 and 40: before the tasks are taken the commander may swap two tokens (23) or shift one onto a task card with none (40). */
  tokenMove: "swap" | "shift" | null
  /** Missions 29 and 34: no member is ever two tricks ahead of another. */
  balance: boolean
  /** Mission 34: the commander wins the first and the last trick. */
  commanderFirstLast: boolean
  /** Mission 46: the member on the left of the holder of the pink 9 wins every trick that holds a pink card. */
  pinkNine: boolean
  /** Mission 48: the Ω task is fulfilled in the last trick. */
  omegaLast: boolean
  /** Mission 50: one member wins the first four tricks and no other, another the last and no other, the tricks between go to neither. */
  roles: boolean
}

const NUMBERS = (count: number): Token[] => (["number-1", "number-2", "number-3", "number-4", "number-5"] as const).slice(0, count)
const ARROWS = (count: number): Token[] => (["arrow-1", "arrow-2", "arrow-3", "arrow-4"] as const).slice(0, count)

/** A mission of `tasks` task cards taken in turn, with nothing else: what a row of the table adds is given in `rest`. */
function mission(number: number, tasks: number, rest: Partial<Omit<Mission, "number" | "tasks">> = {}): Mission {
  return {
    number,
    tasks,
    tokens: [],
    deal: "take",
    gold: false,
    deadZone: false,
    radioFrom: 1,
    goal: null,
    named: null,
    silence: false,
    draws: false,
    noNine: false,
    tokenMove: null,
    balance: false,
    commanderFirstLast: false,
    pinkNine: false,
    omegaLast: false,
    roles: false,
    ...rest,
  }
}

/** The table of the spec ("The 50 missions"), row by row. */
export const MISSIONS: readonly Mission[] = [
  mission(1, 1),
  mission(2, 2),
  mission(3, 2, { tokens: NUMBERS(2) }),
  mission(4, 3),
  mission(5, 0, { named: "no-trick" }),
  mission(6, 3, { tokens: ARROWS(2), deadZone: true }),
  mission(7, 3, { tokens: ["omega"] }),
  mission(8, 3, { tokens: NUMBERS(3) }),
  mission(9, 0, { goal: "one-one" }),
  mission(10, 4),
  mission(11, 4, { tokens: NUMBERS(1), silence: true }),
  mission(12, 4, { tokens: ["omega"], draws: true }),
  mission(13, 0, { goal: "rockets" }),
  mission(14, 4, { tokens: ARROWS(3), deadZone: true }),
  mission(15, 4, { tokens: NUMBERS(4) }),
  mission(16, 0, { noNine: true }),
  mission(17, 2, { noNine: true }),
  mission(18, 5, { radioFrom: 2 }),
  mission(19, 5, { tokens: NUMBERS(1), radioFrom: 3 }),
  mission(20, 2, { deal: "decision" }),
  mission(21, 5, { tokens: NUMBERS(2), deadZone: true }),
  mission(22, 5, { tokens: ARROWS(4) }),
  mission(23, 5, { tokens: NUMBERS(5), tokenMove: "swap" }),
  mission(24, 6, { deal: "distribution" }),
  mission(25, 6, { tokens: ARROWS(2), gold: true, deadZone: true }),
  mission(26, 0, { goal: "two-ones" }),
  mission(27, 3, { deal: "decision", gold: true }),
  mission(28, 6, { tokens: ["number-1", "omega"], gold: true, radioFrom: 3 }),
  mission(29, 0, { deadZone: true, balance: true }),
  mission(30, 6, { tokens: ARROWS(3), gold: true, radioFrom: 2 }),
  mission(31, 6, { tokens: NUMBERS(3), gold: true }),
  mission(32, 7, { deal: "distribution", gold: true }),
  mission(33, 0, { named: "one-trick" }),
  mission(34, 0, { balance: true, commanderFirstLast: true }),
  mission(35, 7, { tokens: ARROWS(3), gold: true }),
  mission(36, 7, { tokens: NUMBERS(2), deal: "distribution", gold: true }),
  mission(37, 4, { deal: "decision", gold: true }),
  mission(38, 8, { gold: true, radioFrom: 3 }),
  mission(39, 8, { tokens: ARROWS(3), gold: true, deadZone: true }),
  mission(40, 8, { tokens: NUMBERS(3), gold: true, tokenMove: "shift" }),
  mission(41, 0, { named: "first-and-last" }),
  mission(42, 9, { gold: true }),
  mission(43, 9, { deal: "distribution", gold: true }),
  mission(44, 0, { goal: "rockets-in-order" }),
  mission(45, 9, { tokens: ARROWS(3), gold: true }),
  mission(46, 0, { pinkNine: true }),
  mission(47, 10, { gold: true }),
  mission(48, 3, { tokens: ["omega"], gold: true, omegaLast: true }),
  mission(49, 10, { tokens: ARROWS(3), gold: true }),
  mission(50, 0, { roles: true }),
]

/** The first and the last mission of the logbook. */
export const FIRST_MISSION = 1
export const LAST_MISSION = MISSIONS.length

/** The mission of that number. A number outside the logbook is a bug: the option is normalized to 1–50 before it gets here. */
export function missionOf(number: number): Mission {
  const found = MISSIONS[number - 1]
  if (!found || found.number !== number) throw new RangeError(`No mission ${number} in the logbook`)
  return found
}

/**
 * A mission of limits or roles only (open point "when an attempt ends"): no task and no goal, so it is completed when its last trick is played with its rules kept (missions 5, 16, 29, 33, 34, 41, 46, 50).
 */
export const isLimitMission = (m: Mission): boolean => m.tasks === 0 && m.goal === null

/** At five players, the crew may hand a task over in this mission (pp. 18–19). */
export const allowsHandover = (m: Mission, players: number): boolean => players === 5 && m.gold && m.tasks > 0
