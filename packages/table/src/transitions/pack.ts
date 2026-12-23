import { LEAN_MOST, onTable, type Pose } from "../pose"
import { TRANSITIONS } from "./settings"

/** Cards moved as a list of steps: the draw pile that falls down its tower at the opening (`dropPlan`). Pure: what each card does, when, and where it is at a given second (`packPose`). Tested in `pack.test.ts`; drawn by `PackShuffle` */

/**
 * One move of a card: down to a pose, from second `start` for `duration` seconds, faster and faster, as a card let go
 */
export type PackStep = { start: number; duration: number; to: Pose }
/** What each card does; `fade`, when given, makes a falling card more and more visible as it comes down a tower `fade` high (see `towerOpacity`) */
export type PackPlan = { steps: PackStep[][]; length: number; fade?: number }

/** The height of one card in a pile */
export const LAYER = 0.009

/** Where a pile is, and how its cards lie */
export type PileAt = { x: number; z: number; y?: number; yaw?: number; scale?: number }

/** The pose of the `slot`-th card of a pile at `at`, face down, a hair above the one under it; `skew` turns it a little, so that a pile laid by hand is not a perfect block */
export function pileSlot(at: PileAt, slot: number, skew = 0): Pose {
  return onTable(at.x, at.z, { face: "down", y: (at.y ?? 0.02) + slot * LAYER, yaw: (at.yaw ?? 0) + skew, scale: at.scale ?? 1 })
}

/** Numbers between 0 and 1 that are the same for the same seed: a plan is the same on every screen of a table */
export function seeded(seed: number): () => number {
  let a = seed >>> 0 || 1
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A gap of `mean` seconds on average, as the gaps between things that happen at random (exponential): some close together, some apart, never a beat */
const gap = (random: () => number, mean: number) => -Math.log(1 - random() * 0.98) * mean

/** A turn between -`most` and `most`, small more often than large */
const turnOf = (random: () => number, most: number) => (random() + random() - 1) * most

/** The draw pile coming in at the opening: its cards fall one by one, from the bottom, from the top of a tower `tower` high straight down onto their place, at uneven intervals; they show more as they come down (`towerOpacity`) */
export function dropPlan(count: number, at: PileAt, s: Pick<typeof TRANSITIONS.opening, "deckStep" | "deckFall" | "tower"> = TRANSITIONS.opening, seed = 3): PackPlan {
  const random = seeded(seed + count * 17)
  return dropPlanTo(Array.from({ length: count }, (_, slot) => pileSlot(at, slot, turnOf(random, LEAN_MOST))), s, seed)
}

/** `dropPlan` onto given places, the bottom one first (a board's own pile: `pile` of the layout), from `after` seconds on */
export function dropPlanTo(places: readonly Pose[], s: Pick<typeof TRANSITIONS.opening, "deckStep" | "deckFall" | "tower"> = TRANSITIONS.opening, seed = 3, after = 0): PackPlan {
  const random = seeded(seed + places.length * 31)
  const steps: PackStep[][] = places.map(() => [])
  let t = after
  places.forEach((to, slot) => {
    steps[slot]!.push({ start: t, duration: s.deckFall * (0.92 + random() * 0.16), to })
    t += gap(random, s.deckStep)
  })
  return { steps, length: places.length ? Math.max(...steps.map((one) => one[0]!.start + one[0]!.duration)) : after, fade: s.tower }
}

/** Where a card falls from: the top of the tower above its place */
export function towerTop(place: Pose, tower: number = TRANSITIONS.opening.tower): Pose {
  const pose = { ...place, position: place.position.clone(), quaternion: place.quaternion.clone() }
  pose.position.y += tower
  return pose
}

/** Where a card of `dropPlan` starts: at the top of the tower above its place in the pile */
export function dropFrom(at: PileAt, slot: number, tower: number = TRANSITIONS.opening.tower): Pose {
  const pose = pileSlot(at, slot)
  pose.position.y += tower
  return pose
}

/** How much a card falling down the tower shows, by its height above its place: none at the top, a quarter halfway, three quarters at the foot, whole once it lies */
export function towerOpacity(above: number, tower: number): number {
  if (above <= 0.002) return 1
  const n = Math.min(1, above / Math.max(0.01, tower))
  const falling = n > 0.5 ? 0.25 * ((1 - n) / 0.5) : 0.75 - 0.5 * (n / 0.5)
  // the last few centimetres: from three quarters to whole as it lands
  const near = 0.06
  return above < near ? falling + (1 - falling) * (1 - above / near) : falling
}

/** Where a card is at second `time` of its steps, starting from `from`; written into `out` */
export function packPose(out: Pose, from: Pose, steps: readonly PackStep[], time: number): Pose {
  let start: Pose = from
  for (const step of steps) {
    if (time < step.start) break
    if (time < step.start + step.duration) {
      const u = (time - step.start) / step.duration
      out.position.copy(start.position).lerp(step.to.position, u * u)
      out.quaternion.copy(step.to.quaternion)
      out.scale = step.to.scale
      return out
    }
    start = step.to
  }
  out.position.copy(start.position)
  out.quaternion.copy(start.quaternion)
  out.scale = start.scale
  return out
}
