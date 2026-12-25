// The motion language of the table: durations, curves, springs, distances, staggers and lights that every game reads, so that a card is hovered, picked, thrown and lit the same way at every table. A style is one full set of these
// numbers; the motion lab of the docs plays each style on the same table so that the owner picks one, which then becomes the kit's. Pure: no three.js and no React. `motion.test.ts` holds it.

import { bezierName, CURVES } from "@pbgo/core/components/game/easing"
import type { CARD_STATE_SETTINGS } from "../card/states"
import type { CardMotion } from "../card/look"
import type { CARD_SETTINGS } from "../card/settings"

/**
 * A spring as the kit's `springStep` takes it: `settle` is its period, in seconds (the smaller, the snappier), and `bounce` how far it overshoots, 0 (none, it glides there) to 1. A spring of the table answers the pointer: it can be
 * turned back mid-way and keeps its speed, which a curve of a fixed time cannot.
 */
export type Spring = { settle: number; bounce: number }

/** A curve as CSS writes it: the four numbers of a cubic Bézier */
export type Curve = readonly [number, number, number, number]

/**
 * One style of motion, every number of it.
 *
 * - `hover`, `select`: how far a card rises under the pointer and once picked, as a share of its height (the same on a big card of a hand and a small card of the table); `rise` the spring it rises on, `fall` the one it goes back down on.
 * - `light`: how fast a light comes on and goes (seconds), and how lit a card is in each state, 0 to 1. One colour for each meaning (the game's `UI_THEME.card`): the accent says "you can act here", the text colour "this one is held".
 * - `travel`: a card that crosses the table: its curve, the least and the most seconds it takes (with the distance between), how high it arches, how much it swells, how far it turns on the way.
 * - `land`: how much a card that lands is squashed before it settles; `turn` the seconds a card takes to turn over, and how high it hops as it does.
 * - `stagger`: the seconds between two things that come one after the other (the places a card can go, a deal), and the most a whole row takes.
 */
export type MotionStyle = {
  name: string
  hover: number
  select: number
  rise: Spring
  fall: Spring
  press: number
  light: { on: number; off: number; targetable: number; hover: number; pressed: number; selected: number; opacity: number }
  travel: { curve: Curve; least: number; most: number; perUnit: number; arch: number; swell: number; turn: number; fold: number }
  land: number
  turn: { seconds: number; hop: number }
  stagger: { step: number; most: number; deal: number }
}

const LIGHT = { on: 0.08, off: 0.16, targetable: 0.3, hover: 0.55, pressed: 0.7, selected: 0.65, opacity: 0.5 }

/** The styles of motion the owner chooses from. Each is calm: none of them makes a card jump */
export const MOTION_STYLES = {
  /** Soft: everything glides, nothing bounces, the flights take their time and land without a squash. The quietest */
  soft: {
    name: "Soft",
    hover: 0.04,
    select: 0.1,
    rise: { settle: 0.5, bounce: 0.02 },
    fall: { settle: 0.55, bounce: 0 },
    press: 0.98,
    light: { ...LIGHT, on: 0.12, off: 0.24 },
    travel: { curve: [0.45, 0, 0.2, 1], least: 0.75, most: 1.05, perUnit: 0.03, arch: 0.3, swell: 0.02, turn: 0, fold: 0.015 },
    land: 0,
    turn: { seconds: 0.35, hop: 0.15 },
    stagger: { step: 0.06, most: 0.36, deal: 0.13 },
  },
  /** Precise: short and exact, as a well-made mechanism: a card goes where it is sent and stops dead, with no overshoot */
  precise: {
    name: "Precise",
    hover: 0.04,
    select: 0.1,
    rise: { settle: 0.3, bounce: 0 },
    fall: { settle: 0.34, bounce: 0 },
    press: 0.97,
    light: LIGHT,
    travel: { curve: [0.2, 0, 0, 1], least: 0.55, most: 0.8, perUnit: 0.025, arch: 0.25, swell: 0, turn: 0, fold: 0.01 },
    land: 0,
    turn: { seconds: 0.24, hop: 0.12 },
    stagger: { step: 0.035, most: 0.21, deal: 0.1 },
  },
  /** Supple: a soft spring, a hair past its place and back, as a card held between two fingers; flights that leave smoothly and land with a small give */
  supple: {
    name: "Supple",
    hover: 0.05,
    select: 0.11,
    rise: { settle: 0.34, bounce: 0.25 },
    fall: { settle: 0.48, bounce: 0 },
    press: 0.97,
    light: { ...LIGHT, off: 0.2 },
    travel: { curve: CURVES.travel, least: 0.7, most: 0.95, perUnit: 0.025, arch: 0.4, swell: 0.03, turn: 0.08, fold: 0.02 },
    land: 0.15,
    turn: { seconds: 0.14, hop: 0.22 },
    stagger: { step: 0.05, most: 0.3, deal: 0.12 },
  },
  /** Cinematic: slow and wide, made to be watched: high arcs, long ease in and out, a deal that is seen card by card */
  cinematic: {
    name: "Cinematic",
    hover: 0.04,
    select: 0.1,
    rise: { settle: 0.6, bounce: 0.06 },
    fall: { settle: 0.65, bounce: 0 },
    press: 0.98,
    light: { ...LIGHT, on: 0.16, off: 0.3 },
    travel: { curve: [0.65, 0, 0.35, 1], least: 0.95, most: 1.3, perUnit: 0.03, arch: 0.6, swell: 0.04, turn: 0.12, fold: 0.03 },
    land: 0.1,
    turn: { seconds: 0.45, hop: 0.3 },
    stagger: { step: 0.08, most: 0.48, deal: 0.18 },
  },
} as const satisfies Record<string, MotionStyle>

export type MotionStyleName = keyof typeof MOTION_STYLES

/** The kit's style, the owner's pick in the motion lab (2026-12-14): Supple. `CARD_STATE_SETTINGS`, `CARD_SETTINGS` and `CARD_MOTION` hold its numbers, which `motion.test.ts` keeps equal */
export const MOTION: MotionStyle = MOTION_STYLES.supple

/**
 * How a card stands for the player in a style, for a game's `CardLook` (`states`): it rises under the pointer and once picked on the style's springs and comes back down on its `fall`; it dips when pressed. No card grows: a card that grows
 * hides the ones beside it. The light comes on quickly and goes a little slower, so that a pointer that sweeps a hand leaves no flicker, and no light breathes: what can be chosen is said once, and a press beside it swells it once
 * (`missFlare`). For a visitor who asks for less motion, the light alone says a card is under the pointer.
 */
export function cardStatesOf(style: MotionStyle = MOTION): Partial<typeof CARD_STATE_SETTINGS> {
  return {
    interactiveBloom: style.light.targetable,
    hoverBloom: style.light.hover,
    pressedBloom: style.light.pressed,
    selectedBloom: style.light.selected,
    bloomOpacity: style.light.opacity,
    bloomPulse: 0,
    hoverLift: style.hover,
    hoverScale: 1,
    selectedLift: style.select,
    selectedScale: 1,
    pressedScale: style.press,
    bloomSettle: style.light.on,
    bloomSettleOut: style.light.off,
    liftSettle: style.rise.settle,
    liftBounce: Math.max(0.001, style.rise.bounce),
    liftSettleOut: style.fall.settle,
    liftBounceOut: style.fall.bounce,
    reducedHoverLift: 0,
  }
}

/** How a card crosses the table in a style, for `CARD_SETTINGS`; and, for a visitor who asks for less motion, the card is where it lands at once and lights up there */
export function flightOf(style: MotionStyle = MOTION): Partial<typeof CARD_SETTINGS> {
  return {
    easing: bezierName(style.travel.curve),
    flightDuration: 1,
    flightHeight: style.travel.arch,
    flightLeast: style.travel.least,
    flightMost: style.travel.most,
    flightPerUnit: style.travel.perUnit,
    flightBase: style.travel.least - 0.05,
    flightTurn: style.travel.turn,
    flightSwell: style.travel.swell,
    foldable: style.travel.fold,
    reducedJump: 1,
  }
}

/** How a card lands and turns over in a style, for a game's `CardLook` (`motion`) */
export function cardMotionOf(style: MotionStyle = MOTION): CardMotion {
  return { land: style.land, hop: style.turn.hop, turn: style.turn.seconds }
}

export const MOTION_CARD_STATES = cardStatesOf()
export const MOTION_FLIGHT = flightOf()
export const MOTION_CARD_MOTION = cardMotionOf()

/**
 * The seconds the item at `index` of `count` waits after the first: `step` apart, and closer when the row would take longer than `most`, so that a long row comes in as fast as a short one. A row is read in the order of its items, so a
 * game orders them the way the eye should travel (from the card that was pressed outward, for the places it can go).
 */
export function staggerOf(index: number, count: number, { step, most }: { step: number; most: number } = MOTION.stagger): number {
  if (count <= 1 || index <= 0) return 0
  const spacing = Math.min(step, most / (count - 1))
  return Math.min(index, count - 1) * spacing
}

/**
 * The clock of the table's motion: `scale` slows down (under 1) or speeds up everything that moves on the table, for the motion lab's slow motion. Read on every frame by the card, the aura and the veil, never written by a game.
 */
export const MOTION_CLOCK = { scale: 1 }

/** The seconds of a frame on the clock of the table's motion */
export const motionDt = (dt: number) => dt * MOTION_CLOCK.scale
