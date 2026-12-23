import type { Field } from "../debug/settings"

/**
 * How a card stands for the player. The game says `base`, `ready` (can be picked before the turn comes, `usePlayAhead`: it lies as `base` does, with no light, since the light says it is one's turn), `interactive` (can be chosen now), `selected` (picked), `disabled` (cannot be chosen now, though others can) or `out` (its player is out of the round); the table raises an
 * `interactive` or a `ready` card to `hover` and `pressed` by itself, from the pointer and the keyboard, and draws each state's bloom of light and lift. A game may also say `hover` or `pressed`, for a card whose whole zone the pointer is over.
 */
export const CARD_STATES = ["base", "ready", "interactive", "hover", "pressed", "selected", "disabled", "out"] as const
export type CardState = (typeof CARD_STATES)[number]

/** What the visitor does to a card now: the pointer is over it, the keyboard focus is on it, the pointer is down on it */
export type Touch = { hovered: boolean; focused: boolean; pressed: boolean }

/** Nothing: the pointer is elsewhere and the keyboard is not there */
export const NO_TOUCH: Touch = { hovered: false, focused: false, pressed: false }

/** The state a card is drawn in: what the game says, raised by what the visitor does to it. A card that is not chosen, or is disabled or out, ignores the visitor; a picked one stays picked under the pointer and only dips while it is pressed */
export function effectiveState(state: CardState, touch: Touch): CardState {
  if (state === "base" || state === "disabled" || state === "out") return state
  if (touch.pressed) return "pressed"
  if (state === "selected" || state === "pressed") return state
  return touch.hovered || touch.focused ? "hover" : state
}

/** Whether a card the game says is in this state can be pressed: it is chosen, picked, or about to be. Everything else lets the pointer by */
export const isPressable = (state: CardState) => state === "ready" || state === "interactive" || state === "hover" || state === "pressed" || state === "selected"

/**
 * What the table does for each state, read on every frame so the debug panel tunes it live. The bloom is a number from 0 to 1, how far it is lit, and the colour and the strength it is multiplied by come from the game's `UI_THEME.card`.
 * A lift is a fraction of the card's height, a scale a multiplier. The numbers are the kit's motion language, the "Supple" style (`MOTION` of `motion/motion.ts`, the owner's pick of 2026-12-14): a game never sets its own.
 */
export const CARD_STATE_SETTINGS = {
  /** Bloom of a card that can be chosen now */
  interactiveBloom: 0.3,
  /** Under the pointer or the keyboard focus: bloom, how far the card lifts and how much it grows */
  hoverBloom: 0.55,
  hoverLift: 0.05,
  hoverScale: 1,
  /** How far a card under the pointer leans, in radians, the side the pointer is on dipping as if a finger lay there, and the seconds it takes to follow (`leanOf`). Small enough for a card of the table to keep its corners above the cloth */
  hoverLean: 0.07,
  leanSettle: 0.1,
  /** While the pointer is down on it: the brightest bloom, and the card goes back down and shrinks a little, as a button does */
  pressedBloom: 0.7,
  pressedScale: 0.97,
  /** Picked: a steady bloom, the card raised and grown */
  selectedBloom: 0.65,
  selectedLift: 0.11,
  selectedScale: 1,
  /** How dark a card that cannot be chosen is, 0 to 1 */
  disabledDim: 0.33,
  /** How far the bloom reaches past the card, as a share of its smaller side: a glow that hugs the card, never a halo round it */
  bloomSpread: 0.1,
  /** How bright the bloom is at a bloom of 1: it is a light added to the table, not a coat of paint. Soft: it says that a card can be chosen and never shouts it */
  bloomOpacity: 0.5,
  /** How far a card that can be chosen breathes, as a share of its bloom, and how fast */
  bloomPulse: 0,
  bloomSpeed: 1.6,
  /** A press on the table that chose nothing (the visitor's own cards, the empty table) while cards can be chosen: their bloom swells once by this share, so that what can be chosen shows itself without a word, over `missFlareSeconds` */
  missFlare: 4,
  missFlareSeconds: 1.1,
  /** Seconds the bloom takes to settle on a new state */
  bloomSettle: 0.08,
  /** Seconds the bloom takes to go down, when it is dimmer in the new state: a light that goes slower than it comes leaves no flicker under a pointer that sweeps a hand (0: as `bloomSettle`) */
  bloomSettleOut: 0.2,
  /** Seconds the lift and the growth of a state take to settle: the card moves as a mechanism does when it is short, and drifts when it is long */
  liftSettle: 0.34,
  /** How far the card overshoots its lift and its growth before it settles, 0 to 1: 0 glides there, a little springs there as a card that is snapped up */
  liftBounce: 0.25,
  /** The same two for a card that goes back down (to a lower lift, or a smaller growth): a card that is let go settles with no bounce, slower than it was snapped up (0: as `liftSettle` and `liftBounce`) */
  liftSettleOut: 0.48,
  liftBounceOut: 0,
  /** For a visitor who asks for less motion, the share of the lift under the pointer that is kept, put at once: 1 keeps it all, 0 none (the light alone says the card is under the pointer). A picked card always keeps its lift: where it stands says it is picked */
  reducedHoverLift: 0,
}

/** The knobs a debug panel offers for `CARD_STATE_SETTINGS`: every one is read on a frame but `bloomSpread`, which is read when a card is drawn */
export const CARD_STATE_FIELDS = {
  interactiveBloom: ["can be chosen: bloom", 0, 1, 0.01],
  hoverBloom: ["hover: bloom", 0, 1, 0.01],
  hoverLift: ["hover: lift", 0, 0.6, 0.01],
  hoverScale: ["hover: scale", 0.8, 1.4, 0.01],
  hoverLean: ["hover: lean (rad)", 0, 0.3, 0.005],
  leanSettle: ["hover: lean settle (s)", 0.01, 0.6, 0.01],
  pressedBloom: ["pressed: bloom", 0, 1, 0.01],
  pressedScale: ["pressed: scale", 0.8, 1.4, 0.01],
  selectedBloom: ["picked: bloom", 0, 1, 0.01],
  selectedLift: ["picked: lift", 0, 0.8, 0.01],
  selectedScale: ["picked: scale", 0.8, 1.4, 0.01],
  disabledDim: ["disabled: dim", 0, 0.8, 0.01],
  bloomSpread: ["bloom reach", 0.05, 0.6, 0.01],
  bloomOpacity: ["bloom brightness", 0, 1, 0.01],
  bloomPulse: ["bloom breath", 0, 0.5, 0.01],
  bloomSpeed: ["bloom breath speed", 0, 6, 0.05],
  missFlare: ["missed press: flare", 0, 8, 0.05],
  missFlareSeconds: ["missed press: flare (s)", 0.2, 3, 0.05],
  bloomSettle: ["bloom settle (s)", 0.01, 0.6, 0.01],
  bloomSettleOut: ["bloom settle, going down (s, 0: same)", 0, 0.6, 0.01],
  liftSettle: ["lift settle (s)", 0.02, 0.6, 0.01],
  liftBounce: ["lift bounce", 0, 0.9, 0.01],
  liftSettleOut: ["lift settle, going down (s, 0: same)", 0, 0.8, 0.01],
  liftBounceOut: ["lift bounce, going down", 0, 0.9, 0.01],
  reducedHoverLift: ["less motion: hover lift kept", 0, 1, 0.05],
} satisfies Record<keyof typeof CARD_STATE_SETTINGS, Field>

/**
 * How much brighter a card that can be chosen is drawn `since` seconds after a press that chose nothing (`noteMissedPress`): a swell that rises and falls once over `missFlareSeconds`, 0 before the press and once it is over. A share of the bloom, added
 * to its breath. A game whose look leaves the two knobs out takes the kit's.
 */
export function missFlare(since: number, S: Partial<Pick<typeof CARD_STATE_SETTINGS, "missFlare" | "missFlareSeconds">> = CARD_STATE_SETTINGS): number {
  const strength = S.missFlare ?? CARD_STATE_SETTINGS.missFlare
  const seconds = S.missFlareSeconds ?? CARD_STATE_SETTINGS.missFlareSeconds
  if (!(since >= 0) || since >= seconds || seconds <= 0) return 0
  return strength * Math.sin((Math.PI * since) / seconds)
}

/** How long the light of a card put down at once lasts, in seconds, for a visitor who asks for less motion (`reducedJump` of `CARD_SETTINGS`) */
export const LAND_FLARE_SECONDS = 0.7

/** How lit a card put down at once is `since` seconds after it landed, 0 to 1: on at once, then fading out over `LAND_FLARE_SECONDS`. Light, not movement */
export function landFlare(since: number): number {
  if (!(since >= 0) || since >= LAND_FLARE_SECONDS) return 0
  return (1 - since / LAND_FLARE_SECONDS) ** 2
}

/**
 * How a card leans under the pointer: its turn about its own x and y, in radians. `u` and `v` say where the pointer is on the card, from -1 to 1 across it and up it; the side under the pointer goes away from the viewer, whichever face they see (`faceUp`). Flat when the
 * pointer is on its middle, and for a card reached with the keyboard, which has no pointer on it.
 */
export function leanOf(at: { u: number; v: number } | null, faceUp: boolean, lean: number = CARD_STATE_SETTINGS.hoverLean): { x: number; y: number } {
  if (!at || lean === 0) return { x: 0, y: 0 }
  const side = faceUp ? 1 : -1
  const clamp = (n: number) => Math.max(-1, Math.min(1, n))
  return { x: -side * clamp(at.v) * lean + 0, y: side * clamp(at.u) * lean + 0 }
}

/** How far a card rises under the pointer or the keyboard focus, in world units: the share of its height that `hoverLift` says, at the scale it lies at. What names the card (an action label) rises as far with it */
export const cardRise = (size: { height: number }, scale = 1, S: typeof CARD_STATE_SETTINGS = CARD_STATE_SETTINGS) => S.hoverLift * size.height * scale

/** What the states have put on a card so far, which settles frame by frame on what the state it is drawn in asks: how lit its bloom is, how high it stands and how fast it moves there, how much it has grown and how fast, how dark it is */
export type Lived = { bloom: number; lift: number; scale: number; dim: number; liftSpeed: number; scaleSpeed: number }

/** A card at rest: no bloom, no lift, no growth, no dark, and still */
export const AT_REST: Readonly<Lived> = { bloom: 0, lift: 0, scale: 1, dim: 0, liftSpeed: 0, scaleSpeed: 0 }

/**
 * Whether what the states put on a card is gone, to within `epsilon`. A card the game gives no state is drawn as it lies, but one that loses its state while it stood raised or lit (under the pointer, picked, dark) has to settle back first: it is not at rest
 * until it has, and a frame that finds it at rest leaves it alone
 */
export function atRest(lived: Lived, epsilon = 1e-4): boolean {
  return (
    Math.abs(lived.bloom) < epsilon &&
    Math.abs(lived.lift) < epsilon &&
    Math.abs(lived.scale - 1) < epsilon &&
    Math.abs(lived.dim) < epsilon &&
    Math.abs(lived.liftSpeed) < epsilon * 10 &&
    Math.abs(lived.scaleSpeed) < epsilon * 10
  )
}

/** The key of `UI_THEME.card` that colours a state's bloom, for the states that have one */
export type BloomKey = "interactive" | "hover" | "pressed" | "selected"

/** What a state does to a card at one moment: how lit its bloom is, how far it lifts (a fraction of its height), how much it grows, how dark it is, and which entry of the game's theme colours it */
export type StateLook = { bloom: number; lift: number; scale: number; dim: number; theme: BloomKey | null }

export function stateLook(state: CardState, S: typeof CARD_STATE_SETTINGS = CARD_STATE_SETTINGS): StateLook {
  switch (state) {
    case "interactive":
      return { bloom: S.interactiveBloom, lift: 0, scale: 1, dim: 0, theme: "interactive" }
    case "hover":
      return { bloom: S.hoverBloom, lift: S.hoverLift, scale: S.hoverScale, dim: 0, theme: "hover" }
    case "pressed":
      return { bloom: S.pressedBloom, lift: 0, scale: S.pressedScale, dim: 0, theme: "pressed" }
    case "selected":
      return { bloom: S.selectedBloom, lift: S.selectedLift, scale: S.selectedScale, dim: 0, theme: "selected" }
    case "disabled":
      return { bloom: 0, lift: 0, scale: 1, dim: S.disabledDim, theme: null }
    // `base` and `ready` lie as they are, and `out` is the grey of the card's own picture
    default:
      return { bloom: 0, lift: 0, scale: 1, dim: 0, theme: null }
  }
}

type Vec = { x: number; y: number; z: number }

/**
 * Which side of a card its bloom lies on: behind it, away from the camera, so the light reaches out round the card whichever way the card faces. A card that faces the camera (face up, or standing up to it) has it on its back; one whose back faces the camera,
 * a pile lying face down, has it on its front. `normal` is the way the front looks, `toCamera` the vector from the card to the camera.
 */
export function haloSide(normal: Vec, toCamera: Vec): "back" | "front" {
  return normal.x * toCamera.x + normal.y * toCamera.y + normal.z * toCamera.z >= 0 ? "back" : "front"
}
