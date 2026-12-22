import type { AmbienceLight } from "./settings"
import { seeded } from "../transitions/pack"

/**
 * The shapes the light of an ambience passes through, as a stage light has a plate cut out in front of it: how much light goes through each point, 0 to 1, painted once by arithmetic (no picture to load) and blurred, since a light that comes from far has no
 * sharp edge. Those that repeat (`leaves`, `water`, `glass`) close on themselves, so that they have no seam.
 */
export const GOBO_SIZE = 256

/** Whether the shape repeats over the table, rather than lying once in its middle */
export const goboRepeats = (light: AmbienceLight) => light === "leaves" || light === "water" || light === "glass"

export function gobo(light: AmbienceLight, size = GOBO_SIZE): Uint8Array {
  const field = new Float32Array(size * size)
  const scale = size / 256
  if (light === "window") paintWindow(field, size)
  if (light === "leaves") paintLeaves(field, size)
  if (light === "lantern") paintLantern(field, size)
  if (light === "hearth") paintPool(field, size)
  if (light === "water") paintWater(field, size)
  if (light === "lamp") paintLamp(field, size)
  if (light === "blinds") paintBlinds(field, size)
  if (light === "glass") paintGlass(field, size)
  const soft = { none: 0, window: 3, leaves: 1.5, lantern: 3, hearth: 0, water: 1, lamp: 0, blinds: 2, glass: 1, cutout: 0 }[light] * scale
  const done = soft > 0 ? blur(field, size, Math.max(1, Math.round(soft)), goboRepeats(light)) : field
  return Uint8Array.from(done, (v) => Math.round(255 * Math.min(1, Math.max(0, v))))
}

const smooth = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** Two tall windows with a round top, three panes across and five down, that fade toward the far end */
function paintWindow(field: Float32Array, size: number) {
  const windows = [-0.24, 0.24]
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = (i + 0.5) / size - 0.5
      const v = (j + 0.5) / size - 0.5
      let light = 0
      for (const middle of windows) {
        const x = (u - middle) / 0.17
        const top = -0.24
        // a half circle over a rectangle
        const inside = Math.abs(x) < 1 && v < 0.42 && (v > top || x * x + ((v - top) / 0.17) ** 2 < 1)
        if (!inside) continue
        const across = Math.abs((((x + 1) * 3) / 2) % 1)
        const down = Math.abs(((v + 0.42) / 0.168) % 1)
        const lead = (d: number, w: number) => d < w || d > 1 - w
        light = lead(across, 0.075) || lead(down, 0.06) ? 0.05 : 1
      }
      field[j * size + i] = light * (1 - 0.45 * smooth(-0.4, 0.45, v))
    }
}

/** A canopy: long leaves in sprays along thin branches, dark against the light. It repeats */
function paintLeaves(field: Float32Array, size: number) {
  field.fill(1)
  const random = seeded(41)
  const shade = (x: number, y: number, by: number) => {
    const i = ((Math.round(x) % size) + size) % size
    const j = ((Math.round(y) % size) + size) % size
    field[j * size + i] = Math.min(field[j * size + i]!, by)
  }
  const leaf = (x: number, y: number, turn: number, long: number, wide: number) => {
    const cos = Math.cos(turn)
    const sin = Math.sin(turn)
    for (let a = 0; a <= long; a += 0.6) {
      const t = a / long
      const half = wide * Math.sin(Math.PI * t ** 0.75)
      for (let b = -half; b <= half; b += 0.6) shade(x + cos * a - sin * b, y + sin * a + cos * b, 0)
    }
  }
  const unit = size / 256
  for (let branch = 0; branch < 8; branch++) {
    let x = random() * size
    let y = random() * size
    let turn = random() * Math.PI * 2
    for (let step = 0; step < 7; step++) {
      for (let k = 0; k < 2; k++) leaf(x, y, turn + (k ? 1 : -1) * (0.45 + random() * 0.6), (22 + random() * 18) * unit, (2.6 + random() * 2.4) * unit)
      for (let a = 0; a < 15 * unit; a += 0.5) shade(x + Math.cos(turn) * a, y + Math.sin(turn) * a, 0.15)
      x += Math.cos(turn) * 15 * unit
      y += Math.sin(turn) * 15 * unit
      turn += (random() - 0.5) * 0.5
    }
  }
}

/** The pool of a lantern, with the bars of its cage drawn across it and the ring of its foot in the middle */
function paintLantern(field: Float32Array, size: number) {
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = ((i + 0.5) / size - 0.5) * 2
      const v = ((j + 0.5) / size - 0.5) * 2
      const r = Math.hypot(u, v)
      const turn = (((Math.atan2(v, u) / (Math.PI * 2)) * 6 + 6) % 1) - 0.5
      // the bars widen as they go, as shadows of a light in their middle do
      const bar = 1 - smooth(0.05, 0.1, Math.abs(turn))
      const cage = bar * smooth(0.12, 0.26, r) * 0.8
      const ring = Math.exp(-(((r - 0.5) / 0.035) ** 2)) * 0.5
      field[j * size + i] = (1 - smooth(0.15, 1, r)) * (1 - cage) * (1 - ring)
    }
}

/** A plain pool that falls away from its middle, as the light of a fire does */
function paintPool(field: Float32Array, size: number) {
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const r = Math.hypot((i + 0.5) / size - 0.5, (j + 0.5) / size - 0.5) * 2
      field[j * size + i] = (1 - smooth(0, 1, r)) ** 1.4
    }
}

/** The pool of a lamp with a shade: even in its middle, then a soft edge, with the faint light of the shade around it */
function paintLamp(field: Float32Array, size: number) {
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const r = Math.hypot((i + 0.5) / size - 0.5, (j + 0.5) / size - 0.5) * 2
      field[j * size + i] = 0.78 * (1 - smooth(0.42, 0.72, r)) * (1 - 0.25 * r) + 0.22 * (1 - smooth(0.4, 1, r))
    }
}

/** The slats of a blind, cut in two by the frame of the window, which fade toward the far end */
function paintBlinds(field: Float32Array, size: number) {
  const slats = 11
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = (i + 0.5) / size - 0.5
      const v = (j + 0.5) / size - 0.5
      if (Math.abs(u) > 0.42 || Math.abs(v) > 0.42 || Math.abs(u) < 0.012) continue
      const down = (((v + 0.42) / 0.84) * slats) % 1
      // the two cords that hold the slats
      const cord = Math.abs(Math.abs(u) - 0.21) < 0.004 ? 0.35 : 1
      field[j * size + i] = down > 0.36 ? cord * (1 - 0.35 * smooth(-0.4, 0.42, v)) : 0
    }
}

/** A leaded glass: panes of no regular shape, each letting its own share of the light through, with a dark lead between them. It repeats */
function paintGlass(field: Float32Array, size: number) {
  const random = seeded(23)
  const clear = Array.from({ length: 49 }, () => Math.min(1, 0.35 + 0.85 * random()))
  cellsOf(size, 7, 11, (at, first, second, nearest) => {
    field[at] = clear[nearest]! * smooth(0.05, 0.13, second - first)
  })
}

/** The net of light under moving water: bright where a point is as near to one cell as to the next. It repeats */
function paintWater(field: Float32Array, size: number) {
  cellsOf(size, 6, 7, (at, first, second) => {
    field[at] = (1 - smooth(0, 0.4, second - first)) ** 1.6
  })
}

/** Goes through the pixels of a plate strewn with `cells` by `cells` points, which closes on itself: how far the nearest point and the next one are, in cells, and which the nearest is */
function cellsOf(size: number, cells: number, seed: number, paint: (at: number, first: number, second: number, nearest: number) => void) {
  const random = seeded(seed)
  const points = Array.from({ length: cells * cells }, (_, n) => ({ x: (n % cells) + 0.15 + random() * 0.7, y: Math.floor(n / cells) + 0.15 + random() * 0.7 }))
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) / size) * cells
      const y = ((j + 0.5) / size) * cells
      let first = 9
      let second = 9
      let nearest = 0
      for (const [n, point] of points.entries()) {
        const dx = Math.abs(point.x - x)
        const dy = Math.abs(point.y - y)
        const d = Math.hypot(Math.min(dx, cells - dx), Math.min(dy, cells - dy))
        if (d < first) [first, second, nearest] = [d, first, n]
        else if (d < second) second = d
      }
      paint(j * size + i, first, second, nearest)
    }
}

/** Three passes of a box blur, each way, which is close to a round one */
function blur(field: Float32Array, size: number, radius: number, wraps: boolean): Float32Array {
  let from = field
  const at = (n: number) => (wraps ? (n + size) % size : Math.min(size - 1, Math.max(0, n)))
  for (let pass = 0; pass < 6; pass++) {
    const across = pass % 2 === 0
    const to = new Float32Array(size * size)
    for (let line = 0; line < size; line++) {
      const read = (n: number) => (across ? from[line * size + at(n)]! : from[at(n) * size + line]!)
      let sum = 0
      for (let n = -radius; n <= radius; n++) sum += read(n)
      for (let n = 0; n < size; n++) {
        to[across ? line * size + n : n * size + line] = sum / (2 * radius + 1)
        sum += read(n + radius + 1) - read(n - radius)
      }
    }
    from = to
  }
  return from
}
