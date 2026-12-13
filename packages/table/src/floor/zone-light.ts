import type { Color } from "three"
import type { CardState } from "../card/states"
import type { Field } from "../debug/settings"

// The pure half of the lights drawn on the table, the aura round a zone and the band of light that lies on a lane: how they look unless a game says another, how big the planes they are drawn on are, and how strong a band is aimed to be at a moment.
// No React: `aura.tsx` and `light-band.tsx` draw them and `zone-light.test.ts` holds this.

/**
 * How an aura looks unless a game says another: how bright its rim is (`edge`), how far its soft halo goes out (`halo`), how many stars twinkle on it (`stars`), how closely they lie (`density`), how big they are (`size`), how fast everything moves (`speed`),
 * how much the wave and the chase of light play over the rim (`shimmer`: 0 is a steady rim, which a game whose zones are plain card places wants), how round its corners are (`radius`, in world units) and an `intensity` over it all. Then the parts a clean zone is drawn with: how soft the rim's light is (`blur`, how far it spreads either side of the rim, in world units: small is a tight glow, the default the soft band
 * it has always had), a crisp line on the rim (`stroke`, its width in world units, 0 for none) and a flat fill inside the zone (`fill`, its opacity, 0 for none)
 */
export const AURA_LOOK = { intensity: 1, edge: 1, halo: 1, stars: 0.5, density: 2.2, size: 1, speed: 0.4, shimmer: 1, radius: 0.35, blur: 0.14, stroke: 0, fill: 0 }
export type AuraLook = typeof AURA_LOOK

/** The knobs a debug panel offers for the look of an aura (`useSettings`) */
export const AURA_FIELDS = {
  intensity: ["aura intensity", 0, 2, 0.05],
  edge: ["aura edge", 0, 2, 0.05],
  halo: ["aura halo", 0, 2, 0.05],
  stars: ["aura stars", 0, 3, 0.05],
  density: ["aura star density", 0.5, 6, 0.1],
  size: ["aura star size", 0.3, 3, 0.05],
  speed: ["aura speed", 0, 3, 0.05],
  shimmer: ["aura shimmer", 0, 1, 0.05],
  radius: ["aura corner radius", 0, 1, 0.01],
  blur: ["aura rim blur", 0.02, 0.5, 0.01],
  stroke: ["aura stroke width", 0, 0.2, 0.005],
  fill: ["aura fill opacity", 0, 1, 0.01],
} satisfies Record<keyof AuraLook, Field>

/**
 * The light of a zone of a card game (`docs/engine/02-components/32-card-game-board.md`): a crisp line on its rim, a coloured fill inside (the inside is lit too, 2026-12-13) and a tight glow round the line, softly rounded, with no halo, no stars and no shimmer. dnup's Play Areas first
 * (the owner: luminous but clean, no big blur, 2026-12-02); the light of a zone that can be chosen (`ZoneGlow`) wears it
 */
export const CLEAN_ZONE: Partial<AuraLook> = { stars: 0, shimmer: 0, halo: 0, edge: 0.45, blur: 0.06, stroke: 0.035, fill: 0.22, radius: 0.18 }

/**
 * How strong the light of a zone that can be chosen is, by the state the zone is in, the states of `Card`: lit while it can be chosen (`interactive`), brighter under the pointer or the keyboard focus (`hover`), brightest while it is pressed (`pressed`),
 * and as bright as under the pointer once it is picked (`selected`). A zone that cannot be chosen has no light. A light of the table, not of a card: it is as strong in every game, whatever its cards look like (`CardLook`)
 */
export const CHOICE_GLOW = { interactive: 0.7, hover: 1.35, pressed: 1.65, selected: 1.35 }

/** The strength of the light of a zone that can be chosen, for the state it is drawn in (`CHOICE_GLOW`): 0 for a state that is not a choice (`base`, `disabled`, `out`) */
export function choiceGlow(state: CardState): number {
  return state === "interactive" || state === "hover" || state === "pressed" || state === "selected" ? CHOICE_GLOW[state] : 0
}

/** How an aura stands: how far its glow reaches past the zone on every side, and how far inside the zone's edge the rim lies, in world units. How round its corners are is its look's (`AURA_LOOK.radius`) */
export const AURA_SHAPE = { reach: 0.8, inset: 0.05 } as const

/** Where an aura lies, how fast it settles on the strength it is given (the time constant, in seconds) and below what strength it is not drawn at all */
export const AURA = { height: 0.014, settle: 0.18, hidden: 0.01 } as const

/** The plane an aura is drawn on: the zone, bigger by the reach of the glow on every side */
export function auraPlane({ width, depth }: { width: number; depth: number }, reach: number = AURA_SHAPE.reach): { width: number; depth: number } {
  return { width: width + 2 * reach, depth: depth + 2 * reach }
}

/** How a band of light looks and moves unless a game says another: how high above the table it lies (a hair, under the cards, as an aura does), how fast it settles on its strength (seconds), how fast it fades toward its far end (the power of what is left of its length), how strong it is, how much it swells and dims (a share of its strength) and how fast (radians a second) */
export const BAND = { height: 0.014, settle: 0.15, fade: 1.6, strength: 0.85, pulse: 0.15, speed: 1.6, hidden: 0.01 } as const

/** How strong a band is aimed to be `time` seconds in: its strength, swelling and dimming by `pulse` of it at `speed` radians a second; still when a visitor asks for less motion */
export function bandTarget(strength: number, time: number, { pulse = BAND.pulse, speed = BAND.speed }: { pulse?: number; speed?: number } = {}, reduced = false): number {
  return strength * (1 + (reduced ? 0 : Math.sin(time * speed) * pulse))
}

// A colour is parsed only when it differs from the last one set on the object
const tints = new WeakMap<Color, string>()

/** Sets a colour to a value given as text, but only when it has changed: parsing it on every frame is work for nothing */
export function tint(color: Color, value: string) {
  if (tints.get(color) === value) return
  tints.set(color, value)
  color.set(value)
}
