// The shadow a card casts on the table, in proportion to how high it is: a card that lies on the table casts none, a pile a soft one that grows with it, a card in the air a wide and faint one. Pure, so that it is tested without a canvas.

/** What a shadow is at a height: how dark (0 to 1), how much wider than the card it is drawn (1: the size of its picture) and how far it lies from under the card, away from the light, in world units */
export type Cast = { opacity: number; grow: number; shift: number }

/** The height, above where a card rests, at which the shadow has half its darkness: about a pile of twenty cards */
const HALF = 0.35
/** How much the shadow widens for each world unit of height, and the most it does */
const WIDEN = 0.22
const WIDEST = 1.6
/** How far the shadow slides from under the card for each world unit of height, and the most it does */
const SLIDE = 0.18
const FARTHEST = 0.6
/** A card higher than this is no longer over the table but in front of the eye, in a hand held to the screen: its shadow fades out over the next stretch */
const AWAY = { from: 2.6, over: 1 }

/** The shadow of a card whose middle is `height` above where it rests on the table, for a shadow as dark as `strength` at the most */
export function castAt(height: number, strength: number): Cast {
  const h = Math.max(0, height)
  const near = Math.max(0, 1 - Math.max(0, h - AWAY.from) / AWAY.over)
  return { opacity: strength * (h / (h + HALF)) * near, grow: Math.min(WIDEST, 1 + h * WIDEN), shift: Math.min(FARTHEST, h * SLIDE) }
}

type Top = { owner: number; x: number; z: number; height: number; at: number }

/** The size of the squares of the table the cards are filed in: each square keeps the highest card that lies in it */
const SQUARE = 0.5
/** How near two cards are, in world units, to be cards of one pile: nearer than the narrowest card is wide, so two cards side by side are not */
const TOGETHER = 0.45
/** Seconds after which what a square holds is forgotten: its card has left, or is no longer drawn */
const STALE = 0.15

const tops = new Map<string, Top>()
let owners = 0

/** A number for a card, which it asks `isTop` with */
export const castOwner = () => ++owners

/** Whether `a` is above `b`: higher, or as high and made later */
const above = (a: { owner: number; height: number }, b: { owner: number; height: number }) => a.height > b.height || (a.height === b.height && a.owner > b.owner)

/**
 * Whether the card `owner`, at (`x`, `z`) and `height`, is the highest of the cards that lie where it does, at the time `now` (seconds): every card asks on every frame, and only the highest of a pile casts the pile's shadow, or a pile of forty would cast forty.
 * The answer is a frame late when a card takes the top from another, which is not seen.
 */
export function isTop(owner: number, x: number, z: number, height: number, now: number): boolean {
  const cx = Math.round(x / SQUARE)
  const cz = Math.round(z / SQUARE)
  const me = { owner, height }
  let top = true
  for (let dx = -1; dx <= 1 && top; dx++) {
    for (let dz = -1; dz <= 1 && top; dz++) {
      const other = tops.get(`${cx + dx}:${cz + dz}`)
      if (!other || other.owner === owner || now - other.at > STALE) continue
      if (Math.hypot(other.x - x, other.z - z) < TOGETHER && above(other, me)) top = false
    }
  }
  const key = `${cx}:${cz}`
  const held = tops.get(key)
  if (!held || held.owner === owner || now - held.at > STALE || above(me, held)) tops.set(key, { owner, x, z, height, at: now })
  return top
}

/** Forgets every pile: for a test */
export const forgetTops = () => tops.clear()
