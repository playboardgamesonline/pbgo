import type { Handle } from "@pbgo/accounts"
import type { Outcome } from "@pbgo/ui/results"

// What the career of a member says beside their history: how much they played each day lately, where they came on average, their longest run of wins, and who they play with the most, each with what they did at the tables they shared. Made of the member's own seats (`readMemberSeats`) and of the seats of the
// others at the same tables (`readTableSeats`, both of `server/standings.ts`). Pure, so that it is tested as it is and the made-up account of development goes through it too. Days are in UTC, as the dates of the history are.

/** A seat the member had at a game that is over, whichever the game. */
export type MemberSeat = { id: string; finishedAt: string; outcome: Outcome; place: number | null; seconds: number | null }

/** The seat of somebody else at one of those tables: an account, never a guest. */
export type TableSeat = { gameId: string; userId: string; outcome: Outcome; place: number | null }

/** A day of the activity: its date (`2026-12-23`), the games finished on it, how many were won and how long they lasted. */
export type ActivityDay = { day: string; games: number; wins: number; seconds: number }

/** Somebody the member plays with: how many games they finished together and, over those games only, where they came on average and the share they won. */
export type Partner = { userId: string; games: number; averagePlace: number | null; winRate: number }

export type Career = {
  /** Every day of the last weeks, the oldest first: whole weeks from a Monday, the last one ending today. */
  activity: readonly ActivityDay[]
  /** Where they came on average, over the games that give a place: null with none. */
  averagePlace: number | null
  /** The most games won in a row. */
  bestStreak: number
  /** The people they play with the most, the most games first. */
  partners: readonly Partner[]
}

/** A partner as the page draws them: named as their account goes now. The account's id stays on the server. */
export type NamedPartner = Omit<Partner, "userId"> & { nickname: string; avatarUrl: string | null; handle: Handle | null }

/** How many weeks the activity shows, this one included: about two months. */
export const ACTIVITY_WEEKS = 9

const DAY_MS = 86_400_000
const won = (outcome: Outcome): boolean => outcome === "win" || outcome === "coop_win"
const dayOf = (time: number): string => new Date(time).toISOString().slice(0, 10)

const average = (places: readonly (number | null)[]): number | null => {
  const known = places.filter((place) => place !== null)
  return known.length > 0 ? known.reduce((sum, place) => sum + place, 0) / known.length : null
}

/** Each day of the last `ACTIVITY_WEEKS` weeks, today's included, with what was played on it. */
export function activityOf(seats: readonly MemberSeat[], now: Date): ActivityDay[] {
  const today = Date.parse(dayOf(now.getTime()))
  // Monday is the first day of a week
  const first = today - (((now.getUTCDay() + 6) % 7) + (ACTIVITY_WEEKS - 1) * 7) * DAY_MS
  const days = new Map<string, ActivityDay>()
  for (let time = first; time <= today; time += DAY_MS) days.set(dayOf(time), { day: dayOf(time), games: 0, wins: 0, seconds: 0 })
  for (const seat of seats) {
    const day = days.get(dayOf(Date.parse(seat.finishedAt)))
    if (!day) continue
    day.games += 1
    if (won(seat.outcome)) day.wins += 1
    day.seconds += seat.seconds ?? 0
  }
  return [...days.values()]
}

/** The longest run of games won one after the other. */
export function bestStreakOf(seats: readonly MemberSeat[]): number {
  let best = 0
  let run = 0
  for (const seat of [...seats].sort((a, b) => Date.parse(a.finishedAt) - Date.parse(b.finishedAt))) {
    run = won(seat.outcome) ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}

/** Who sat at the most of these tables, at most `limit` of them. */
export function partnersOf(others: readonly TableSeat[], limit: number): Partner[] {
  const tables = new Map<string, TableSeat[]>()
  for (const seat of others) tables.set(seat.userId, [...(tables.get(seat.userId) ?? []), seat])
  return [...tables]
    .map(([userId, seats]) => ({
      userId,
      games: seats.length,
      averagePlace: average(seats.map((seat) => seat.place)),
      winRate: Math.round((seats.filter((seat) => won(seat.outcome)).length / seats.length) * 100),
    }))
    .sort((a, b) => b.games - a.games || b.winRate - a.winRate || a.userId.localeCompare(b.userId))
    .slice(0, limit)
}

/** The career of a member from their seats and the ones of the others at their tables. */
export function careerOf(seats: readonly MemberSeat[], others: readonly TableSeat[], { now, partners }: { now: Date; partners: number }): Career {
  return { activity: activityOf(seats, now), averagePlace: average(seats.map((seat) => seat.place)), bestStreak: bestStreakOf(seats), partners: partnersOf(others, partners) }
}
