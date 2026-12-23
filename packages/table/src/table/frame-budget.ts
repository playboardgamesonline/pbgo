/**
 * How sharp the table is drawn, against how fast the device draws it. The canvas follows the pixels of the screen up to twice the CSS pixel; on a device that cannot keep up, fewer pixels are what makes the cards move smoothly again, and at these densities
 * nobody sees the difference on a moving table. It only ever goes down, a step at a time, and stays there: a sharpness that came and went would be seen.
 */
export const FRAME_BUDGET = {
  /** The densities the table goes down, the first being where every device starts */
  steps: [2, 1.5, 1.2, 1],
  /** A frame that takes longer than this on average, in milliseconds, is too slow (about 38 images a second) */
  slowMs: 26,
  /** How many frames are measured before anything is decided */
  frames: 90,
  /** Not measured, in milliseconds after the table is drawn: its pictures are being sent to the graphics card */
  settleMs: 4000,
  /** A frame longer than this, in milliseconds, is a page that was away or a picture that came in, not a slow device: left out */
  gapMs: 250,
} as const

/** The next step down from the density a table is drawn at, or the same one when it is already at the last */
export function lowerDensity(density: number, steps: readonly number[] = FRAME_BUDGET.steps): number {
  return steps.find((step) => step < density) ?? density
}

/** Counts the frames of a table and says, once for each batch of them, whether they were too slow: `note` is given the length of a frame in milliseconds, and is null while it has not seen enough of them */
export function createFrameMeter({ frames, slowMs, gapMs }: { frames: number; slowMs: number; gapMs: number } = FRAME_BUDGET): { note: (ms: number) => boolean | null } {
  let count = 0
  let total = 0
  return {
    note(ms) {
      if (ms > gapMs) return null
      count += 1
      total += ms
      if (count < frames) return null
      const slow = total / count > slowMs
      count = 0
      total = 0
      return slow
    },
  }
}
