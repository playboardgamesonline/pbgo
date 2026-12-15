import { Quaternion, Vector3 } from "three"
import { cubicBezier } from "@pbgo/core/components/game/easing"
import { MOTION } from "../motion/motion"
import type { Field } from "../debug/settings"
import type { Pose } from "../pose"

/**
 * The sweep of a table: a card that leaves the table and that no card comes back for (the cards of a round, when the next one is dealt) flies to the place the board names (`sweepTo` of `Table`: its draw pile, its discard) instead of
 * vanishing, all of them together, one a hair after the other, as a hand gathers the cards. Pure: the numbers and the path, tested in `sweep-path.test.ts`.
 */
export const SWEEP = {
  /** The cards that leave are gathered; off, they vanish as before */
  on: true,
  /** Seconds a card takes to go: the slow end of the kit's travel, since many go at once and the eye follows the whole */
  duration: 0.8,
  /** How high it arches at mid-way, in world units */
  arch: 0.9,
  /** Seconds between two cards, and the most the last one waits */
  step: 0.025,
  most: 0.3,
}

/** The knobs of the debug panel (TRANSITION tab, "Cards") */
export const SWEEP_FIELDS = {
  on: "sweep the cards that leave",
  duration: ["sweep: duration (s)", 0.2, 3, 0.05],
  arch: ["sweep: arch", 0, 4, 0.05],
  step: ["sweep: between two cards (s)", 0, 0.3, 0.005],
  most: ["sweep: last card waits at most (s)", 0, 2, 0.05],
} satisfies Partial<Record<keyof typeof SWEEP, Field>>

const travel = cubicBezier(...MOTION.travel.curve)
const mid = new Vector3()

/** Seconds the `index`-th of `count` cards waits before it goes: one a hair after the other, the whole spread over `most` at most */
export function sweepDelay(index: number, count: number, s: Pick<typeof SWEEP, "step" | "most"> = SWEEP): number {
  if (count <= 1) return 0
  return index * Math.min(s.step, s.most / (count - 1))
}

/**
 * Where a swept card is `u` of the way (0 to 1, before the easing) from where it left (`from`, in the world) to `to`: along an arch, turning to the way `to` lies and taking its scale. Written into `out`; `out.scale` is a number.
 */
export function sweepPose(out: Pose, from: Pose, to: Pose, u: number, s: Pick<typeof SWEEP, "arch"> = SWEEP): Pose {
  const t = travel(Math.min(1, Math.max(0, u)))
  mid.copy(from.position).lerp(to.position, 0.5)
  mid.y += s.arch
  // A quadratic arch through the mid-point raised: the card rises a little and comes down on the pile
  const a = (1 - t) * (1 - t)
  const b = 2 * (1 - t) * t
  const c = t * t
  out.position.set(
    a * from.position.x + b * mid.x + c * to.position.x,
    a * from.position.y + b * mid.y + c * to.position.y,
    a * from.position.z + b * mid.z + c * to.position.z,
  )
  out.quaternion.copy(from.quaternion).slerp(to.quaternion, t)
  out.scale = from.scale + (to.scale - from.scale) * t
  return out
}

/** A pose to write into, so that a frame allocates nothing */
export const scratchPose = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 })
