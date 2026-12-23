import type { SurfaceProps } from "./surface"

/**
 * What a table can be set on instead of the cloth of its game: the sand of a beach at dusk, the snow of a field by night. Both are dark enough for the names and the plates to be read on them, and neither carries the motif of the game.
 */
export const GROUNDS = {
  sand: { color: "#7d5a38", matcap: { cloth: "sand", relief: 1.5, weave: 15, shade: 0.95, sheen: 0.05, tightness: 3, light: { x: -0.75, y: 0.75, z: 0.35 } } },
  snow: { color: "#5d759f", matcap: { cloth: "snow", relief: 2.1, weave: 17, shade: 0.9, sheen: 0.12, tightness: 5, light: { x: -0.7, y: 0.8, z: 0.3 } } },
} as const satisfies Record<string, SurfaceProps>

export type GroundName = keyof typeof GROUNDS
