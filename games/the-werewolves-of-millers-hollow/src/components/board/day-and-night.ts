"use client"

import type { Ambience } from "@pbgo/table/ambience"
import { lightOf } from "@pbgo/table/table-lights"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useEffect, useState } from "react"

/** The night: a cold moon through the leaves over the village, the cloth darker, a few fireflies. The leaves wide and faint (owner, 2026-12-26: plant lights not too strong, not too small) */
export const NIGHT: Ambience = lightOf({ place: "garden", color: "#8fb0ff", strength: 0.38, shade: 0.55, size: 28, blur: 0.5, rays: 0.22, count: 20, glow: 0.9 })

/** The day: a warm sun through the canopy of the square, the cloth in its own colour, a little dust in the light */
export const DAY: Ambience = lightOf({ place: "orchard", color: "#ffdba0", strength: 0.4, shade: 0, size: 30, blur: 0.5, rays: 0.2, count: 60, glow: 0.5 })

/** How long the table takes to go from the night to the day or back, in seconds */
export const DAWN_SECONDS = 3.2

const NUMBERS = ["strength", "shade", "cards", "size", "blur", "x", "z", "angle", "sway", "speed", "rays", "count", "glow", "moteSize"] as const satisfies readonly (keyof Ambience)[]

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`
const mixColor = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)]
  return hex(x.map((v, i) => v + (y[i]! - v) * t))
}
const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * The ambience between two looks, `t` from 0 (`from`) to 1 (`to`): the numbers and the colours go from one to the other, and the light and what floats change half way, where the light is faintest, so that the change of their shape is not seen
 */
export function between(from: Ambience, to: Ambience, t: number): Ambience {
  if (t <= 0) return { ...from }
  if (t >= 1) return { ...to }
  const p = smooth(t)
  const dip = 1 - 0.85 * Math.sin(Math.PI * p)
  const out: Ambience = { ...(p < 0.5 ? from : to) }
  for (const key of NUMBERS) out[key] = from[key] + (to[key] - from[key]) * p
  out.strength *= dip
  out.rays *= dip
  out.glow *= Math.abs(1 - 2 * p)
  out.color = mixColor(from.color, to.color, p)
  out.moteColor = p < 0.5 ? from.moteColor : to.moteColor
  return out
}

/**
 * The ambience of the table as the game goes: the night while its steps are played, the day after, and the table that goes slowly from one to the other. One object, which the `Ambience` of the table reads on every frame, changed in place; the page is drawn again only when the light changes its shape.
 * A visitor who asks for less motion has the new look at once.
 */
export function useDayAndNight(night: boolean): Ambience {
  const reduced = usePrefersReducedMotion()
  // One object for the whole game, changed in place by the frames below; the shape of its light is state, since the table draws a new light for a new shape
  const [look] = useState<Ambience>(() => ({ ...(night ? NIGHT : DAY) }))
  const [, setShape] = useState(look.light)
  useEffect(() => {
    const to = night ? NIGHT : DAY
    const from = { ...look }
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = reduced ? 1 : (now - start) / 1000 / DAWN_SECONDS
      Object.assign(look, between(from, to, t))
      setShape(look.light)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [night, reduced, look])
  return look
}
