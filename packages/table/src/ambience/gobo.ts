import type { AmbienceLight } from "./settings"
import { seeded } from "../transitions/pack"

/**
 * The shapes the light of an ambience passes through, as a stage light has a plate cut out in front of it: how much light goes through each point, 0 to 1, painted once by arithmetic (no picture to load) and blurred, since a light that comes from far has no
 * sharp edge. Those that repeat (leaves, water) close on themselves, so that they have no seam.
 */
export const GOBO_SIZE = 256

/** The pixels a shape is painted at: more for a plant that lies once over the table, whose flowers and thorns are small on the whole of its plate */
export const goboSize = (light: AmbienceLight) => (["cherry", "nopal", "roses"].includes(light) ? 640 : GOBO_SIZE)

/** Whether the shape repeats over the table, rather than lying once in its middle */
export const goboRepeats = (light: AmbienceLight) => ["leaves", "water", "canopy", "palm", "bamboo"].includes(light)

/** The plate of a light, `size` pixels across, out of focus by `blur` (in 256ths of the plate) on top of the softness its shape has of its own */
export function gobo(light: AmbienceLight, size = GOBO_SIZE, blurred = 0): Uint8Array {
  const field = new Float32Array(size * size)
  const scale = size / 256
  if (light === "window") paintWindow(field, size)
  if (light === "leaves") paintLeaves(field, size)
  if (light === "lantern") paintLantern(field, size)
  if (light === "hearth") paintPool(field, size)
  if (light === "water") paintWater(field, size)
  if (light === "blinds") paintBlinds(field, size)
  if (light === "canopy") paintCanopy(field, size)
  if (light === "palm") paintLayers(field, size, 61, 5, paintPalm)
  if (light === "cherry") paintCherry(field, size)
  if (light === "nopal") paintNopal(field, size)
  if (light === "roses") paintRoses(field, size)
  if (light === "bamboo") paintLayers(field, size, 83, 4, paintBamboo)
  const soft = { none: 0, window: 3, leaves: 1.5, lantern: 3, hearth: 0, water: 1, canopy: 1.2, palm: 1, bamboo: 1, cherry: 1, nopal: 1.2, roses: 0.7, blinds: 2 }[light] * scale + (light === "none" ? 0 : blurred * scale)
  const done = soft > 0 ? blur(field, size, Math.max(1, Math.round(soft)), goboRepeats(light)) : field
  // a shape out of focus spreads past where it ended: it is gone before the edge of the plate all the same
  if (!goboRepeats(light)) fadeOut(done, size)
  return Uint8Array.from(done, (v) => Math.round(255 * Math.min(1, Math.max(0, v))))
}

/** Takes a plate down to nothing along its edge */
function fadeOut(field: Float32Array, size: number) {
  const edge = size * 0.06
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) field[j * size + i]! *= smooth(0, edge, Math.min(i, j, size - 1 - i, size - 1 - j))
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

type Random = () => number

/** Darkens the pixel at (`x`, `y`) of a plate that closes on itself down to `by` */
const shader = (field: Float32Array, size: number) => (x: number, y: number, by: number) => {
  const at = (((Math.round(y) % size) + size) % size) * size + (((Math.round(x) % size) + size) % size)
  field[at] = Math.min(field[at]!, by)
}
type Shade = ReturnType<typeof shader>

/** A blade from (`x`, `y`) toward `turn`, that bends by `bend` over its length: widest a third of the way, then a long point */
function blade(shade: Shade, x: number, y: number, turn: number, long: number, wide: number, bend = 0) {
  let [px, py, way] = [x, y, turn]
  for (let a = 0; a <= long; a += 0.5) {
    const half = wide * Math.sin(Math.PI * (a / long) ** 0.6)
    for (let b = -half; b <= half; b += 0.5) shade(px - Math.sin(way) * b, py + Math.cos(way) * b, 0)
    px += Math.cos(way) * 0.5
    py += Math.sin(way) * 0.5
    way += (bend * 0.5) / long
  }
}

/**
 * Two depths of the same plant: one far from the table, whose shadow is large and soft, and one near, whose shadow is sharp. It is what makes a shadow of leaves look like one, since no two leaves of a tree are as far from the ground
 */
function paintLayers(field: Float32Array, size: number, seed: number, far: number, paint: (shade: Shade, random: Random, size: number, unit: number, count: number) => void) {
  const random = seeded(seed)
  const unit = size / 256
  const behind = new Float32Array(size * size).fill(1)
  paint(shader(behind, size), random, size, unit * 1.35, 2)
  const soft = blur(behind, size, Math.max(1, Math.round(far * unit)), true)
  field.fill(1)
  paint(shader(field, size), random, size, unit, 2)
  for (let i = 0; i < field.length; i++) field[i] = field[i]! * (0.25 + 0.75 * soft[i]!)
}

/** Fronds of a palm: a long rib that droops, with narrow leaflets on its two sides, longest in its middle */
function paintPalm(shade: Shade, random: Random, size: number, unit: number, count: number) {
  for (let n = 0; n < count; n++) {
    let x = random() * size
    let y = random() * size
    let turn = random() * Math.PI * 2
    const droop = (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.5)
    const steps = 34
    for (let k = 0; k < steps; k++) {
      const t = k / steps
      const long = (14 + 44 * Math.sin(Math.PI * (0.12 + 0.86 * t))) * unit
      const open = 1.15 - 0.75 * t
      for (const side of [-1, 1]) {
        // a leaflet here and there is torn or turned away
        if (random() < 0.07) continue
        blade(shade, x, y, turn + side * (open + (random() - 0.5) * 0.14), long * (0.88 + random() * 0.2), 1.7 * unit, -side * 0.35)
      }
      for (let a = 0; a < 5 * unit; a += 0.5) for (let b = -1; b <= 1; b += 0.5) shade(x + Math.cos(turn) * a - Math.sin(turn) * b * unit * (1 - t), y + Math.sin(turn) * a + Math.cos(turn) * b * unit * (1 - t), 0)
      x += Math.cos(turn) * 5 * unit
      y += Math.sin(turn) * 5 * unit
      turn += droop / steps
    }
  }
}

/** Bamboo: thin canes that lean a little, and sprays of long pointed leaves that hang from their twigs */
function paintBamboo(shade: Shade, random: Random, size: number, unit: number, count: number) {
  for (let n = 0; n < count; n++) {
    // a cane closes on itself from the top of the plate to its foot, so it stands straight but for a slow wave
    const middle = ((n + 0.25 + random() * 0.5) / count) * size
    const phase = random() * Math.PI * 2
    const lean = (y: number) => middle + 5 * unit * Math.sin((y / size) * Math.PI * 2 + phase)
    for (let y = 0; y < size; y += 0.5) {
      const joint = (y / size) * 4 + random() * 0.002
      const half = (Math.abs((joint % 1) - 0.5) < 0.012 ? 0.4 : 2.4) * unit
      for (let b = -half; b <= half; b += 0.5) shade(lean(y) + b, y, 0.1)
    }
    for (let spray = 0; spray < 7; spray++) {
      const y = random() * size
      const side = random() < 0.5 ? -1 : 1
      const reach = (14 + random() * 34) * unit
      const rise = -0.35 + random() * 0.5
      for (let a = 0; a < reach; a += 0.5) shade(lean(y) + side * a, y + rise * a, 0.1)
      const leaves = 4 + Math.floor(random() * 3)
      for (let k = 0; k < leaves; k++) {
        const from = reach * (0.55 + (0.45 * k) / leaves)
        blade(shade, lean(y) + side * from, y + rise * from, Math.PI / 2 - side * (0.15 + (1.1 * k) / leaves + random() * 0.25), (26 + random() * 20) * unit, (2.6 + random() * 1.2) * unit, side * 0.25)
      }
    }
  }
}

/** A limb from (`x`, `y`) toward `turn`, that thins from `wide` to a point over `long` and bends as a cherry's does, by small turns; `at` is told each step of it */
function limb(shade: Shade, random: Random, x: number, y: number, turn: number, long: number, wide: number, at: (x: number, y: number, turn: number, t: number) => void) {
  let way = turn
  let bend = 0
  for (let a = 0; a <= long; a += 0.5) {
    const t = a / long
    // it goes nearly straight, then turns a little at a knot, and always comes back to the way it grew
    if (random() < 0.02) way += (random() - 0.5) * 0.5 + (turn - way) * 0.5
    if (random() < 0.02) bend = (random() - 0.5) * 0.008
    way += bend
    const half = wide * (1 - 0.8 * t)
    for (let b = -half; b <= half; b += 0.5) shade(x - Math.sin(way) * b, y + Math.cos(way) * b, 0)
    at(x, y, way, t)
    x += Math.cos(way) * 0.5
    y += Math.sin(way) * 0.5
  }
}

/** A cherry blossom seen from above: five round petals, notched at their tips, about a small heart */
function blossom(shade: Shade, x: number, y: number, radius: number, turn: number) {
  for (let j = -radius; j <= radius; j += 0.5)
    for (let i = -radius; i <= radius; i += 0.5) {
      const r = Math.hypot(i, j) / radius
      const petal = Math.abs(((((Math.atan2(j, i) - turn) / (Math.PI * 2)) * 5 + 10) % 1) - 0.5) * 2
      // 1 in the middle of a petal, 0 between two
      const open = 1 - petal
      if (r < 0.2 + 0.8 * Math.sin(Math.PI * Math.min(0.5, open * 0.72)) - 0.14 * smooth(0.82, 1, open)) shade(x + i, y + j, 0)
    }
}

/** The branches of a cherry tree in blossom, which reach over the table from its left side: three of them near, sharp, and others behind, soft. It lies once: past its edges there is only light */
function paintCherry(field: Float32Array, size: number) {
  const random = seeded(12)
  const unit = size / 256
  const branch = (shade: Shade, y: number, turn: number, long: number, wide: number, grown: number) => {
    const flower = (x: number, y: number) => {
      const away = random() * Math.PI * 2
      const off = (2 + random() * 15) * unit * grown
      blossom(shade, x + Math.cos(away) * off, y + Math.sin(away) * off, (5.2 + random() * 1.6) * unit * grown, random() * Math.PI)
    }
    limb(shade, random, -4, y, turn, long, wide, (x, y, way, t) => {
      if (t > 0.35 && random() < 0.05 / unit) flower(x, y)
      if (t < 0.22 || t > 0.92 || random() > 0.02 / unit) return
      const side = random() < 0.5 ? -1 : 1
      limb(shade, random, x, y, way + side * (0.45 + random() * 0.4), long * (0.2 + random() * 0.24), wide * 0.42 * (1 - 0.5 * t), (x, y, _, t) => {
        if (t > 0.2 && random() < 0.055 / unit) flower(x, y)
      })
    })
  }
  paintOnce(
    field,
    size,
    4,
    (far) => {
      branch(far, 0.02 * size, 0.42, 150 * unit, 5 * unit, 1.4)
      branch(far, 0.78 * size, -0.2, 170 * unit, 5 * unit, 1.4)
    },
    (near) => {
      branch(near, 0.2 * size, 0.06, 215 * unit, 4.2 * unit, 1)
      branch(near, 0.56 * size, -0.1, 225 * unit, 4.6 * unit, 1)
      branch(near, 0.99 * size, -0.42, 235 * unit, 5.4 * unit, 1)
    },
  )
}

/** How much light comes round a plant into its own shadow, as it does in a room or outside: a shadow with none in it would be a drawing in black */
const THROUGH = 0.24

/** The same for a plant whose shadow falls among the cards: paler, so that it is felt more than it is seen (the owner, 2026-12-23: the shadows must be quieter) */
const THROUGH_QUIET = 0.3

/** A plant that lies once over the table, at two depths: what `far` paints is soft and pale, what `near` paints is sharp and dark, but for the light that comes `through` it. The light itself is a wide pool, that is gone before the edge of the plate */
function paintOnce(field: Float32Array, size: number, softness: number, far: (shade: Shade) => void, near: (shade: Shade) => void, through = THROUGH) {
  const inside = (into: Float32Array): Shade => {
    return (x, y, by) => {
      const [i, j] = [Math.round(x), Math.round(y)]
      if (i < 0 || j < 0 || i >= size || j >= size) return
      into[j * size + i] = Math.min(into[j * size + i]!, by)
    }
  }
  const behind = new Float32Array(size * size).fill(1)
  far(inside(behind))
  const soft = blur(behind, size, Math.max(1, Math.round((softness * size) / 256)), false)
  field.fill(1)
  near(inside(field))
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const r = (Math.abs((i + 0.5) / size - 0.5) ** 3 + Math.abs((j + 0.5) / size - 0.5) ** 3) ** (1 / 3)
      field[j * size + i] = (through + (1 - through) * field[j * size + i]!) * (0.45 + 0.55 * soft[j * size + i]!) * (1 - smooth(0.3, 0.48, r))
    }
}

/** A pad of a prickly pear that grows from (`x`, `y`) toward `turn`: an egg, wider at its far end, with a few short spines on its edge */
function pad(shade: Shade, random: Random, x: number, y: number, turn: number, long: number, wide: number, unit: number) {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const half = (t: number) => wide * Math.sin(Math.PI * t ** 1.25) ** 0.62
  for (let a = 0; a <= long; a += 0.5) {
    const h = half(a / long)
    for (let b = -h; b <= h; b += 0.5) shade(x + cos * a - sin * b, y + sin * a + cos * b, 0)
  }
  for (let n = 0; n < 15; n++) {
    const t = 0.16 + 0.8 * random()
    const side = random() < 0.5 ? -1 : 1
    const h = half(t) * side
    const way = turn + side * (Math.PI / 2 - 1.3 * (t - 0.4)) + (random() - 0.5) * 0.5
    for (let a = 0; a < (2.2 + random() * 1.8) * unit; a += 0.5) shade(x + cos * long * t - sin * h + Math.cos(way) * a, y + sin * long * t + cos * h + Math.sin(way) * a, 0.2)
  }
}

/** A pad of a prickly pear in its place: how far from the way its parent grows it leaves the rim, how long it is, and the pads that grow out of it. A pad with none carries `fruit`, at these places of its rim */
type Pad = { away: number; long: number; grown?: readonly Pad[]; fruit?: readonly number[] }

/** Two prickly pears, laid out by hand: few pads, each one apart from the next, or the shadow is a heap that nobody reads as one */
const PEAR: Pad = {
  away: 0,
  long: 40,
  grown: [
    { away: -0.85, long: 32, grown: [{ away: -0.5, long: 23, fruit: [-0.7, 0.1, 0.8] }, { away: 0.55, long: 25, fruit: [-0.3, 0.5] }] },
    { away: 0.75, long: 34, grown: [{ away: -0.35, long: 26, fruit: [-0.6, 0.2] }, { away: 0.8, long: 22, fruit: [-0.5, 0.3, 0.9] }] },
  ],
}
const YOUNG_PEAR: Pad = { away: 0, long: 34, grown: [{ away: -0.7, long: 26, fruit: [-0.4, 0.4] }, { away: 0.75, long: 28, fruit: [-0.6, 0.1, 0.7] }] }

/** A prickly pear that grows from (`x`, `y`) toward `turn`: pads out of one another, the last ones with their fruit on the rim */
function pear(shade: Shade, random: Random, x: number, y: number, turn: number, unit: number, { long: units, grown = [], fruit = [] }: Pad) {
  const long = units * unit
  pad(shade, random, x, y, turn, long, long * 0.32, unit)
  // a point of the rim, `away` from the way the pad grows
  const rim = (away: number) => {
    const [along, across] = [long * (0.6 + 0.38 * Math.cos(away)), long * 0.32 * Math.sin(away)]
    return { x: x + Math.cos(turn) * along - Math.sin(turn) * across, y: y + Math.sin(turn) * along + Math.cos(turn) * across }
  }
  for (const away of fruit) {
    const from = rim(away)
    const way = turn + away
    for (let a = -1; a <= 5 * unit; a += 0.5) {
      const h = 2.1 * unit * Math.sqrt(Math.max(0, 1 - ((a - 2 * unit) / (3 * unit)) ** 2))
      for (let b = -h; b <= h; b += 0.5) shade(from.x + Math.cos(way) * a - Math.sin(way) * b, from.y + Math.sin(way) * a + Math.cos(way) * b, 0)
    }
  }
  for (const child of grown) {
    const from = rim(child.away)
    pear(shade, random, from.x, from.y, turn + child.away * 0.8, unit, child)
  }
}

/** An agave: thick blades that open in a fan from its heart at (`x`, `y`), each with a long point and small teeth */
function agave(shade: Shade, random: Random, x: number, y: number, from: number, to: number, long: number, unit: number, blades: number) {
  for (let n = 0; n < blades; n++) {
    const share = n / (blades - 1)
    const reach = long * (0.78 + 0.22 * Math.sin(Math.PI * share)) * (0.9 + random() * 0.16)
    let [px, py, way] = [x, y, from + (to - from) * share + (random() - 0.5) * 0.08]
    const bend = (share - 0.5) * 0.5 + (random() - 0.5) * 0.2
    for (let a = 0; a <= reach; a += 0.5) {
      const t = a / reach
      const half = 7.4 * unit * (0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, t * 1.35))) * (1 - t ** 2.4)
      const tooth = t > 0.15 && t < 0.86 && (a / (6.5 * unit)) % 1 < 0.16 ? 1.6 * unit : 0
      for (let b = -half - tooth; b <= half + tooth; b += 0.5) shade(px - Math.sin(way) * b, py + Math.cos(way) * b, 0)
      px += Math.cos(way) * 0.5
      py += Math.sin(way) * 0.5
      way += (bend * 0.5) / reach
    }
  }
}

/** A courtyard in Mexico: a prickly pear that climbs along the left of the table and an agave that opens at its near right, their middles left to the light. It lies once */
function paintNopal(field: Float32Array, size: number) {
  const random = seeded(23)
  const unit = size / 256
  paintOnce(
    field,
    size,
    4,
    (far) => {
      agave(far, random, 0.68 * size, 0.2 * size, 0.2, 2.95, 46 * unit, 0.62 * unit, 9)
      pear(far, random, 0.44 * size, 0.24 * size, -1.45, 0.7 * unit, YOUNG_PEAR)
    },
    (near) => {
      pear(near, random, 0.2 * size, 0.8 * size, -1.45, unit, PEAR)
      agave(near, random, 0.68 * size, 0.79 * size, -3.0, -0.15, 62 * unit, 0.56 * unit, 13)
    },
    THROUGH_QUIET,
  )
}

/** A leaf of a rose: an oval with a point and a toothed edge, its vein letting a thread of light through */
function roseLeaf(shade: Shade, x: number, y: number, turn: number, long: number, unit: number) {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  for (let a = 0; a <= long; a += 0.5) {
    const t = a / long
    const half = long * 0.33 * Math.sin(Math.PI * t ** 0.8) ** 0.8 + 0.7 * unit * (((t * 8) % 1) - 0.5) * (t < 0.92 ? 1 : 0)
    for (let b = -half; b <= half; b += 0.5) shade(x + cos * a - sin * b, y + sin * a + cos * b, 0)
  }
}

/** A rose, open: petals in turns about its heart, each one a wide round lobe, with a thin light between one turn and the next where they are thin enough */
function rose(shade: Shade, random: Random, x: number, y: number, radius: number) {
  const turn = random() * Math.PI * 2
  const lobes = Array.from({ length: 6 }, (_, n) => ({ way: turn + (n / 6) * Math.PI * 2 + (random() - 0.5) * 0.35, big: 0.5 + random() * 0.1 }))
  for (let j = -radius * 1.1; j <= radius * 1.1; j += 0.5)
    for (let i = -radius * 1.1; i <= radius * 1.1; i += 0.5) {
      const petal = lobes.some(({ way, big }) => Math.hypot(i / radius - Math.cos(way) * 0.48, j / radius - Math.sin(way) * 0.48) < big)
      if (!petal) continue
      const r = Math.hypot(i, j) / radius
      // a spiral, broken: the edges of the petals that lie over one another
      const spiral = (r * 3.1 - (Math.atan2(j, i) - turn) / (Math.PI * 2) + 9) % 1
      const edge = r > 0.16 && r < 0.86 && spiral < 0.27 && Math.sin(5 * Math.atan2(j, i) + r * 9 + turn) > -0.55
      shade(x + i, y + j, edge ? 0.5 : 0)
    }
}

/** A climbing rose at a window: long stems that bend over the table from its right side, with their leaves by five and a few open roses. It lies once */
function paintRoses(field: Float32Array, size: number) {
  const random = seeded(5)
  const unit = size / 256
  const spray = (shade: Shade, x: number, y: number, turn: number, long: number, grown: number) => {
    // a stalk with a leaf at its end and two pairs along it
    const at = (a: number) => ({ x: x + Math.cos(turn) * a, y: y + Math.sin(turn) * a })
    for (let a = 0; a < long; a += 0.5) for (let b = -0.5; b <= 0.5; b += 0.5) shade(at(a).x - Math.sin(turn) * b * unit, at(a).y + Math.cos(turn) * b * unit, 0.1)
    roseLeaf(shade, at(long).x, at(long).y, turn, 14 * unit * grown, unit)
    for (const share of [0.42, 0.82]) for (const side of [-1, 1]) roseLeaf(shade, at(long * share).x, at(long * share).y, turn + side * (0.95 + random() * 0.2), (10.5 + 2 * share) * unit * grown, unit)
  }
  const stem = (shade: Shade, x: number, y: number, turn: number, long: number, grown: number, roses: number[]) => {
    const blooms = [...roses]
    let next = 0.08
    let side = 1
    limb(shade, random, x, y, turn, long, 2.1 * unit * grown, (x, y, way, t) => {
      if (random() < 0.05 / unit) for (let a = 0; a < 3.4 * unit; a += 0.5) shade(x + Math.cos(way + side * 1.2) * a, y + Math.sin(way + side * 1.2) * a, 0)
      if (t > next) {
        spray(shade, x, y, way + side * (0.75 + random() * 0.4), (17 + random() * 7) * unit * grown, grown)
        side = -side
        next += 0.13 + random() * 0.05
      }
      if (blooms.length && t >= blooms[0]!) {
        blooms.shift()
        const off = side * (1.1 + random() * 0.4)
        const reach = 15 * unit * grown
        for (let a = 0; a < reach; a += 0.5) for (let b = -1; b <= 1; b += 0.5) shade(x + Math.cos(way + off) * a - Math.sin(way + off) * b * unit, y + Math.sin(way + off) * a + Math.cos(way + off) * b * unit, 0)
        rose(shade, random, x + Math.cos(way + off) * reach, y + Math.sin(way + off) * reach, (16 + random() * 3.5) * unit * grown)
      }
    })
  }
  paintOnce(
    field,
    size,
    4,
    (far) => {
      stem(far, size, 0.5 * size, 2.75, 150 * unit, 1.35, [0.45, 0.98])
      stem(far, 0.1 * size, 0, 1.1, 110 * unit, 1.35, [0.7])
    },
    (near) => {
      stem(near, size, 0.12 * size, 2.95, 190 * unit, 1, [0.3, 0.66, 0.99])
      stem(near, size, 0.86 * size, 3.3, 200 * unit, 1, [0.42, 0.99])
      stem(near, 0, 0.6 * size, -0.35, 80 * unit, 1, [0.98])
    },
    THROUGH_QUIET,
  )
}

/** Under a tall tree: each gap between its leaves draws the round image of the sun, large and faint or small and clear, in drifts where the tree is thin. It repeats */
function paintCanopy(field: Float32Array, size: number) {
  const random = seeded(29)
  const unit = size / 256
  field.fill(0.06)
  for (let drift = 0; drift < 26; drift++) {
    const cx = random() * size
    const cy = random() * size
    const spread = (14 + random() * 26) * unit
    for (let n = 0; n < 15; n++) {
      const way = random() * Math.PI * 2
      const off = spread * Math.sqrt(random())
      const x = cx + Math.cos(way) * off
      const y = cy + Math.sin(way) * off
      const radius = (3 + 9 * random() ** 1.6) * unit
      const light = 0.22 + 0.4 * random()
      for (let j = Math.floor(y - radius); j <= y + radius; j++)
        for (let i = Math.floor(x - radius); i <= x + radius; i++) {
          const d = Math.hypot(i - x, j - y) / radius
          if (d >= 1) continue
          const at = (((j % size) + size) % size) * size + (((i % size) + size) % size)
          // two lights that cross add up, and never go past the sun
          field[at] = 1 - (1 - field[at]!) * (1 - light * (1 - smooth(0.7, 1, d)))
        }
    }
  }
}

/** The net of light under moving water: bright where a point is as near to one cell as to the next. It repeats */
function paintWater(field: Float32Array, size: number) {
  cellsOf(size, 6, 7, (at, first, second) => {
    field[at] = (1 - smooth(0, 0.4, second - first)) ** 1.6
  })
}

/** Goes through the pixels of a plate strewn with `cells` by `cells` points, which closes on itself: how far the nearest point and the next one are, in cells */
function cellsOf(size: number, cells: number, seed: number, paint: (at: number, first: number, second: number) => void) {
  const random = seeded(seed)
  const points = Array.from({ length: cells * cells }, (_, n) => ({ x: (n % cells) + 0.15 + random() * 0.7, y: Math.floor(n / cells) + 0.15 + random() * 0.7 }))
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) / size) * cells
      const y = ((j + 0.5) / size) * cells
      let first = 9
      let second = 9
      for (const point of points) {
        const dx = Math.abs(point.x - x)
        const dy = Math.abs(point.y - y)
        const d = Math.hypot(Math.min(dx, cells - dx), Math.min(dy, cells - dy))
        if (d < first) [first, second] = [d, first]
        else if (d < second) second = d
      }
      paint(j * size + i, first, second)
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
