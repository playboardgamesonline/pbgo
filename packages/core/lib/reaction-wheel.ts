/**
 * The arc of reactions of the compact chat (a phone held sideways): the reactions stand on a quarter of a circle around the reaction button, which sits in the bottom right corner, from its left (the first) to above it (the last), and a
 * finger that slides from the button picks the one it points to. Pure, so that the layout and the pick are the same in the tests and on the screen. Angles are in degrees, in the screen's frame: 0 to the right, 90 down, 180 to the
 * left, 270 up.
 */
export const REACTION_ARC = {
  /** From the middle of the button to the middle of a reaction, in CSS pixels, at most: a window with less room above or to the left of the button draws a smaller arc (`arcRadius`) */
  radius: 150,
  /** The size of the round target of a reaction, in CSS pixels */
  item: 42,
  /** Where the arc starts and ends: from the left of the button to above it */
  from: 180,
  to: 270,
  /** How far the finger must slide from where it pressed before a reaction is picked: closer, letting go picks nothing */
  deadzone: 28,
  /** How long the button is held before the arc opens under the finger, in milliseconds: a shorter press is a tap */
  holdMs: 240,
  /** How many reactions the arc holds: more would overlap at its radius, so the others stay in the desktop palette (`arcReactions`) */
  max: 6,
  /** The reactions left out first when there are more than `max` */
  dropFirst: ["evil", "sad"] as readonly string[],
  /** The room kept between the arc and the edges of the window, in CSS pixels */
  margin: 8,
} as const

/** The angle of the reaction `index` of `count` on the arc: the first at `from`, the last at `to`, evenly apart (one alone stands halfway) */
export function arcAngle(index: number, count: number, from: number = REACTION_ARC.from, to: number = REACTION_ARC.to): number {
  if (count <= 1) return (from + to) / 2
  return from + ((to - from) * index) / (count - 1)
}

/** Where the reaction `index` of `count` stands, from the middle of the button (x to the right, y down) */
export function arcSlot(index: number, count: number, radius: number = REACTION_ARC.radius): { x: number; y: number } {
  const a = (arcAngle(index, count) * Math.PI) / 180
  return { x: Math.round(Math.cos(a) * radius * 100) / 100, y: Math.round(Math.sin(a) * radius * 100) / 100 }
}

/** The radius of the arc for a button whose middle is at (x, y): the full one, or less when the window has less room above it or to its left */
export function arcRadius(x: number, y: number, radius: number = REACTION_ARC.radius, item: number = REACTION_ARC.item, margin: number = REACTION_ARC.margin): number {
  return Math.max(item * 2, Math.min(radius, x - item / 2 - margin, y - item / 2 - margin))
}

/** The reaction a finger at (dx, dy) from where it pressed points to: the one whose angle is the nearest, or null inside the dead zone or pointing away from the arc (more than half a step past its ends) */
export function arcSliceAt(dx: number, dy: number, count: number, deadzone: number = REACTION_ARC.deadzone, from: number = REACTION_ARC.from, to: number = REACTION_ARC.to): number | null {
  if (count <= 0 || Math.hypot(dx, dy) < deadzone) return null
  const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360
  const step = count > 1 ? (to - from) / (count - 1) : 90
  if (angle < from - step / 2 || angle > to + step / 2) return null
  if (count === 1) return 0
  return Math.min(count - 1, Math.max(0, Math.round((angle - from) / step)))
}

/** The reactions the arc shows: the list in its order, the ones of `dropFirst` moved to its end, cut at `max` */
export function arcReactions<T extends { id: string }>(list: readonly T[], max: number = REACTION_ARC.max): T[] {
  const kept = list.filter((r) => !REACTION_ARC.dropFirst.includes(r.id))
  const dropped = list.filter((r) => REACTION_ARC.dropFirst.includes(r.id))
  return [...kept, ...dropped].slice(0, max)
}
