import { Quaternion, Vector3 } from "three"
import { onTable, type Pose } from "../pose"
import { sweepPose } from "../table/sweep-path"
import { TRANSITIONS } from "./settings"

/**
 * The end of a round as a pack: the cards on the table gather face down into one pile in the middle, then the pile is cut in two halves, which are riffled back together, a card from each in turn, once or more. Pure: what each card does,
 * when, as a list of steps, and where it is at a given second (`packPose`). Tested in `pack.test.ts`; drawn by `PackShuffle`.
 */

export type PackSettings = Pick<typeof TRANSITIONS.roundEnd, "gather" | "gatherStep" | "riffles" | "riffle" | "split">

/** One move of a card: from a pose to another, from second `start` for `duration` seconds, along an arch `arch` high */
export type PackStep = { start: number; duration: number; to: Pose; arch: number }

/** The height of one card in a pile */
const LAYER = 0.009
/** How much a half leans as it is riffled, radians about its long side */
const BEND = 0.22

/** The pose of the `slot`-th card of a pile at `at`, face down, a hair above the one under it */
export type PileAt = { x: number; z: number; y?: number; yaw?: number; scale?: number }

export function pileSlot(at: PileAt, slot: number): Pose {
  return onTable(at.x, at.z, { face: "down", y: (at.y ?? 0.02) + slot * LAYER, yaw: at.yaw ?? 0, scale: at.scale ?? 1 })
}

/** The steps of each of `count` cards, from where they lie to the pack at `at`, and the second the pack is made */
export function packPlan(
  count: number,
  at: PileAt,
  s: PackSettings = TRANSITIONS.roundEnd,
  /** Where the pack goes once shuffled, all at once: the draw pile of the game (none: it stays in the middle) */
  settle?: PileAt,
): { steps: PackStep[][]; length: number } {
  const steps: PackStep[][] = Array.from({ length: count }, () => [])
  // gathered in the order they are given, each a hair after the other
  let order = Array.from({ length: count }, (_, i) => i)
  order.forEach((card, slot) => steps[card]!.push({ start: slot * s.gatherStep, duration: s.gather, to: pileSlot(at, slot), arch: 0.8 }))
  let t = (count - 1) * s.gatherStep + s.gather
  const half = Math.ceil(count / 2)
  for (let r = 0; r < s.riffles && count > 1; r++) {
    // the cut: the top half to the right, the bottom half to the left, each leaning in toward the middle as a riffle bends them
    const cut = s.riffle * 0.35
    order.forEach((card, slot) => {
      const left = slot < half
      const within = left ? slot : slot - half
      const side = left ? -1 : 1
      const pose = pileSlot({ ...at, x: at.x + side * s.split * 0.5 }, within)
      pose.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -side * BEND))
      pose.position.y += 0.05
      steps[card]!.push({ start: t, duration: cut, to: pose, arch: 0.25 })
    })
    t += cut
    // the riffle: a card from each half in turn falls back onto the middle, the bottom ones first
    const lefts = order.slice(0, half)
    const rights = order.slice(half)
    const merged: number[] = []
    for (let k = 0; k < Math.max(lefts.length, rights.length); k++) {
      if (lefts[k] !== undefined) merged.push(lefts[k]!)
      if (rights[k] !== undefined) merged.push(rights[k]!)
    }
    const fall = s.riffle * 0.65
    const each = Math.min(0.16, fall * 0.5)
    const step = merged.length > 1 ? (fall - each) / (merged.length - 1) : 0
    merged.forEach((card, slot) => steps[card]!.push({ start: t + slot * step, duration: each, to: pileSlot(at, slot), arch: 0.12 }))
    t += fall
    order = merged
  }
  if (settle) {
    const slide = 0.5
    order.forEach((card, slot) => steps[card]!.push({ start: t, duration: slide, to: pileSlot(settle, slot), arch: 0.3 }))
    t += slide
  }
  return { steps, length: t }
}


/** Where a card is at second `time` of its steps, starting from `from`; written into `out` */
export function packPose(out: Pose, from: Pose, steps: readonly PackStep[], time: number): Pose {
  let start: Pose = from
  for (const step of steps) {
    if (time < step.start) break
    if (time < step.start + step.duration) return sweepPose(out, start, step.to, (time - step.start) / step.duration, { arch: step.arch })
    start = step.to
  }
  out.position.copy(start.position)
  out.quaternion.copy(start.quaternion)
  out.scale = start.scale
  return out
}

