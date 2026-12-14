import { EASING_NAMES } from "@pbgo/core/components/game/easing"
import type { Field } from "../debug/settings"

/**
 * The settings every `Card` reads, live, on every frame: one object for all the cards of the page, so a debug panel can tune them while the game runs.
 * What a state looks like (the bloom, the lift, the dark) belongs to the states, see `CARD_STATE_SETTINGS`. The flights are the kit's motion language, the "Supple" style (`MOTION_FLIGHT` of `motion/motion.ts`).
 */
export const CARD_SETTINGS = {
  /** Opacity of the shine that follows the pointer over a hovered card (a card can ask for its own, see `gloss`) */
  gloss: 0,
  /** How far that shine slides with the pointer */
  glossMotion: 0.45,
  /** Opacity of the drop shadow */
  shadow: 0.06,
  /** Multiplier on how long a flight lasts */
  flightDuration: 1,
  /** How long a flight lasts before the multiplier, in seconds: `flightBase` plus `flightPerUnit` for each world unit it crosses, never under `flightLeast` nor over `flightMost` (`flightSeconds`) */
  flightBase: 0.65,
  flightPerUnit: 0.025,
  flightLeast: 0.7,
  flightMost: 0.95,
  /** How far a card turns about the vertical on its way, in radians at mid-flight, toward a side drawn at random (0: it turns only as far as it must lie) */
  flightTurn: 0.08,
  /** How much a card swells at mid-flight, as a share of its size */
  flightSwell: 0.03,
  /** For a visitor who asks for less motion: 1 puts a card that would fly where it lands at once, and lights it up there for a moment (light, not movement); 0 lets it fly */
  reducedJump: 1,
  /** Multiplier on how high a flight arches */
  flightHeight: 0.4,
  /** Name of the easing of a flight, one of `EASING_NAMES` */
  easing: "travel" as string,
  /** Thickness of the card, as a fraction of its width */
  thickness: 0.005,
  /** How much the card arches in flight, as a fraction of its half height */
  foldable: 0.02,
}

/** The knobs a debug panel offers for `CARD_SETTINGS`: the ones a frame reads (`thickness` is read when a card is drawn, so it has none) */
export const CARD_FIELDS = {
  gloss: ["gloss", 0, 1, 0.01],
  glossMotion: ["gloss motion", 0, 1.5, 0.01],
  shadow: ["shadow", 0, 1, 0.01],
  flightDuration: ["flight duration (×)", 0.2, 3, 0.01],
  flightHeight: ["flight height (×)", 0, 3, 0.01],
  flightTurn: ["flight turn (rad)", 0, 1, 0.01],
  flightSwell: ["flight swell", 0, 0.4, 0.01],
  easing: ["flight easing", EASING_NAMES],
  foldable: ["bendability", 0, 1, 0.01],
} satisfies Partial<Record<keyof typeof CARD_SETTINGS, Field>>
