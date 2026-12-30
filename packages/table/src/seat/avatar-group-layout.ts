// Where the avatars of a group stand, and how it floats: pure, held by `avatar-group.test.ts`

/** How far the middle of an avatar stands from the one before it, as a share of its diameter: they overlap by a third */
const STEP = 0.68

/** The middle of each avatar of a group of `count`, centred on 0: a `STEP` apart, or closer when the group would be wider than `room` */
export function groupPlaces(count: number, size: number, room = Infinity): number[] {
  const step = count < 2 ? 0 : Math.max(0, Math.min(size * STEP, (room - size) / (count - 1)))
  return Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * step)
}

/** How far a group has risen at `time`, in world units: a slow breath of a tenth of an avatar each way, none with less motion */
export const hoverOffset = (time: number, size: number, still: boolean): number => (still ? 0 : Math.sin(time * 1.9) * size * 0.1)
