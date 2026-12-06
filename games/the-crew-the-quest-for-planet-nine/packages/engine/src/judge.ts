import { type CardKey, type Token, isNumberToken, isRocket, rankOfToken, suitOf, valueOf } from "./catalogue"
import { type Mission, type NamedRule, isLimitMission } from "./missions"
import { keyOf, membersOf, missionOfState, tricksPerAttempt, winnerOf } from "./machine"
import type { LossReason, Outcome, Play, State } from "./types"

/**
 * The verdict of an attempt, worked out from the tricks won so far, one after the other: the first rule broken loses it at once (a task, the order of the tokens, the special rule of the mission), every
 * task fulfilled and every goal reached wins it at once, and the last trick settles the rest (p. 10, open point "when an attempt ends"). Nothing of it is stored: the state keeps the tricks as they were
 * played, and the members the special rules name.
 */

/** What the tricks judged so far gave: by member the tricks won, by task whether it is fulfilled, the tricks won with a color 1, the rockets that won a trick, in order. */
export type Ledger = { counts: number[]; done: boolean[]; ones: number; rockets: number[] }

/** A trick being judged: its number (from 1), its plays, the winning play, the faces of its cards and of the winning card, the tasks it fulfils, and the attempt's number of tricks. */
export type Judged = { number: number; plays: readonly Play[]; winner: Play; keys: CardKey[]; winning: CardKey; fulfilled: number[]; last: number }

/**
 * Whether the task with token `before` has to be fulfilled before the task with token `after` (pp. 14–16, open point "tasks with tokens won in the same trick"): the number tasks in the order of their
 * numbers and before every other task; the Ω task after every other; arrow k after the arrows below it. Two tasks with no token, or a task with no token and an arrow, have no order.
 */
export function comesBefore(before: Token | null, after: Token | null): boolean {
  if (before === after) return false
  if (after === "omega") return true
  if (before === "omega") return false
  if (isNumberToken(before)) return !isNumberToken(after) || rankOfToken(before!)! < rankOfToken(after!)!
  if (isNumberToken(after)) return false
  if (before === null || after === null) return false
  return before.startsWith("arrow-") && after.startsWith("arrow-") && rankOfToken(before)! < rankOfToken(after)!
}

/** The rule a trick breaks with its tasks: a task card won by another member than its owner (p. 10), then a task fulfilled while a task that comes before it is still open (p. 14). */
function taskLoss(s: State, ledger: Ledger, trick: Judged): LossReason | null {
  for (const task of trick.fulfilled) if (s.tasks[task]!.owner !== trick.winner.member) return "task"
  for (const task of trick.fulfilled) {
    const token = s.tasks[task]!.token
    const early = s.tasks.some((other, at) => at !== task && !ledger.done[at] && !trick.fulfilled.includes(at) && comesBefore(other.token, token))
    if (early) return "order"
  }
  return null
}

/** The tricks the first role of mission 50 wins (open point "the roles"). */
export const FIRST_ROLE_TRICKS = 4

/** Whether a trick breaks the rule of the member the commander picked (open point "missions 5, 33 and 41"): no trick; one trick, not with a rocket; the first and the last trick only, neither with a rocket. */
function breaksNamed(rule: NamedRule, named: number, ledger: Ledger, trick: Judged): boolean {
  const theirs = trick.winner.member === named
  const rocket = isRocket(trick.winning)
  switch (rule) {
    case "no-trick":
      return theirs
    case "one-trick":
      return theirs && (rocket || ledger.counts[named]! > 0)
    case "first-and-last":
      return trick.number === 1 || trick.number === trick.last ? !theirs || rocket : theirs
  }
}

/** Whether a trick breaks mission 50's roles (open point "the roles"): the first four tricks to `first` and no other, the last to `last` and no other, the tricks between to neither. */
function breaksRoles(first: number, last: number, trick: Judged): boolean {
  const { member } = trick.winner
  if (trick.number <= FIRST_ROLE_TRICKS) return member !== first
  if (trick.number === trick.last) return member !== last
  return member === first || member === last
}

/**
 * The special rule of the mission a trick breaks, or makes impossible to keep (the spec's open points, one each): mission 48's Ω task fulfilled before the last trick; a trick won by a 9 in missions 16
 * and 17; a rocket that wins out of the order 1 to 4 in mission 44; the commander's first and last tricks in mission 34; the tricks of the member the commander picked in missions 5, 33 and 41; a trick
 * with a pink card won by another member than the one on the left of the pink 9's holder in mission 46; mission 50's roles. A rule that names a member is not judged before it is named.
 */
function ruleLoss(s: State, m: Mission, ledger: Ledger, trick: Judged): LossReason | null {
  const { member } = trick.winner
  const rocket = isRocket(trick.winning)
  if (m.omegaLast && trick.number < trick.last && trick.fulfilled.some((task) => s.tasks[task]!.token === "omega")) return "omega"
  if (m.noNine && !rocket && valueOf(trick.winning) === 9) return "nine"
  if (m.goal === "rockets-in-order" && rocket && valueOf(trick.winning) !== ledger.rockets.length + 1) return "rockets"
  if (m.commanderFirstLast && (trick.number === 1 || trick.number === trick.last) && member !== s.commander) return "commander"
  const [named, last] = s.named
  if (named === undefined) return null
  if (m.named && breaksNamed(m.named, named, ledger, trick)) return "named"
  if (m.pinkNine && member !== named && trick.keys.some((key) => suitOf(key) === "pink")) return "pink"
  if (m.roles && last !== undefined && breaksRoles(named, last, trick)) return "roles"
  return null
}

/** Missions 29 and 34 (open point "the balance rule"): after a trick, a member has won two tricks more than another. */
const unbalanced = (ledger: Ledger): boolean => Math.max(...ledger.counts) - Math.min(...ledger.counts) >= 2

/**
 * The last trick settles what is left (open point "when an attempt ends"): the member of mission 33 has to have won their one trick; a mission of limits or roles is then won, any other is lost with a
 * task or a goal still open.
 */
function settle(s: State, m: Mission, ledger: Ledger, number: number): Outcome {
  const [named] = s.named
  if (m.named === "one-trick" && named !== undefined && ledger.counts[named] !== 1) return { kind: "lost", reason: "named", trick: number }
  return isLimitMission(m) ? { kind: "won", trick: number } : { kind: "lost", reason: "open", trick: number }
}

/** Every task of the mission is fulfilled and its goal reached (open point "when an attempt ends"); a mission of limits or roles has neither, and is settled by its last trick. */
export function isComplete(m: Mission, ledger: Ledger): boolean {
  if (isLimitMission(m)) return false
  if (!ledger.done.every(Boolean)) return false
  switch (m.goal) {
    case null:
      return true
    case "one-one":
      return ledger.ones >= 1
    case "two-ones":
      return ledger.ones >= 2
    case "rockets":
    case "rockets-in-order":
      return ledger.rockets.length === 4
  }
}

/** Puts a trick that broke no rule into the ledger. */
function record(ledger: Ledger, trick: Judged): void {
  const { member } = trick.winner
  ledger.counts[member] = ledger.counts[member]! + 1
  for (const task of trick.fulfilled) ledger.done[task] = true
  if (isRocket(trick.winning)) ledger.rockets.push(valueOf(trick.winning))
  else if (valueOf(trick.winning) === 1) ledger.ones += 1
}

/** The ledger of no trick. */
export const emptyLedger = (s: State): Ledger => ({ counts: membersOf(s).map(() => 0), done: s.tasks.map(() => false), ones: 0, rockets: [] })

/** How the attempt ended, once it has: judged over the tricks won so far; `null` while it goes on, and before the tricks. */
export function verdictOf(s: State): Outcome | null {
  if (s.phase !== "tricks" || s.tricks.length === 0) return null
  const m = missionOfState(s)
  const last = tricksPerAttempt(s)
  const ledger = emptyLedger(s)
  for (let number = 1; number <= s.tricks.length; number++) {
    const plays = s.tricks[number - 1]!
    const winner = winnerOf(s, plays)
    const keys = plays.map((play) => keyOf(s, play.card))
    const fulfilled = s.tasks.flatMap((task, at) => (keys.includes(task.card) ? [at] : []))
    const trick: Judged = { number, plays, winner, keys, winning: keyOf(s, winner.card), fulfilled, last }
    const loss = taskLoss(s, ledger, trick) ?? ruleLoss(s, m, ledger, trick)
    if (loss) return { kind: "lost", reason: loss, trick: number }
    record(ledger, trick)
    if (m.balance && unbalanced(ledger)) return { kind: "lost", reason: "balance", trick: number }
    if (isComplete(m, ledger)) return { kind: "won", trick: number }
    if (number === last) return settle(s, m, ledger, number)
  }
  return null
}

/** By task, whether it is fulfilled: its card won by its owner (p. 10). */
export function doneOf(s: State): boolean[] {
  const done = s.tasks.map(() => false)
  for (const trick of s.tricks) {
    const { member } = winnerOf(s, trick)
    const keys = trick.map((play) => keyOf(s, play.card))
    s.tasks.forEach((task, at) => {
      if (keys.includes(task.card) && task.owner === member) done[at] = true
    })
  }
  return done
}
