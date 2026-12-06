import { type CardKey, type Token, isNumberToken, isRocket, rankOfToken, valueOf } from "./catalogue"
import { type Mission, isLimitMission } from "./missions"
import { keyOf, membersOf, missionOfState, tricksPerAttempt, winnerOf } from "./machine"
import type { LossReason, Outcome, Play, State } from "./types"

/**
 * The verdict of an attempt, worked out from the tricks won so far, one after the other: the first rule broken loses it at once, every task fulfilled and every goal reached wins it at once, and the last
 * trick settles the rest (p. 10, open point "when an attempt ends"). Nothing of it is stored: the state keeps the tricks as they were played.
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
    const loss = taskLoss(s, ledger, trick)
    if (loss) return { kind: "lost", reason: loss, trick: number }
    record(ledger, trick)
    if (isComplete(m, ledger)) return { kind: "won", trick: number }
    if (number === last) return isLimitMission(m) ? { kind: "won", trick: number } : { kind: "lost", reason: "open", trick: number }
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
