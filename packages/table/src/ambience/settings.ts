import type { AmbienceSky } from "./sky"
import type { Field } from "../debug/settings"

/**
 * The ambience of a table: the light of the place the game is played in (a window, leaves over a garden, a ship's lantern, palms, the slats of a blind), which lies on the cloth and, as much as `cards` says, on the cards, the rays it draws through the air, and what
 * floats in it. Always slow and faint: a player who looks for it sees it, one who plays does not. Tuned on the ambience lab of the docs (`/docs/playground/ambience`).
 */
export const AMBIENCE_LIGHTS = ["none", "window", "leaves", "lantern", "hearth", "canopy", "palm", "bamboo", "cherry", "nopal", "roses", "blinds", "halo"] as const
export type AmbienceLight = (typeof AMBIENCE_LIGHTS)[number]

export const AMBIENCE_MOTES = ["none", "dust", "embers", "fireflies", "snow", "petals", "stars"] as const
export type AmbienceMotes = (typeof AMBIENCE_MOTES)[number]

export type Ambience = {
  /** What the light passes through, which gives it its shape on the cloth */
  light: AmbienceLight
  /** `#rrggbb`: the colour of the light, of its rays and of the dust in it */
  color: string
  /** How much brighter the cloth is in the light, 0 to 1: at 1 it is twice as bright, and its motif shows through */
  strength: number
  /** How much darker the cloth is than its own colour, 0 to 1: in full where the light does not reach, about half as much in it. The light, its rays and what floats are seen against it */
  shade: number
  /** How much the light lies on the cards too, 0 to 1: they are darker out of it and take a little of its colour in it, never brighter than they are. The viewer's hand, close to the eye, takes a part of it */
  cards: number
  /** How wide the light lies on the table, in world units */
  size: number
  /** How far out of focus it is, in 256ths of its size: 0 draws the panes and the leaves, 8 and more leaves only where the light and the shade are */
  blur: number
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
  /** A night sky in the cloth: slow clouds of two colours and small stars. None by default */
  sky?: AmbienceSky
}

export const NO_AMBIENCE: Ambience = { light: "none", color: "#ffffff", strength: 0, shade: 0, cards: 0, size: 14, blur: 0, x: 0, z: 0, angle: 0, sway: 1, speed: 1, rays: 0, motes: "none", count: 0, glow: 0, moteSize: 1, moteColor: "#ffffff" }

/** An ambience for each kind of place, which a game takes as it is or with a colour of its own */
export const AMBIENCES = {
  /** A room in the afternoon: the panes of a tall window across the table, dust in the light */
  window: { light: "window", color: "#ffdcae", strength: 0.9, shade: 0, cards: 0.75, size: 19, blur: 0, x: -1.5, z: -2, angle: -22, sway: 1, speed: 1, rays: 0.25, motes: "dust", count: 80, glow: 0.7, moteSize: 1.2, moteColor: "#fff0d6" },
  /** A garden at night: the moon through the leaves, a few fireflies */
  garden: { light: "leaves", color: "#a9c8ff", strength: 0.5, shade: 0, cards: 0.75, size: 13, blur: 0, x: 0, z: 0, angle: 18, sway: 1, speed: 1, rays: 0.25, motes: "fireflies", count: 18, glow: 1, moteSize: 1.5, moteColor: "#ffd98a" },
  /** The hold of a ship: a lantern that swings on its hook, dust */
  ship: { light: "lantern", color: "#ffb765", strength: 1, shade: 0, cards: 0.75, size: 27, blur: 0, x: 0, z: -2.2, angle: 12, sway: 1, speed: 1, rays: 0.25, motes: "dust", count: 70, glow: 0.7, moteSize: 1.2, moteColor: "#ffd9a0" },
  /** A long house in winter: the fire at one side of the table, its embers */
  hearth: { light: "hearth", color: "#ffab6b", strength: 1, shade: 0, cards: 0.75, size: 34, blur: 0, x: -10, z: -7, angle: 0, sway: 1, speed: 1, rays: 0, motes: "embers", count: 40, glow: 1, moteSize: 1.4, moteColor: "#ff9a4a" },
  /** Under a tall tree in the afternoon: the round spots of the sun that its leaves let through */
  orchard: { light: "canopy", color: "#ffdca0", strength: 0.75, shade: 0, cards: 0.75, size: 15, blur: 0, x: 0, z: 0, angle: 20, sway: 1, speed: 1, rays: 0.25, motes: "dust", count: 50, glow: 0.6, moteSize: 1.1, moteColor: "#fff0d6" },
  /** Somewhere warm: the sun through the fronds of a palm */
  palms: { light: "palm", color: "#ffe6b4", strength: 0.75, shade: 0, cards: 0.75, size: 19, blur: 0, x: 0, z: 0, angle: -20, sway: 1, speed: 1, rays: 0.25, motes: "none", count: 0, glow: 0.6, moteSize: 1, moteColor: "#fff0d6" },
  /** A bamboo grove at night, under the moon */
  bamboo: { light: "bamboo", color: "#a9c4ff", strength: 0.7, shade: 0, cards: 0.7, size: 17, blur: 0, x: 0, z: 0, angle: 14, sway: 1, speed: 1, rays: 0.25, motes: "fireflies", count: 14, glow: 0.9, moteSize: 1.4, moteColor: "#ffd98a" },
  /** By a cherry tree in blossom at nightfall: its branches reach over the table from one side */
  cherry: { light: "cherry", color: "#d6dfff", strength: 1, shade: 0, cards: 0.7, size: 28, blur: 0, x: 0, z: 0, angle: 0, sway: 1, speed: 1, rays: 0.25, motes: "none", count: 0, glow: 0.6, moteSize: 1, moteColor: "#ffd9e0" },
  /** A courtyard in Mexico in the late sun: a prickly pear and an agave stand between the table and the light */
  courtyard: { light: "nopal", color: "#ffd9a6", strength: 0.75, shade: 0, cards: 0.7, size: 30, blur: 0, x: 0, z: -0.5, angle: 0, sway: 1, speed: 1, rays: 0.25, motes: "dust", count: 40, glow: 0.6, moteSize: 1, moteColor: "#ffe9c8" },
  /** By a window where a rose climbs: its stems over the table, and a petal that falls now and then */
  roses: { light: "roses", color: "#ffd2c0", strength: 0.75, shade: 0, cards: 0.7, size: 30, blur: 0, x: 0, z: -0.5, angle: 0, sway: 1, speed: 1, rays: 0.25, motes: "petals", count: 6, glow: 1, moteSize: 0.8, moteColor: "#e0506e" },
  /** A lamp hung low over the middle of the table, still: a clean pool of light, for a table whose own material is what there is to see */
  lamp: { light: "hearth", color: "#eef2ff", strength: 0.9, shade: 0, cards: 0.6, size: 30, blur: 0, x: 0, z: 0, angle: 0, sway: 0, speed: 1, rays: 0, motes: "none", count: 0, glow: 0.6, moteSize: 1, moteColor: "#ffffff" },
  /** A room in the evening: the low sun through the slats of a blind */
  blinds: { light: "blinds", color: "#ffd0a0", strength: 0.7, shade: 0, cards: 0.75, size: 26, blur: 0, x: 0, z: -1, angle: -14, sway: 1, speed: 1, rays: 0.25, motes: "dust", count: 50, glow: 0.6, moteSize: 1.1, moteColor: "#ffe2c0" },
  /** Outside, in the cold: a pale sky through bare branches, a little snow */
  snow: { light: "leaves", color: "#eaf6ff", strength: 0.26, shade: 0, cards: 0.75, size: 17, blur: 0, x: 0, z: 0, angle: 40, sway: 0.6, speed: 0.8, rays: 0.25, motes: "snow", count: 60, glow: 0.7, moteSize: 1, moteColor: "#ffffff" },
  /** Nowhere: a soft glow whose faint rays drift over the table as slowly as somebody breathes, a few stars that twinkle and small bubbles that rise, over a cloth that is a night sky */
  trance: { light: "halo", color: "#bccdff", strength: 0.52, shade: 0.5, cards: 0.6, size: 36, blur: 3, x: 0, z: -1.5, angle: 0, sway: 1, speed: 1, rays: 0.42, motes: "stars", count: 110, glow: 0.6, moteSize: 0.9, moteColor: "#dfe8ff", sky: { strength: 0.22, color: "#4f86ff", accent: "#9a5cf0", size: 17, stars: 0.55 } },
} as const satisfies Record<string, Ambience>

export type AmbienceName = keyof typeof AMBIENCES

/** The knobs of an ambience, for the lab: its choices and its numbers (the colours have a picker of their own) */
export const AMBIENCE_FIELDS = {
  strength: ["light: strength", 0, 1, 0.01],
  shade: ["table: darker", 0, 1, 0.01],
  cards: ["light: on the cards", 0, 1, 0.01],
  size: ["light: size", 4, 80, 0.5],
  blur: ["light: out of focus", 0, 16, 0.5],
  x: ["light: across", -14, 14, 0.1],
  z: ["light: deep", -14, 14, 0.1],
  angle: ["light: turn (°)", -90, 90, 1],
  sway: ["movement", 0, 3, 0.05],
  speed: ["speed", 0, 3, 0.05],
  rays: ["rays in the air", 0, 1, 0.01],
  count: ["motes: how many", 0, 400, 1],
  glow: ["motes: brightness", 0, 1, 0.01],
  moteSize: ["motes: size", 0.3, 3, 0.05],
} as const satisfies Partial<Record<keyof Ambience, Readonly<Field>>>

/** The most motes a table ever has */
export const MOTES_MOST = 400

