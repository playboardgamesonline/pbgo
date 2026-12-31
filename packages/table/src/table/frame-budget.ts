/**
 * How sharp the table is drawn, against how fast the device draws it. The canvas follows the pixels of the screen up to twice the CSS pixel; on a device that cannot keep up, fewer pixels are what makes the cards move smoothly again, and at these densities
 * the difference is small on a moving table. It goes down a step at a time (`pixelBudget`), only for a device that stays slow, and a step that made nothing faster is taken back for good: a browser that saves the battery draws thirty images a second whatever
 * the pixels, and a table must not be blurred for nothing.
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
  /** How many batches of frames in a row are too slow before a step down: a moment of work of the device is not a slow device */
  batches: 2,
  /** How much shorter the frames have to be after a step down for it to stay, as a share of what they were */
  gain: 0.1,
} as const

/** The next step down from the density a table is drawn at, or the same one when it is already at the last */
export function lowerDensity(density: number, steps: readonly number[] = FRAME_BUDGET.steps): number {
  return steps.find((step) => step < density) ?? density
}

/** Counts the frames of a table and gives, once for each batch of them, how long they took on average, in milliseconds: `note` is given the length of a frame, and is null while it has not seen enough of them */
export function createFrameMeter({ frames, gapMs }: { frames: number; gapMs: number } = FRAME_BUDGET): { note: (ms: number) => number | null } {
  let count = 0
  let total = 0
  return {
    note(ms) {
      if (ms > gapMs) return null
      count += 1
      total += ms
      if (count < frames) return null
      const average = total / count
      count = 0
      total = 0
      return average
    },
  }
}

/** Decides the density a table is drawn at: `next` is given how long the frames of a batch took on average and the density they were drawn at, and gives the density of the next ones */
export function pixelBudget({ slowMs, batches, gain }: { slowMs: number; batches: number; gain: number } = FRAME_BUDGET): { next: (average: number, density: number) => number } {
  let slow = 0
  // the density and the frames before the last step down, until the batch after it has said whether it helped
  let before: { density: number; average: number } | null = null
  // the pixels are not what makes this device slow: it is left alone
  let settled = false
  return {
    next(average, density) {
      if (settled) return density
      if (before) {
        const { density: sharper, average: was } = before
        before = null
        if (average > was * (1 - gain)) {
          settled = true
          return sharper
        }
      }
      if (average <= slowMs) {
        slow = 0
        return density
      }
      slow += 1
      if (slow < batches) return density
      slow = 0
      const lower = lowerDensity(density)
      if (lower !== density) before = { density, average }
      return lower
    },
  }
}
