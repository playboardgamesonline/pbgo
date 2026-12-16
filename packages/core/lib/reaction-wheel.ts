/**
 * The wheel of reactions of the compact chat (a phone held sideways): the reactions stand on a circle around its middle, the first one at the top and the others clockwise, and a finger that slides from the middle picks the slice it
 * points to. Pure, so that the layout and the pick are the same in the tests and on the screen.
 */
export const REACTION_WHEEL = {
  /** From the middle of the wheel to the middle of a reaction, in CSS pixels */
  radius: 92,
  /** The size of the round target of a reaction, in CSS pixels: 44 at least, the size of a fingertip */
  item: 48,
  /** How far the finger must slide from the middle before a slice is picked: closer, letting go picks nothing */
  deadzone: 28,
  /** How long the emoji button is held before the wheel opens under the finger, in milliseconds: a shorter press is a tap */
  holdMs: 260,
} as const

/** Where the reaction `index` of `count` stands, from the middle of the wheel (x to the right, y down), the first at the top */
export function wheelSlot(index: number, count: number, radius: number = REACTION_WHEEL.radius): { x: number; y: number } {
  const angle = -Math.PI / 2 + (index / Math.max(1, count)) * Math.PI * 2
  return { x: Math.round(Math.cos(angle) * radius * 100) / 100, y: Math.round(Math.sin(angle) * radius * 100) / 100 }
}

/** The slice a finger at (dx, dy) from the middle of the wheel points to, or null inside the dead zone */
export function wheelSliceAt(dx: number, dy: number, count: number, deadzone: number = REACTION_WHEEL.deadzone): number | null {
  if (count <= 0 || Math.hypot(dx, dy) < deadzone) return null
  // the angle from the top, clockwise, in [0, 2π)
  const fromTop = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2)
  const slice = (Math.PI * 2) / count
  return Math.round(fromTop / slice) % count
}

/**
 * Where the middle of the wheel goes for a button whose middle is at (x, y) in a window of `width` by `height`: on the button when the whole wheel fits there, else moved in just enough that it does (the button sits in a corner).
 */
export function wheelCentre(x: number, y: number, width: number, height: number, radius: number = REACTION_WHEEL.radius, item: number = REACTION_WHEEL.item, margin = 8): { x: number; y: number } {
  const reach = radius + item / 2 + margin
  const clamp = (v: number, size: number) => (size <= reach * 2 ? size / 2 : Math.min(Math.max(v, reach), size - reach))
  return { x: clamp(x, width), y: clamp(y, height) }
}
