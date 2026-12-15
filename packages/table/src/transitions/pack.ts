import { onTable, type Pose } from "../pose"
import { sweepPose } from "../table/sweep-path"
import { TRANSITIONS } from "./settings"

/**
 * The end of a round as a pack: the cards on the table gather face down into one pile in the middle, one after the other in no set order, then the pack is shuffled by hand: its top half is cut off beside it, and small bunches are taken off
 * the top of the two piles in turn and laid on a third, flat, the way hands shuffle on a table. A card is never bent, tilted or passed through another: it leaves from the top of a pile and lands on the top of one. Pure: what each card
 * does, when, as a list of steps, and where it is at a given second (`packPose`). Tested in `pack.test.ts`; drawn by `PackShuffle`.
 */

export type PackSettings = Pick<typeof TRANSITIONS.roundEnd, "gather" | "gatherStep" | "gatherJitter" | "shuffles" | "bunch" | "split">

/** One move of a card: from a pose to another, from second `start` for `duration` seconds, along an arch `arch` high */
export type PackStep = { start: number; duration: number; to: Pose; arch: number }
export type PackPlan = { steps: PackStep[][]; length: number }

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

/** The steps of each of `count` cards, from where they lie to the pack at `at`, shuffled, and the second the pack is made */
export function packPlan(
  count: number,
  at: PileAt,
  s: PackSettings = TRANSITIONS.roundEnd,
  /** Where the pack goes once shuffled, all at once: the draw pile of the game (none: it stays where the shuffle ends) */
  settle?: PileAt,
  seed = 7,
): PackPlan {
  const random = seeded(seed + count * 31)
  const skew = () => (random() - 0.5) * 0.09
  const steps: PackStep[][] = Array.from({ length: count }, () => [])
  if (count === 0) return { steps, length: 0 }
  // the gather: each card leaves in its own time, in no set order, and takes the top of the pile when it lands, so that a card that lands later lies above
  const leaving = Array.from({ length: count }, (_, card) => ({ card, start: random() * (count - 1) * s.gatherStep + random() * s.gatherJitter, duration: s.gather * (0.8 + random() * 0.4) }))
  leaving.sort((a, b) => a.start + a.duration - (b.start + b.duration))
  let pile = leaving.map(({ card }) => card)
  leaving.forEach(({ card, start, duration }, slot) => steps[card]!.push({ start, duration, to: pileSlot(at, slot, skew()), arch: 0.7 + random() * 0.4 }))
  let t = Math.max(...leaving.map((one) => one.start + one.duration)) + 0.15
  // the shuffles: the pile at `home` (the middle, or a card's width to its left) is cut, its top half laid at its right; bunches go from the top of the two piles in turn onto the other place, which is the next home
  let home = 0
  for (let r = 0; r < s.shuffles && count > 1; r++) {
    const cutAt = { ...at, x: at.x + s.split }
    const nextHome = home === 0 ? -s.split : 0
    const nextAt = { ...at, x: at.x + nextHome }
    const half = Math.round(pile.length * (0.4 + random() * 0.2))
    const bottom = pile.slice(0, pile.length - half)
    const top = pile.slice(pile.length - half)
    const cut = s.bunch * 1.6
    top.forEach((card, slot) => steps[card]!.push({ start: t, duration: cut, to: pileSlot(cutAt, slot, skew() * 0.4), arch: 0.35 }))
    t += cut + 0.1
    const piles = [bottom, top]
    const made: number[] = []
    let from = random() < 0.5 ? 0 : 1
    while (piles[0]!.length + piles[1]!.length > 0) {
      if (piles[from]!.length === 0) from = 1 - from
      const source = piles[from]!
      const take = Math.min(source.length, 1 + Math.floor(random() * 3))
      const bunch = source.splice(source.length - take, take)
      const duration = s.bunch * (0.85 + random() * 0.3)
      const turn = skew()
      bunch.forEach((card) => {
        steps[card]!.push({ start: t, duration, to: pileSlot(nextAt, made.length, turn), arch: 0.32 + random() * 0.08 })
        made.push(card)
      })
      t += duration * (0.75 + random() * 0.25)
      from = 1 - from
    }
    t += s.bunch * 0.3
    pile = made
    home = nextHome
  }
  // the pack squared up and, when the game has one, laid on its draw pile
  const to = settle ?? { ...at, x: at.x + home }
  const slide = settle ? 0.8 : 0.35
  pile.forEach((card, slot) => steps[card]!.push({ start: t, duration: slide, to: pileSlot(to, slot), arch: settle ? 0.3 : 0.02 }))
  t += slide
  return { steps, length: t }
}

/** The deck of a table coming in at the opening: its cards drop one by one from above onto the pile at `at`, each in its own time */
export function dropPlan(count: number, at: PileAt, s: Pick<typeof TRANSITIONS.opening, "deckStep" | "deckFall"> = TRANSITIONS.opening, seed = 3): PackPlan {
  const random = seeded(seed + count * 17)
  const steps: PackStep[][] = Array.from({ length: count }, () => [])
  let end = 0
  for (let slot = 0; slot < count; slot++) {
    const start = slot * s.deckStep * (0.7 + random() * 0.6)
    const duration = s.deckFall * (0.85 + random() * 0.3)
    steps[slot]!.push({ start, duration, to: pileSlot(at, slot, (random() - 0.5) * 0.12), arch: 0 })
    end = Math.max(end, start + duration)
  }
  return { steps, length: end }
}

/** Where a card of `dropPlan` starts: above its pile, turned a little, somewhere near it */
export function dropFrom(at: PileAt, slot: number, seed = 3): Pose {
  const random = seeded(seed * 97 + slot * 13 + 1)
  return onTable(at.x + (random() - 0.5) * 0.8, at.z + (random() - 0.5) * 0.8, { face: "down", y: 2.4 + random() * 0.8, yaw: (random() - 0.5) * 0.9, scale: at.scale ?? 1 })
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
