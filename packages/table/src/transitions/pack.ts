import { Quaternion, Vector3 } from "three"
import { onTable, type Pose } from "../pose"
import { sweepPose } from "../table/sweep-path"
import { TRANSITIONS } from "./settings"

/**
 * The end of a round as a pack: the cards on the table fly to the middle, in no set order and at uneven intervals, and land scattered there, each turned a little; then, the top one first, they square up one by one into a pile above the
 * scatter, which rises and goes down onto the draw pile. A card never passes through another: it lands above every card that landed before it, and leaves the scatter only once the cards above it have gone. Pure: what each card does, when,
 * as a list of steps, and where it is at a given second (`packPose`). Tested in `pack.test.ts`; drawn by `PackShuffle`.
 */

export type PackSettings = Pick<typeof TRANSITIONS.roundEnd, "gather" | "gatherStep" | "spread" | "turn" | "rest" | "stack" | "stackStep" | "rise">

/**
 * One move of a card: from a pose to another, from second `start` for `duration` seconds, along an arch `arch` high. `fall`: straight down, faster and faster, as a card let go. `turn`: the card turns over within the move, between the shares
 * `from` and `to` of it (not all along it, the way a hand flicks a card), leaning `tilt` radians about a side `axis` (an angle on the table) on the way
 */
export type PackStep = { start: number; duration: number; to: Pose; arch: number; fall?: boolean; turn?: { from: number; to: number; tilt: number; axis: number } }
/** What each card does; `fade`, when given, makes a falling card more and more visible as it comes down a tower `fade` high (see `towerOpacity`) */
export type PackPlan = { steps: PackStep[][]; length: number; fade?: number }

/** The height of one card in a pile */
const LAYER = 0.009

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

/** `count` places spread over an ellipse, `rx` by `rz`, none too near another (each the best of a few tries): scattered, with no clumps and no grid */
function scatter(random: () => number, count: number, rx: number, rz: number): { x: number; z: number }[] {
  const places: { x: number; z: number }[] = []
  for (let i = 0; i < count; i++) {
    let best = { x: 0, z: 0 }
    let far = -1
    for (let k = 0; k < 10; k++) {
      const angle = random() * Math.PI * 2
      const r = Math.sqrt(random())
      const one = { x: Math.cos(angle) * r * rx, z: Math.sin(angle) * r * rz }
      const nearest = places.reduce((d, p) => Math.min(d, Math.hypot((p.x - one.x) / rx, (p.z - one.z) / rz)), Infinity)
      if (nearest > far) {
        far = nearest
        best = one
      }
    }
    places.push(best)
  }
  return places
}

/** The steps of each of `count` cards, from where they lie to the pack at `at`, and the second the pack is made */
export function packPlan(
  count: number,
  at: PileAt,
  s: PackSettings = TRANSITIONS.roundEnd,
  /** Where the pack goes once made: the draw pile of the game (none: it comes down where it was made) */
  settle?: PileAt,
  seed = 7,
): PackPlan {
  const random = seeded(seed + count * 31)
  const steps: PackStep[][] = Array.from({ length: count }, () => [])
  if (count === 0) return { steps, length: 0 }
  // the scatter: each card leaves at its own moment, in a random order; the one that lands later lies above
  const order = Array.from({ length: count }, (_, i) => i)
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j]!, order[i]!]
  }
  const places = scatter(random, count, s.spread, s.spread * 0.6)
  let t = 0
  const flights = order.map((card) => {
    const start = t
    t += gap(random, s.gatherStep)
    return { card, start, duration: s.gather * (0.85 + random() * 0.3) }
  })
  flights.sort((a, b) => a.start + a.duration - (b.start + b.duration))
  flights.forEach(({ card, start, duration }, slot) => {
    const place = places[slot]!
    // each card turns over in its own part of the flight, quicker or slower, leaning a little to one side or the other
    const from = 0.1 + random() * 0.25
    const turn = { from, to: Math.min(0.95, from + 0.4 + random() * 0.3), tilt: (random() - 0.5) * 0.6, axis: random() * Math.PI * 2 }
    steps[card]!.push({ start, duration, to: pileSlot({ ...at, x: at.x + place.x, z: at.z + place.z }, slot, turnOf(random, s.turn)), arch: 0.5 + random() * 0.4, turn })
  })
  t = Math.max(...flights.map((one) => one.start + one.duration)) + s.rest
  // the pile: above the scatter, the top card of the scatter first, each squared up
  const base = { ...at, y: (at.y ?? 0.02) + (count + 1) * LAYER }
  const stacked = flights.map(({ card }) => card).reverse()
  stacked.forEach((card, slot) => {
    steps[card]!.push({ start: t, duration: s.stack * (0.9 + random() * 0.2), to: pileSlot(base, slot), arch: 0.1 })
    t += gap(random, s.stackStep)
  })
  t = Math.max(...stacked.map((card) => steps[card]!.at(-1)!.start + steps[card]!.at(-1)!.duration))
  // the pile rises, then goes down onto the draw pile (or back onto the table)
  const lift = 0.35
  stacked.forEach((card, slot) => steps[card]!.push({ start: t, duration: lift, to: pileSlot({ ...base, y: base.y + s.rise }, slot), arch: 0 }))
  t += lift
  const down = settle ? 0.6 : 0.4
  stacked.forEach((card, slot) => steps[card]!.push({ start: t, duration: down, to: pileSlot(settle ?? at, slot), arch: 0.05 }))
  t += down
  return { steps, length: t }
}

/** The draw pile coming in at the opening: its cards fall one by one, from the bottom, from the top of a tower `tower` high straight down onto their place, at uneven intervals; they show more as they come down (`towerOpacity`) */
export function dropPlan(count: number, at: PileAt, s: Pick<typeof TRANSITIONS.opening, "deckStep" | "deckFall" | "tower"> = TRANSITIONS.opening, seed = 3): PackPlan {
  const random = seeded(seed + count * 17)
  return dropPlanTo(Array.from({ length: count }, (_, slot) => pileSlot(at, slot, turnOf(random, 0.03))), s, seed)
}

/** `dropPlan` onto given places, the bottom one first (a board's own pile: `pile` of the layout), from `after` seconds on */
export function dropPlanTo(places: readonly Pose[], s: Pick<typeof TRANSITIONS.opening, "deckStep" | "deckFall" | "tower"> = TRANSITIONS.opening, seed = 3, after = 0): PackPlan {
  const random = seeded(seed + places.length * 31)
  const steps: PackStep[][] = places.map(() => [])
  let t = after
  places.forEach((to, slot) => {
    steps[slot]!.push({ start: t, duration: s.deckFall * (0.92 + random() * 0.16), to, arch: 0, fall: true })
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

const tiltAxis = new Vector3()
const tilt = new Quaternion()
const smooth = (a: number, b: number, u: number) => {
  const x = Math.min(1, Math.max(0, (u - a) / Math.max(1e-3, b - a)))
  return x * x * (3 - 2 * x)
}

/** A card at share `u` of one move */
function stepPose(out: Pose, from: Pose, step: PackStep, u: number): Pose {
  if (step.fall) {
    out.position.copy(from.position).lerp(step.to.position, u * u)
    out.quaternion.copy(step.to.quaternion)
    out.scale = step.to.scale
    return out
  }
  sweepPose(out, from, step.to, u, { arch: step.arch })
  const turn = step.turn
  if (turn) {
    out.quaternion.copy(from.quaternion).slerp(step.to.quaternion, smooth(turn.from, turn.to, u))
    tiltAxis.set(Math.cos(turn.axis), 0, Math.sin(turn.axis))
    out.quaternion.premultiply(tilt.setFromAxisAngle(tiltAxis, turn.tilt * Math.sin(Math.PI * u)))
  }
  return out
}

/** Where a card is at second `time` of its steps, starting from `from`; written into `out` */
export function packPose(out: Pose, from: Pose, steps: readonly PackStep[], time: number): Pose {
  let start: Pose = from
  for (const step of steps) {
    if (time < step.start) break
    if (time < step.start + step.duration) return stepPose(out, start, step, (time - step.start) / step.duration)
    start = step.to
  }
  out.position.copy(start.position)
  out.quaternion.copy(start.quaternion)
  out.scale = start.scale
  return out
}
