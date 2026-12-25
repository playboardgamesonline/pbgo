import { Quaternion, Vector3 } from "three"
import type { CardSize } from "../card/geometry"
import { fan } from "../layout"
import { type Pose, RESTING_HEIGHT } from "../pose"

const UP = new Vector3(0, 1, 0)

/**
 * How the cards another player holds are laid: a small hand, close together, that stands straight up on the table on a very slight arc that bulges toward the middle of the table, with its backs to it, in the frame of the player's seat, so that the viewer can tell how many cards a player has
 * and nothing more. A plain object that a debug panel edits; every number is read on a render.
 */
export const HELD_FAN_SETTINGS = {
  /** The distance between the feet of two neighbouring cards, in world units: small, so that the cards overlap and only an edge of each shows, which is how a hand is held */
  gap: 0.13,
  /** The scale of a card of the hand */
  scale: 0.68,
  /** How far the cards lean from standing straight, toward their owner, in radians, at a seat the viewer sees from the front (across the table): 0 is straight up, which is how the cards stand by default. A game that wants its hands to lean back, to show their backs to a camera that looks down on the table, gives more */
  lean: 0,
  /** The same at a seat at the side, which the viewer sees edge on: a lean there shows more of the backs to the camera that looks down on them, and the cards stand straight by default as at every seat. Between the two, the lean follows the seat */
  sideLean: 0,
  /** How much each card turns about its own foot per card from the middle, in radians: the cards open at the top while their feet stay together, as a hand does */
  roll: 0.1,
  /** How far the row of cards bends, in radians per card from the middle: the feet stand on a circle that bulges toward the middle of the table, the distance between two of them along it still `gap`, and each card turns about the vertical to face away from the centre of that circle, so the hand
   * looks held and not set out with a rule. Small: 0 is a straight row */
  arc: 0.05,
  /** How far, in world units, each card lies nearer the viewer than the one on its left, so that the cards overlap from the left, the deepest, to the right, the nearest: not the one in the middle in front of the others. It must beat the arc, which brings the middle of the row nearest the middle of the
   * table (the least that keeps the order at every table is about 0.045 for no arc, 0.09 for an arc of 0.06 and 0.105 for 0.08: `held-fan.test.ts` keeps it) */
  stack: 0.09,
  /** The small round shadow under the hand: how far it reaches for no card, how much more for each, and how dark it is at its middle */
  shadowBase: 0.45,
  shadowPerCard: 0.07,
  shadowOpacity: 0.26,
}
export type HeldFanSettings = typeof HELD_FAN_SETTINGS

/**
 * How big a card another player holds is, as a share of a card that lies on the table (a card played, a pile): 0.8. The cards that are played are what the table is about, so they read first, and a hand that stands is a count, which reads at a smaller size.
 * A board whose cards on the table change size with the number of players gives its held hands `heldFanFor` of that size, and the ratio holds at every table
 */
export const HELD_CARD_RATIO = 0.8

/**
 * `settings` (the kit's by default, which the debug panel edits, read live) for a table whose cards lie at `tableScale`: the cards held at `HELD_CARD_RATIO` of it, and the reach of the shadow under the hand following the size of the cards. Every other number is the settings'
 */
export function heldFanFor(tableScale: number, settings: HeldFanSettings = HELD_FAN_SETTINGS): HeldFanSettings {
  return new Proxy(settings, {
    get: (target, key) => {
      const value = target[key as keyof HeldFanSettings]
      const scale = tableScale * HELD_CARD_RATIO
      if (key === "scale") return scale
      return key === "shadowBase" || key === "shadowPerCard" ? value * (scale / target.scale) : value
    },
  })
}

type Knob = [label: string, min: number, max: number, step: number]

/** The knobs a debug panel can offer for `HELD_FAN_SETTINGS`, one for each of its fields */
export const HELD_FAN_FIELDS = {
  gap: ["spacing of the feet", 0.02, 0.6, 0.005],
  scale: ["card size", 0.3, 1, 0.01],
  lean: ["lean back (across)", 0, 1.4, 0.01],
  sideLean: ["lean back (side)", 0, 1.4, 0.01],
  roll: ["fan", 0, 0.4, 0.005],
  arc: ["arc (bend per card)", 0, 0.4, 0.005],
  stack: ["overlap depth", 0, 0.2, 0.005],
  shadowBase: ["shadow: base", 0, 2, 0.01],
  shadowPerCard: ["shadow: per card", 0, 0.4, 0.005],
  shadowOpacity: ["shadow: darkness", 0, 1, 0.01],
} satisfies Record<keyof HeldFanSettings, Knob>

/** The knobs of the hands of a game whose held cards follow the cards of its table (`heldFanFor`): all of `HELD_FAN_FIELDS` but the size of the card, which is not a knob there */
export const HELD_HAND_FIELDS: Record<string, Knob> = Object.fromEntries(Object.entries(HELD_FAN_FIELDS).filter(([key]) => key !== "scale"))

/**
 * The slots of a hand of `count` cards held by a player, in the frame of their seat (`seats`, turned toward the middle of the table, the same frame their name stands in): a small fan of backs that stands straight up, its feet close together on a very slight arc that bulges toward the
 * middle of the table and its tops open (each card turns in its own plane, so it stays vertical), the cards overlapping from the left of the viewer, the deepest, to the right, the nearest. `yaw` is the yaw of the frame: it says how far the seat is seen from the side, which leans the cards back
 * more when the settings give a lean, and which way the viewer's left lies along the hand.
 */
export function heldFan(count: number, yaw: number, card: CardSize, S: HeldFanSettings = HELD_FAN_SETTINGS): Pose[] {
  // A face-down card is straight up with a tilt of -pi/2, and leans toward its owner as the tilt grows
  const side = Math.sin(yaw) ** 2
  const lean = S.lean + (S.sideLean - S.lean) * side
  // The roll of a face-down card is about its own normal, which looks toward its owner: to open the tops the way a hand does, the cards on the owner's right lean to the right, which is a roll the other way from the one that turns a fan of cards lying face down
  const slots = fan(count, { gap: S.gap, y: RESTING_HEIGHT, foot: card.height, tilt: -Math.PI / 2 + lean, roll: -S.roll, face: "down", scale: S.scale })
  // The row bends: the feet stand on a circle that bulges toward -z, the middle of the table, the distance between two of them along it still `gap`, and each card turns about the vertical, about its foot, to face away from the centre of the circle. A card is turned in its own plane first (the
  // roll) and about the vertical after, so it stays vertical
  const half = (card.height * S.scale) / 2
  const bent = slots.map((slot, i) => {
    if (S.arc === 0) return slot
    const angle = (i - (count - 1) / 2) * S.arc
    const radius = S.gap / S.arc
    const foot = slot.position.clone().addScaledVector(UP.clone().applyQuaternion(slot.quaternion), -half)
    foot.set(radius * Math.sin(angle), foot.y, radius * (1 - Math.cos(angle)))
    const quaternion = new Quaternion().setFromAxisAngle(UP, -angle).multiply(slot.quaternion)
    return { ...slot, position: foot.addScaledVector(UP.clone().applyQuaternion(quaternion), half), quaternion }
  })
  // The viewer's right is the nearest: the frame's z is toward the owner, which is away from the viewer across the table and toward them at a seat in front, and the viewer's right is the first card or the last by the way the frame turns, so the step is by the square of the cosine. At a seat on a side
  // that leaves almost nothing between two cards, which the bend turns a little from one another, so they would cross: the step, unless it is turned off with a `stack` of 0, is never less than what keeps them apart over their whole width (half a card times the angle between them, and the slope of the arc, which brings one toward the other)
  const apart = ((card.width * S.scale) / 2) * Math.sin(S.arc) + S.gap * Math.sin((S.arc * (count - 1)) / 2) + 0.005
  const step = S.stack === 0 ? 0 : Math.max(S.stack * Math.cos(yaw) ** 2, apart)
  return bent.map((slot, i) => ({ ...slot, position: slot.position.add(new Vector3(0, 0, (i - (count - 1) / 2) * step)) }))
}

/** The small round shadow under a hand of `count` cards: `radius` and `opacity` for a `HandShadow`, the shape `HeldHand` takes. Both read the settings when they are asked, so a knob of the debug panel moves them */
export function heldShadow(S: HeldFanSettings = HELD_FAN_SETTINGS): { radius: (count: number) => number; opacity: number } {
  return {
    radius: (count) => S.shadowBase + S.shadowPerCard * count,
    get opacity() {
      return S.shadowOpacity
    },
  }
}
