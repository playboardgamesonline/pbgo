/** A flake of the falling snow, where it is and how it looks at one moment. */
export type Flake = { x: number; y: number; radius: number; opacity: number }

/** The window's area, in CSS pixels, that one flake is for: the snow is as thick on a phone as on a wide screen. */
const AREA_PER_FLAKE = 9000
const MOST_FLAKES = 220

/** How many flakes a window of this size has. */
export function flakeCount(width: number, height: number): number {
  return Math.min(MOST_FLAKES, Math.round((width * height) / AREA_PER_FLAKE))
}

/** A number between 0 and 1 that is always the same for a flake and a trait of it. */
function chance(index: number, trait: number): number {
  const value = Math.sin(index * 127.1 + trait * 311.7) * 43758.5453
  return value - Math.floor(value)
}

/**
 * Where a flake is after some seconds. Its place is worked out from the time alone, so nothing is kept from a frame to the next and a tab that comes back finds the snow as if it had gone on. A few flakes are near: they are larger, fall faster and
 * swing wider than the many far ones. A flake starts over the window and starts again once it is under it.
 */
export function flakeAt(index: number, seconds: number, width: number, height: number): Flake {
  const near = chance(index, 1) ** 3
  const radius = 0.8 + near * 2.4
  const speed = 16 + near * 34 + chance(index, 2) * 8
  const swing = 6 + near * 18
  const turn = seconds * (0.25 + chance(index, 3) * 0.35) + chance(index, 4) * Math.PI * 2
  const span = height + radius * 4
  const across = width + swing * 2
  const drift = chance(index, 5) * across + seconds * speed * 0.18
  return {
    x: (drift % across) - swing + Math.sin(turn) * swing,
    y: ((chance(index, 6) * span + seconds * speed) % span) - radius * 2,
    radius,
    opacity: 0.3 + chance(index, 7) * 0.45,
  }
}
