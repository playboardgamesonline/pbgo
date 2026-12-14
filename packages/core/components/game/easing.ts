/** Shared easing curves (u from 0 to 1). Used for card flights and tunable in the debug panel (SCENE tab → Card → easing). */
const c1 = 1.70158
const c3 = c1 + 1
const c4 = (2 * Math.PI) / 3

/**
 * The curve of a CSS `cubic-bezier(x1, y1, x2, y2)` as a function of time (0 to 1), so that the table and the page move on the same curves: the x of the curve is solved for the time by Newton's method, then bisection where Newton stalls.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (u: number) => number {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const xAt = (t: number) => ((ax * t + bx) * t + cx) * t
  const yAt = (t: number) => ((ay * t + by) * t + cy) * t
  const slope = (t: number) => (3 * ax * t + 2 * bx) * t + cx
  return (u: number) => {
    if (u <= 0) return 0
    if (u >= 1) return 1
    let t = u
    for (let i = 0; i < 8; i++) {
      const error = xAt(t) - u
      if (Math.abs(error) < 1e-6) return yAt(t)
      const d = slope(t)
      if (Math.abs(d) < 1e-6) break
      t -= error / d
    }
    let lo = 0
    let hi = 1
    t = u
    for (let i = 0; i < 30; i++) {
      const x = xAt(t)
      if (Math.abs(x - u) < 1e-6) break
      if (x < u) lo = t
      else hi = t
      t = (lo + hi) / 2
    }
    return yAt(t)
  }
}

/** The curves of the motion of the table, the same four numbers as CSS takes (the motion language, `MOTION` of `@pbgo/table`) */
export const CURVES = {
  /** Quick to leave, slow to settle: a state that changes (the platform's `--ease-standard`) */
  standard: [0.2, 0, 0, 1],
  /** Something that comes in: it arrives fast and settles long */
  enter: [0.05, 0.7, 0.1, 1],
  /** Something that goes: it gathers speed and is gone */
  exit: [0.3, 0, 0.8, 0.15],
  /** A card that travels across the table (the kit's "Supple" motion, the owner's pick of 2026-12-14): it leaves smoothly, crosses briskly and settles long, so that the eye reads where it lands */
  travel: [0.3, 0.1, 0.15, 1],
} as const

const standard = cubicBezier(...CURVES.standard)
const enter = cubicBezier(...CURVES.enter)
const exit = cubicBezier(...CURVES.exit)
const travel = cubicBezier(...CURVES.travel)

export const EASINGS = {
  linear: (u: number) => u,
  standard,
  enter,
  exit,
  travel,
  /** Very soft start and end, almost constant speed in between: the default for card flights. */
  gentle: (u: number) => u + (u * u * (3 - 2 * u) - u) * 0.55,
  smoothstep: (u: number) => u * u * (3 - 2 * u),
  easeInOutSine: (u: number) => -(Math.cos(Math.PI * u) - 1) / 2,
  easeInOutQuad: (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2),
  easeInOutCubic: (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  easeInOutQuart: (u: number) => (u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2),
  easeInOutQuint: (u: number) => (u < 0.5 ? 16 * u ** 5 : 1 - Math.pow(-2 * u + 2, 5) / 2),
  easeInOutExpo: (u: number) => (u === 0 ? 0 : u === 1 ? 1 : u < 0.5 ? Math.pow(2, 20 * u - 10) / 2 : (2 - Math.pow(2, -20 * u + 10)) / 2),
  easeOutCubic: (u: number) => 1 - Math.pow(1 - u, 3),
  easeOutQuint: (u: number) => 1 - Math.pow(1 - u, 5),
  easeOutBack: (u: number) => 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2),
  easeInOutBack: (u: number) => (u < 0.5 ? (Math.pow(2 * u, 2) * ((c1 * 1.525 + 1) * 2 * u - c1 * 1.525)) / 2 : (Math.pow(2 * u - 2, 2) * ((c1 * 1.525 + 1) * (u * 2 - 2) + c1 * 1.525) + 2) / 2),
  easeOutElastic: (u: number) => (u === 0 ? 0 : u === 1 ? 1 : Math.pow(2, -10 * u) * Math.sin((u * 10 - 0.75) * c4) + 1),
} as const

export type EasingName = keyof typeof EASINGS
export const EASING_NAMES = Object.keys(EASINGS) as EasingName[]
export const DEFAULT_EASING: EasingName = "gentle"

const written = new Map<string, (u: number) => number>()

/** The curve a name of `EASINGS` says, or one written as CSS writes it, `cubic-bezier(0.4, 0, 0.2, 1)`: a style of motion may give its own four numbers */
function curveOf(name: string): (u: number) => number {
  const known = EASINGS[name as EasingName]
  if (known) return known
  let curve = written.get(name)
  if (!curve) {
    const numbers = /^cubic-bezier\(([^)]*)\)$/.exec(name.trim())?.[1]?.split(",").map(Number)
    curve = numbers && numbers.length === 4 && numbers.every(Number.isFinite) ? cubicBezier(numbers[0]!, numbers[1]!, numbers[2]!, numbers[3]!) : EASINGS[DEFAULT_EASING]
    written.set(name, curve)
  }
  return curve
}

export function ease(name: string, u: number): number {
  return curveOf(name)(u)
}

/** A curve of four numbers as CSS writes it, for `ease` and a stylesheet alike */
export const bezierName = (curve: readonly [number, number, number, number]) => `cubic-bezier(${curve.join(", ")})`
