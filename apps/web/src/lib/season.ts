/** Whether a day is in the season of the holidays, from 1 December to 6 January (UTC), every year: what the platform dresses for them comes and goes by itself. */
export function isChristmasSeason(day: Date): boolean {
  const month = day.getUTCMonth()
  return month === 11 || (month === 0 && day.getUTCDate() <= 6)
}
