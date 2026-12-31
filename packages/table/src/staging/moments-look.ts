// The pure half of the moments of the table: points that pop up where they were won, a burst of light for a gain or a loss, and a shake for a blow. No three.js and no React: `pop.tsx`, `burst.tsx` and `shake.tsx` draw them and
// `moments.test.ts` holds them. Each is a function of the seconds since it began, and an `elapsed` of infinity is a moment that is over.

/** Points that pop up over where they were won: they grow past their size and settle (`grow` seconds), rise while they are read (`hold`), then fade (`fade`), `rise` world units higher than they began */
export const POP = { delay: 0, grow: 0.3, hold: 0.9, fade: 0.45, rise: 0.7, overshoot: 2.2 } as const

/** A burst of light on the table: a ring that runs out to `reach` times its size and fades, with `rays` short strokes thrown out from it, over `duration` seconds */
export const BURST = { delay: 0, duration: 0.9, reach: 1.6, rays: 10, opacity: 0.85 } as const

/** A shake: a blow that moves what it holds `amplitude` world units from side to side, `swings` times, dying away over `duration` seconds */
export const SHAKE = { delay: 0, duration: 0.45, amplitude: 0.12, swings: 4 } as const

export type PopTiming = { delay?: number; grow?: number; hold?: number; fade?: number; rise?: number }
export type BurstTiming = { delay?: number; duration?: number; reach?: number }
export type ShakeTiming = { delay?: number; duration?: number; amplitude?: number; swings?: number }

const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const easeOut = (t: number) => 1 - (1 - t) ** 3

/** What popping points are `elapsed` seconds after they began: not seen before `delay`, then they grow past their size and back, rise slowly while they are read and fade as they finish rising. Over, they are not seen */
export function popAt(elapsed: number, { delay = POP.delay, grow = POP.grow, hold = POP.hold, fade = POP.fade, rise = POP.rise }: PopTiming = {}): { visible: boolean; scale: number; lift: number; opacity: number } {
  const t = elapsed - delay
  const total = grow + hold + fade
  if (t < 0 || t >= total) return { visible: false, scale: 1, lift: rise, opacity: 0 }
  const g = clamp01(t / Math.max(1e-6, grow))
  const c1 = POP.overshoot
  const c3 = c1 + 1
  const scale = Math.max(0.001, 1 + c3 * (g - 1) ** 3 + c1 * (g - 1) ** 2)
  const lift = rise * easeOut(clamp01(t / total))
  const opacity = t < grow + hold ? 1 : 1 - clamp01((t - grow - hold) / Math.max(1e-6, fade))
  return { visible: true, scale, lift, opacity }
}

/** How long popping points last, in seconds, from their start */
export const popEnd = ({ delay = POP.delay, grow = POP.grow, hold = POP.hold, fade = POP.fade }: PopTiming = {}) => delay + grow + hold + fade

/** What a burst is `elapsed` seconds after it began: the ring's radius (a share of `reach`, from 0.35, running out fast and slowing), how far the rays have gone, and the light of both, full at first and fading to nothing */
export function burstAt(elapsed: number, { delay = BURST.delay, duration = BURST.duration, reach = BURST.reach }: BurstTiming = {}): { visible: boolean; radius: number; rays: number; opacity: number } {
  const t = (elapsed - delay) / Math.max(1e-6, duration)
  if (t < 0 || t >= 1) return { visible: false, radius: reach, rays: 1, opacity: 0 }
  const out = easeOut(t)
  return { visible: true, radius: reach * (0.35 + 0.65 * out), rays: out, opacity: (1 - t) ** 1.5 }
}

/** How far a shake has moved what it holds, `elapsed` seconds after it began: a swing from side to side that dies away, nothing before `delay` and after `duration` */
export function shakeAt(elapsed: number, { delay = SHAKE.delay, duration = SHAKE.duration, amplitude = SHAKE.amplitude, swings = SHAKE.swings }: ShakeTiming = {}): number {
  const t = (elapsed - delay) / Math.max(1e-6, duration)
  if (t <= 0 || t >= 1) return 0
  return amplitude * (1 - t) ** 2 * Math.sin(t * swings * 2 * Math.PI)
}

/**
 * Whether a moment plays: a moment is played by a count that goes up (`play`), so that a table that is opened, reloaded or drawn again plays nothing, and a moment that happens again plays again. It plays when the count is above zero and
 * not the one it last played.
 */
export const shouldPlay = (play: number, last: number | null): boolean => play > 0 && play !== last

/**
 * A hole that forms in the table and swallows what lies there: it opens under the piece (`open` seconds), the piece falls (`fall`), then the table closes over it (`close`). `depth` is how deep the piece is when it is gone, in world units, and `tip` how far it
 * tips over on the way, in radians
 */
export const SINK = { open: 0.32, fall: 0.5, close: 0.28, depth: 5, tip: 0.55 } as const

/** How long a piece takes to sink, in seconds, from the first frame of the hole to the table closed */
export const SINK_SECONDS = SINK.open + SINK.fall + SINK.close

const overshoot = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2

/** What a sinking piece is `elapsed` seconds after its hole began to form: how open the hole is (a share of its radius), how deep the piece has fallen, faster and faster, and how far it tips over. The piece moves only once the hole is open, and the hole closes once it is gone */
export function sinkAt(elapsed: number): { visible: boolean; open: number; depth: number; tip: number } {
  if (elapsed < 0 || elapsed >= SINK_SECONDS) return { visible: false, open: 0, depth: 0, tip: 0 }
  const falling = clamp01((elapsed - SINK.open) / SINK.fall)
  const closing = clamp01((elapsed - SINK.open - SINK.fall) / SINK.close)
  const open = closing > 0 ? 1 - closing ** 2 : overshoot(clamp01(elapsed / SINK.open))
  return { visible: true, open: Math.max(0, open), depth: SINK.depth * falling ** 2, tip: SINK.tip * falling }
}
