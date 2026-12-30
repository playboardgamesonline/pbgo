"use client"

import { useReducedMotion } from "@pbgo/ui/reduced-motion"
import { cn } from "@pbgo/ui/utils"
import { motion } from "motion/react"
import * as React from "react"

/** The hue of each part, in the order the platform's palette is made for (`--series-1` to `--series-5`), written out whole for Tailwind. */
const STROKE = ["stroke-series-1", "stroke-series-2", "stroke-series-3", "stroke-series-4", "stroke-series-5"] as const
const DOT = ["bg-series-1", "bg-series-2", "bg-series-3", "bg-series-4", "bg-series-5"] as const
/** Past the five hues they come again, darker each time: two parts of one hue are never side by side, and a part is told by its name, its picture and the pointer more than by its colour. */
const SHADES = [1, 0.62, 0.36] as const
const shadeOf = (i: number) => SHADES[Math.min(SHADES.length - 1, Math.floor(i / STROKE.length))]!

/** A part of the whole. `icon` stands before its name (a flag, a device, a brand). */
export type DonutPart = { key: string; label: string; value: number; icon?: React.ReactNode }

const R = 40
const WIDTH = 13
/** The gap between two parts, and the least a part is drawn, in hundredths of the ring: a part of 0.2% can still be seen. */
const GAP = 0.8
const LEAST = 0.8

/**
 * How a whole is split, as a ring with its legend: every part, none put together, each with its name, its count and its share. The middle says the largest part, then the one under the pointer, on the ring or in the legend. A press on a part
 * takes it out and the shares are those of what is left ("without Direct"); another press brings it back. For parts that add up to the whole only: what one person can be in twice is a list of bars. `large` is for a ring that has a row to itself.
 */
export function Donut({ parts, empty, large = false, className }: { parts: DonutPart[]; empty: string; large?: boolean; className?: string }) {
  const [over, setOver] = React.useState<string | null>(null)
  const [out, setOut] = React.useState<ReadonlySet<string>>(new Set())
  const reduced = useReducedMotion()
  const kept = parts.filter((p) => !out.has(p.key))
  const total = kept.reduce((n, p) => n + p.value, 0)
  if (!parts.some((p) => p.value > 0)) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>

  const drawn = kept.map((p) => Math.max(LEAST + GAP, (p.value / total) * 100))
  const sum = drawn.reduce((a, b) => a + b, 0)
  const arcs = new Map(
    kept.map((p, i) => {
      const before = drawn.slice(0, i).reduce((a, b) => a + b, 0)
      return [p.key, { from: (before / sum) * 100, length: (drawn[i]! / sum) * 100 - (kept.length > 1 ? GAP : 0) }]
    }),
  )
  const shown = kept.find((p) => p.key === over) ?? kept[0]!
  const share = (value: number) => {
    const s = (value / total) * 100
    return s > 0 && s < 1 ? "<1%" : `${Math.round(s)}%`
  }
  const toggle = (key: string) => {
    const next = new Set(out)
    if (next.has(key)) next.delete(key)
    // The last part stays: there is no share of nothing
    else if (kept.length > 1) next.add(key)
    setOut(next)
  }
  const lit = over !== null && arcs.has(over)
  return (
    <div className={cn("flex flex-wrap items-center gap-x-6 gap-y-4", large && "gap-x-10", className)} onPointerLeave={() => setOver(null)}>
      <div className={cn("relative mx-auto shrink-0", large ? "size-56" : "size-36")}>
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
          {parts.map((p, i) => {
            const arc = arcs.get(p.key)
            if (!arc) return null
            return (
              <motion.circle
                key={p.key}
                cx="50"
                cy="50"
                r={R}
                fill="none"
                pathLength={100}
                strokeOpacity={shadeOf(i)}
                className={cn("cursor-pointer transition-opacity duration-base ease-standard", STROKE[i % STROKE.length], lit && over !== p.key && "opacity-30")}
                initial={reduced ? false : { strokeDasharray: "0 100", strokeDashoffset: 0, strokeWidth: WIDTH }}
                animate={{ strokeDasharray: `${arc.length} ${100 - arc.length}`, strokeDashoffset: -arc.from, strokeWidth: over === p.key ? WIDTH + 4 : WIDTH }}
                transition={reduced ? { duration: 0 } : { duration: 0.6, ease: [0.2, 0, 0, 1], strokeWidth: { duration: 0.15 } }}
                onPointerEnter={() => setOver(p.key)}
                onClick={() => toggle(p.key)}
              />
            )
          })}
        </svg>
        <div className={cn("pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5 text-center", large ? "px-12" : "px-8")}>
          <span className={cn("font-heading leading-none", large ? "text-4xl" : "text-2xl")}>{share(shown.value)}</span>
          <span className={cn("line-clamp-2 text-muted-foreground", large ? "text-sm" : "text-xs")}>{shown.label}</span>
        </div>
      </div>
      <div className="flex min-w-40 flex-1 flex-col gap-2">
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-x-4 gap-y-0.5 text-sm">
          {parts.map((p, i) => {
            const off = out.has(p.key)
            return (
              <li key={p.key}>
                <button
                  type="button"
                  aria-pressed={!off}
                  title={off ? `Count ${p.label} again` : `See the shares without ${p.label}`}
                  onPointerEnter={() => setOver(p.key)}
                  onFocus={() => setOver(p.key)}
                  onBlur={() => setOver(null)}
                  onClick={() => toggle(p.key)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-left outline-none transition-[background-color,opacity] duration-base ease-standard focus-visible:ring-2 focus-visible:ring-ring",
                    over === p.key && "bg-muted/60",
                    off ? "opacity-40" : lit && over !== p.key && "opacity-60",
                  )}
                >
                  <span className={cn("size-2.5 shrink-0 rounded-[3px]", off ? "ring-1 ring-muted-foreground ring-inset" : DOT[i % DOT.length])} style={off ? undefined : { opacity: shadeOf(i) }} aria-hidden="true" />
                  {p.icon}
                  <span className={cn("min-w-0 flex-1 truncate", off && "line-through")}>{p.label}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{p.value.toLocaleString("en-GB")}</span>
                  <span className="w-9 text-right tabular-nums">{off ? "—" : share(p.value)}</span>
                </button>
              </li>
            )
          })}
        </ul>
        {out.size > 0 && (
          <button type="button" onClick={() => setOut(new Set())} className="cursor-pointer self-start rounded-md px-2 py-1 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            Show all
          </button>
        )}
      </div>
    </div>
  )
}
