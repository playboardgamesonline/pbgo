import type { AmbienceLight } from "./settings"

/** How the light moves at one moment: how far it has slid over the table (a first layer and, for a light that has two, a second), in world units, how far it has turned, in radians, and how bright it is, about 1 */
export type Sway = { x: number; z: number; x2: number; z2: number; turn: number; bright: number }

/**
 * The movement of a light `t` seconds in, `sway` times the kit's own. Each is a few slow waves whose lengths have no common measure, so that it never comes round to where it was at a pace the eye can learn: a lantern on its hook swings one way more than the
 * other, leaves stir in two layers that slide over each other, a flame trembles, a window only dims when a cloud goes by
 */
export function swayAt(light: AmbienceLight, t: number, sway: number): Sway {
  const still: Sway = { x: 0, z: 0, x2: 0, z2: 0, turn: 0, bright: 1 }
  const wave = (seconds: number, phase = 0) => Math.sin((t / seconds) * Math.PI * 2 + phase)
  // a wind that comes and goes
  const gust = 0.55 + 0.3 * wave(17) + 0.15 * wave(7.3, 2)
  switch (light) {
    case "window":
    case "blinds":
      return { ...still, bright: 1 - sway * 0.16 * (0.5 + 0.35 * wave(23) + 0.15 * wave(9.7, 1)) }
    case "leaves":
    case "canopy":
    case "palm":
    case "bamboo":
      return {
        x: sway * gust * 0.2 * wave(4.7),
        z: sway * gust * 0.13 * wave(6.1, 1),
        x2: sway * gust * 0.34 * wave(5.9, 2),
        z2: sway * gust * 0.22 * wave(7.9, 0.4),
        turn: 0,
        bright: 1 - sway * 0.08 * (1 + wave(13)),
      }
    case "cherry":
      // branches held at one side: they rock from there, all together
      return { ...still, x: sway * gust * 0.16 * wave(5.3), z: sway * gust * 0.12 * wave(7.1, 1), turn: sway * gust * 0.012 * wave(6.1, 2), bright: 1 - sway * 0.07 * (1 + wave(13)) }
    case "roses":
      return { ...still, x: sway * gust * 0.12 * wave(6.7), z: sway * gust * 0.09 * wave(8.3, 1), turn: sway * gust * 0.009 * wave(7.7, 2), bright: 1 - sway * 0.06 * (1 + wave(15)) }
    case "nopal":
      // thick plants that the wind does not move: only the sun dims a little
      return { ...still, x: sway * gust * 0.03 * wave(7.9), bright: 1 - sway * 0.08 * (1 + wave(19)) }
    case "lantern":
      return { ...still, x: sway * (0.85 * wave(6.8) + 0.2 * wave(19)), z: sway * 0.3 * wave(8.6, 1.2), turn: sway * 0.05 * wave(11, 0.5), bright: 1 + sway * 0.035 * (wave(1.9) + wave(0.83, 2)) }
    case "hearth":
      return { ...still, x: sway * 0.15 * wave(2.3), z: sway * 0.12 * wave(3.1, 1), bright: 1 + sway * (0.07 * wave(1.27) + 0.05 * wave(0.71, 1) + 0.04 * wave(0.37, 2) + 0.07 * wave(5.3)) }
    case "halo":
      // it drifts as a lantern does, but slower, and breathes as somebody calm does
      return { ...still, x: sway * (0.9 * wave(15) + 0.3 * wave(37)), z: sway * 0.5 * wave(19, 1.2), turn: sway * 0.08 * wave(29), bright: 1 + sway * (0.07 * wave(8.3) + 0.03 * wave(17, 1)) }
    default:
      return still
  }
}
