import type { Field } from "../debug/settings"

/**
 * The ambience of a table: the light of the place the game is played in (a window, leaves over a garden, a ship's lantern, water, a hearth), which lies on the cloth and never on the cards, the rays it draws through the air, and what
 * floats in it. Always slow and faint: a player who looks for it sees it, one who plays does not. Tuned on the ambience lab of the docs (`/docs/playground/ambience`).
 */
export const AMBIENCE_LIGHTS = ["none", "window", "leaves", "lantern", "water", "hearth"] as const
export type AmbienceLight = (typeof AMBIENCE_LIGHTS)[number]

export const AMBIENCE_MOTES = ["none", "dust", "embers", "fireflies", "snow"] as const
export type AmbienceMotes = (typeof AMBIENCE_MOTES)[number]

export type Ambience = {
  /** What the light passes through, which gives it its shape on the cloth */
  light: AmbienceLight
  /** `#rrggbb`: the colour of the light, of its rays and of the dust in it */
  color: string
  /** How much brighter the cloth is in the light, 0 to 1: at 1 it is twice as bright, and its motif shows through */
  strength: number
  /** How wide the light lies on the table, in world units */
  size: number
  /** Where its middle lies */
  x: number
  z: number
  /** How far it is turned, in degrees */
  angle: number
  /** How much it moves (the leaves in the wind, the lantern on its hook, the flame) and how fast, 1 being the kit's own pace */
  sway: number
  speed: number
  /** How much of the light is seen in the air, 0 to 1: none on a device that cannot keep up */
  rays: number
  /** What floats over the table, how many, how bright, and how big */
  motes: AmbienceMotes
  count: number
  glow: number
  moteSize: number
  /** `#rrggbb` */
  moteColor: string
}

export const NO_AMBIENCE: Ambience = { light: "none", color: "#ffffff", strength: 0, size: 14, x: 0, z: 0, angle: 0, sway: 1, speed: 1, rays: 0, motes: "none", count: 0, glow: 0, moteSize: 1, moteColor: "#ffffff" }

/** An ambience for each kind of place, which a game takes as it is or with a colour of its own */
export const AMBIENCES = {
  /** A room in the afternoon: the panes of a tall window across the table, dust in the light */
  window: { light: "window", color: "#ffdcae", strength: 0.9, size: 19, x: -1.5, z: -2, angle: -22, sway: 1, speed: 1, rays: 0.05, motes: "dust", count: 80, glow: 0.7, moteSize: 1.2, moteColor: "#fff0d6" },
  /** A garden at night: the moon through the leaves, a few fireflies */
  garden: { light: "leaves", color: "#a9c8ff", strength: 0.5, size: 13, x: 0, z: 0, angle: 18, sway: 1, speed: 1, rays: 0.05, motes: "fireflies", count: 18, glow: 1, moteSize: 1.5, moteColor: "#ffd98a" },
  /** The hold of a ship: a lantern that swings on its hook, dust */
  ship: { light: "lantern", color: "#ffb765", strength: 1, size: 27, x: 0, z: -2.2, angle: 12, sway: 1, speed: 1, rays: 0.05, motes: "dust", count: 70, glow: 0.7, moteSize: 1.2, moteColor: "#ffd9a0" },
  /** A long house in winter: the fire at one side of the table, its embers */
  hearth: { light: "hearth", color: "#ffab6b", strength: 1, size: 34, x: -10, z: -7, angle: 0, sway: 1, speed: 1, rays: 0, motes: "embers", count: 40, glow: 1, moteSize: 1.4, moteColor: "#ff9a4a" },
  /** By the water: its reflections move over the table */
  water: { light: "water", color: "#bfeaff", strength: 0.32, size: 9, x: 0, z: 0, angle: 0, sway: 1, speed: 1, rays: 0, motes: "none", count: 0, glow: 0.5, moteSize: 1, moteColor: "#ffffff" },
  /** Outside, in the cold: a pale sky through bare branches, a little snow */
  snow: { light: "leaves", color: "#eaf6ff", strength: 0.26, size: 17, x: 0, z: 0, angle: 40, sway: 0.6, speed: 0.8, rays: 0.12, motes: "snow", count: 60, glow: 0.7, moteSize: 1, moteColor: "#ffffff" },
} as const satisfies Record<string, Ambience>

export type AmbienceName = keyof typeof AMBIENCES

/** The knobs of an ambience, for the lab: its choices and its numbers (the colours have a picker of their own) */
export const AMBIENCE_FIELDS = {
  strength: ["light: strength", 0, 1, 0.01],
  size: ["light: size", 4, 40, 0.5],
  x: ["light: across", -14, 14, 0.1],
  z: ["light: deep", -14, 14, 0.1],
  angle: ["light: turn (°)", -90, 90, 1],
  sway: ["movement", 0, 3, 0.05],
  speed: ["speed", 0, 3, 0.05],
  rays: ["rays in the air", 0, 1, 0.01],
  count: ["motes: how many", 0, 200, 1],
  glow: ["motes: brightness", 0, 1, 0.01],
  moteSize: ["motes: size", 0.3, 3, 0.05],
} as const satisfies Partial<Record<keyof Ambience, Readonly<Field>>>

/** The most motes a table ever has */
export const MOTES_MOST = 200

/** What the lab and the board it frames say to each other (`remote.ts`) */
export type { AmbienceMessage } from "./remote"
