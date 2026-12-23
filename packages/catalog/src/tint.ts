// The tint of a game: the hue that the blacks of its page lean to, so that the page looks cut from the game's own art. It is read from the palette that Sanity works out of every picture that is uploaded (`metadata.palette` of the asset: up to seven colours, each with the share of the picture it covers), so nothing
// opens a picture here and a new background brings its own tint. Pure, so that it is tested as it is.

/** The hue (degrees, OKLCH) and how much of it the page takes, from 0 (a grey picture: the page stays black) to 1. */
export type Tint = { hue: number; strength: number }

/** The colourfulness (OKLCH chroma) from which a colour gives its whole tint: a paler one gives its share of it. */
const FULL_CHROMA = 0.09
/** Under this one a colour is a grey, whose hue means nothing. */
const LEAST_CHROMA = 0.015

/** `#rrggbb` as OKLCH, null for anything else. */
export function oklchOf(hex: unknown): { l: number; c: number; h: number } | null {
  const digits = typeof hex === "string" ? /^#([0-9a-f]{6})$/i.exec(hex)?.[1] : undefined
  if (!digits) return null
  const [r, g, b] = [0, 2, 4].map((at) => {
    const value = parseInt(digits.slice(at, at + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  const long = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const medium = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const short = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const [l, x, y] = [
    0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
    1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short,
    0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short,
  ] as [number, number, number]
  return { l, c: Math.hypot(x, y), h: ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360 }
}

/**
 * The tint of a picture, from its palette as the asset has it: the colour that covers the most of the picture, a colourful one counting more than a pale one and a dark one more than a light one, since the page goes on from the dark of the picture. Null for a picture with no palette (a vector) and for one that is
 * grey all over: the page is the platform's black.
 */
export function tintOf(palette: unknown): Tint | null {
  if (typeof palette !== "object" || palette === null) return null
  let best: { weight: number; tint: Tint } | null = null
  for (const swatch of Object.values(palette)) {
    if (typeof swatch !== "object" || swatch === null) continue
    const { background, population } = swatch as { background?: unknown; population?: unknown }
    const colour = oklchOf(background)
    if (!colour || colour.c < LEAST_CHROMA || typeof population !== "number" || !(population > 0)) continue
    const strength = Math.min(1, colour.c / FULL_CHROMA)
    const weight = population * strength * (1 - colour.l)
    if (!best || weight > best.weight) best = { weight, tint: { hue: Math.round(colour.h), strength: Math.round(strength * 100) / 100 } }
  }
  return best?.tint ?? null
}
