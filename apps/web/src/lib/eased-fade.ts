/**
 * A fade from the page's colour (`--background`) to nothing along `direction`. It eases in and out: its stops follow a cosine, so it has no edge where it starts, where it
 * ends or in between, which the eye finds in a gradient of two or three straight stops. `strength` is how opaque it is where it starts, and `reach` how far across the head
 * it goes (both 0 to 1) before nothing is left.
 */
export function easedFade(direction: "to right" | "to top", strength: number, reach: number, steps = 12): string {
  const stops = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const opacity = strength * 0.5 * (1 + Math.cos(Math.PI * t))
    return `color-mix(in oklab, var(--background) ${(opacity * 100).toFixed(1)}%, transparent) ${(t * reach * 100).toFixed(1)}%`
  })
  return `linear-gradient(${direction}, ${stops.join(", ")})`
}
