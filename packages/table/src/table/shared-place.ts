import type { Landing } from "./memory"

/** How near each other two cards of one pile lie, in world units */
const NEAR = 0.3

/** The place most of the cards that left go to, when there is one: a discard pile that keeps the cards of a round (Flip 7), and how high its lowest and its highest one lie. Null when they go away or to several places (hands) */
export function sharedPlace(landings: readonly (Landing | undefined)[]): { at: { x: number; z: number; scale: number }; over: number; top: number; up: boolean } | null {
  for (const place of landings) {
    if (!place) continue
    const there = landings.filter((one): one is Landing => !!one && Math.hypot(one.x - place.x, one.z - place.z) < NEAR)
    if (there.length * 2 <= landings.length) continue
    const heights = there.map((one) => one.y)
    return { at: { x: place.x, z: place.z, scale: place.scale }, over: Math.min(...heights), top: Math.max(...heights), up: place.up }
  }
  return null
}
