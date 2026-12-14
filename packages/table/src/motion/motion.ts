// The motion language of the table: one set of durations, curves, springs, distances, staggers and lights that every game reads, so that a card is hovered, picked, thrown and lit the same way at every table. Pure: no three.js and no React.
// `motion.test.ts` holds it. What a card reads of it goes through `MOTION_CARD_STATES`, `MOTION_FLIGHT` and `MOTION_CARD_MOTION`, which a game gives its `CardLook` and `CARD_SETTINGS` (the playground's motion lab shows them side by side with a game's own).

import { CURVES } from "@pbgo/core/components/game/easing"
import type { CARD_STATE_SETTINGS } from "../card/states"
import type { CardMotion } from "../card/look"
import type { CARD_SETTINGS } from "../card/settings"

/**
 * A spring as the kit's `springStep` takes it: `settle` is its period, in seconds (the smaller, the snappier), and `bounce` how far it overshoots, 0 (none, it glides there) to 1. A spring of the table answers the pointer: it can be
 * turned back mid-way and keeps its speed, which a curve of a fixed time cannot.
 */
export type Spring = { settle: number; bounce: number }

/**
 * The motion language, in seconds, shares of a card's height and multipliers.
 *
 * - Durations: `instant` is the answer to a press, `quick` a light that comes on, `base` a state that changes, `gentle` something that comes in or goes, `travel` a card that crosses the table (the least and the most: a far card takes longer).
 * - Curves: the four of `CURVES` (core's easing), the same numbers as CSS.
 * - Springs: `snap` takes a card up under the pointer and when it is picked (the eye sees it rise at once, a hair past its place, and stop), `release` lets it back down with no bounce, `land` is the settle of a card that lands.
 * - Distances: a share of the card's height, the same on a big card of a hand and a small card of the table, so that both move the same way on the screen.
 * - Stagger: the seconds between two things that come one after the other, and the most a whole row takes, whatever its length.
 * - Light: how far a card or a zone is lit in each state, 0 to 1. One colour for each meaning (the game's `UI_THEME.card`), and the strength says the state.
 */
export const MOTION = {
  duration: { instant: 0.08, quick: 0.16, base: 0.24, gentle: 0.36, travel: { least: 0.62, most: 0.9, perUnit: 0.025 } },
  curve: CURVES,
  spring: {
    snap: { settle: 0.32, bounce: 0.3 },
    release: { settle: 0.4, bounce: 0 },
    land: { settle: 0.3, bounce: 0.2 },
  },
  distance: { hover: 0.05, select: 0.12, press: 0.97, travelArch: 0.4, travelSwell: 0.03 },
  stagger: { step: 0.04, most: 0.24 },
  light: { targetable: 0.32, hover: 0.6, pressed: 0.75, selected: 0.7, opacity: 0.5, dim: 0.33 },
} as const

/**
 * How a card stands for the player in the motion language, for a game's `CardLook` (`states`): under the pointer it rises a twentieth of its height on the `snap` spring and goes back on the `release` one; picked, an eighth (the owner's rule: a
 * picked card rises only a little, it never comes to the middle); pressed, it dips. No card grows: a card that grows hides the ones beside it. The light comes on quickly and goes a little slower, so that a pointer that sweeps a hand leaves
 * no flicker. No light breathes: what can be chosen is said once, and a press beside it swells it once (`missFlare`).
 */
export const MOTION_CARD_STATES: Partial<typeof CARD_STATE_SETTINGS> = {
  interactiveBloom: MOTION.light.targetable,
  hoverBloom: MOTION.light.hover,
  pressedBloom: MOTION.light.pressed,
  selectedBloom: MOTION.light.selected,
  bloomOpacity: MOTION.light.opacity,
  bloomPulse: 0,
  disabledDim: MOTION.light.dim,
  hoverLift: MOTION.distance.hover,
  hoverScale: 1,
  selectedLift: MOTION.distance.select,
  selectedScale: 1,
  pressedScale: MOTION.distance.press,
  bloomSettle: MOTION.duration.quick / 2,
  bloomSettleOut: MOTION.duration.base / 2,
  liftSettle: MOTION.spring.snap.settle,
  liftBounce: MOTION.spring.snap.bounce,
  liftSettleOut: MOTION.spring.release.settle,
  liftBounceOut: MOTION.spring.release.bounce,
  reducedHoverLift: 0,
}

/**
 * How a card crosses the table in the motion language, for `CARD_SETTINGS`: it leaves at once and slows down for a long time on the `travel` curve, so that the eye follows it and reads where it lands; it takes from `least` to `most` seconds
 * with the distance; it arches low, does not spin on the way (it turns only as far as it must lie) and hardly swells.
 */
export const MOTION_FLIGHT: Partial<typeof CARD_SETTINGS> = {
  easing: "travel",
  flightDuration: 1,
  flightHeight: MOTION.distance.travelArch,
  flightLeast: MOTION.duration.travel.least,
  flightMost: MOTION.duration.travel.most,
  flightPerUnit: MOTION.duration.travel.perUnit,
  flightBase: MOTION.duration.travel.least - 0.05,
  flightTurn: 0,
  flightSwell: MOTION.distance.travelSwell,
  foldable: 0.02,
  reducedJump: 1,
}

/** How a card lands and turns over in the motion language, for a game's `CardLook` (`motion`): a short settle where it lands, and a turn that rises a little, in the time of a state */
export const MOTION_CARD_MOTION: CardMotion = { land: 0.2, hop: 0.25, turn: MOTION.duration.base }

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
