/** How much of a hand is there, from 0 to 1: the mean over its cards of how near each is to the middle of its seat (`away`, null for a card that is not drawn yet). A card counts whole within `radius` and for nothing from twice as far */
export function presenceOf(away: readonly (number | null)[], radius: number): number {
  if (away.length === 0) return 0
  const near = away.map((distance) => {
    if (distance === null) return 0
    const t = Math.min(1, Math.max(0, 2 - distance / Math.max(1e-3, radius)))
    return t * t * (3 - 2 * t)
  })
  return near.reduce((sum, share) => sum + share, 0) / away.length
}
