import { type Ambience, type AmbienceLight, AMBIENCES, type AmbienceName } from "./settings"

/** The place of a game's world and what its own table changes of it */
export type TableLook = { place: AmbienceName } & Partial<Ambience>

/** The light of every game's table, by its slug: the owner's picks (2026-12-23). The board of each game lays its own (`tableLight`), and the ambience lab of the docs starts from the same */
export const TABLE_LOOKS = {
  courtisans: { place: "window", color: "#6fe3d0", strength: 0.4, shade: 0.45, rays: 0.5, size: 46, x: -3, z: 3, angle: -38, count: 340, glow: 1, moteSize: 2.4 },
  "flip-7": { place: "lamp", color: "#fff0cc", strength: 0.13, shade: 0.5, rays: 0.4, size: 38, x: 4, z: 5, motes: "dust", count: 300, glow: 1, moteSize: 1.2, moteColor: "#ffe9b8" },
  "flip-7-vengeance": { place: "lamp", color: "#ffe0c4", strength: 0.13, shade: 0.5, rays: 0.4, size: 38, x: 4, z: 5, motes: "dust", count: 300, glow: 1, moteSize: 1.2, moteColor: "#ffb9a0" },
  skyjo: { place: "lamp", strength: 0.15, shade: 0.52, rays: 0.4, size: 36, x: 3, z: 4, motes: "dust", count: 300, glow: 1, moteSize: 1.2 },
  "love-letter": { place: "roses", color: "#ff9d92", strength: 0.42, shade: 0.5, rays: 0.38, size: 38, blur: 1.5, x: 3, z: 3, count: 12, moteSize: 1 },
  odin: { place: "hearth", strength: 0.3, shade: 0.2, x: 11, z: 8, count: 70 },
  dnup: { place: "lamp", strength: 0.42, shade: 0.35, rays: 0.3, x: 3, z: 4, motes: "dust", count: 300, glow: 1, moteSize: 1.2 },
  hanabi: { place: "cherry", strength: 0.5, shade: 0.5, rays: 0.4, size: 40, blur: 1.5, motes: "dust", count: 320, glow: 1, moteSize: 1.2, moteColor: "#d6dfff" },
  trio: { place: "courtyard", color: "#efe6ee", strength: 0.44, shade: 0.75, rays: 0.36, size: 34, blur: 1.5, x: 1, z: -4, count: 340, glow: 1, moteSize: 1.2 },
  "skull-king": { place: "ship", shade: 0.5, rays: 0.42, size: 30, blur: 3, count: 340, glow: 1, moteSize: 1.2 },
} as const satisfies Record<string, TableLook>

const whole = ({ place, ...own }: TableLook): Ambience => ({ ...AMBIENCES[place], ...own })

/** The lights that pass through a plant */
export const PLANT_LIGHTS: readonly AmbienceLight[] = ["leaves", "canopy", "palm", "bamboo", "cherry", "nopal", "roses"]

/** The shade of a plant on a table, whatever its game asks: few leaves, large and out of focus, and faint (the owner, 2026-12-26). The plate lies at least this wide, at least this blurred, and at most this strong */
export const PLANT_SHADE = { size: 52, blur: 3, strength: 0.26, rays: 0.3 } as const

/** The light of a table that is not in the list above: its place with its own settings over it, a plant kept large and faint (`PLANT_SHADE`) */
export function lightOf(look: TableLook): Ambience {
  const light = whole(look)
  if (!PLANT_LIGHTS.includes(light.light)) return light
  return {
    ...light,
    size: Math.max(light.size, PLANT_SHADE.size),
    blur: Math.max(light.blur, PLANT_SHADE.blur),
    strength: Math.min(light.strength, PLANT_SHADE.strength),
    rays: Math.min(light.rays, PLANT_SHADE.rays),
  }
}

/** The light of a game's table, as it is in the list */
export const tableLight = (slug: keyof typeof TABLE_LOOKS): Ambience => whole(TABLE_LOOKS[slug])

/** The light of a table whose board gives none (`Table`): the still, neutral lamp of Skyjo, which suits any cloth. A game takes the light of its own world when its board is drawn */
export const HOUSE_LIGHT: Ambience = tableLight("skyjo")
