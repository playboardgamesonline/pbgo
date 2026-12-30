"use client"

import { useReducedMotion } from "@pbgo/ui/reduced-motion"
import { cn } from "@pbgo/ui/utils"
import { motion } from "motion/react"
import * as React from "react"
import { DONUT_PARTS } from "../../lib/audience"

/** The hue of each part, in the order the platform's palette is made for (`--series-1` to `--series-5`), written out whole for Tailwind. */
const STROKE = ["stroke-series-1", "stroke-series-2", "stroke-series-3", "stroke-series-4", "stroke-series-5"] as const
const DOT = ["bg-series-1", "bg-series-2", "bg-series-3", "bg-series-4", "bg-series-5"] as const

/** A part of the whole. `icon` stands before its name (a flag, a device, a brand); `rest` is what is left over, drawn in grey. */
export type DonutPart = { key: string; label: string; value: number; icon?: React.ReactNode; rest?: boolean }

const R = 40
const WIDTH = 13
/** The gap between two parts, and the least a part is drawn, in hundredths of the ring: a part of 0.2% can still be seen. */
const GAP = 1
const LEAST = 1

/**
 * How a whole is split, as a ring with its legend: each part in its hue, the largest from the top, with its name, its count and its share beside it. The middle says the largest part, then the one under the pointer, whether it is pointed at
 * on the ring or in the legend. For parts that add up to the whole only: what one person can be in twice is a list of bars.
 */
export function Donut({ parts, empty, className }: { parts: DonutPart[]; empty: string; className?: string }) {
  const [over, setOver] = React.useState<string | null>(null)
  const reduced = useReducedMotion()
  const total = parts.reduce((n, p) => n + p.value, 0)
  if (!total) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>
  const several = parts.length > 1
  const drawn = parts.map((p) => Math.max(LEAST + GAP, (p.value / total) * 100))
  const sum = drawn.reduce((a, b) => a + b, 0)
  const arcs = parts.map((p, i) => {
    const before = drawn.slice(0, i).reduce((a, b) => a + b, 0)
    return { ...p, i, from: (before / sum) * 100, length: (drawn[i]! / sum) * 100 - (several ? GAP : 0) }
  })
  const shown = arcs.find((a) => a.key === over) ?? arcs[0]!
  const share = (value: number) => {
    const s = (value / total) * 100
    return s > 0 && s < 1 ? "<1%" : `${Math.round(s)}%`
  }
  return (
    <div className={cn("flex flex-wrap items-center gap-x-6 gap-y-4", className)} onPointerLeave={() => setOver(null)}>
      <div className="relative mx-auto size-36 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
          {arcs.map((a) => (
            <motion.circle
              key={a.key}
              cx="50"
              cy="50"
              r={R}
              fill="none"
              strokeWidth={WIDTH}
              pathLength={100}
              className={cn("transition-opacity duration-base ease-standard", a.rest ? "stroke-chart-3" : STROKE[a.i % DONUT_PARTS], over !== null && over !== a.key && "opacity-35")}
              strokeDashoffset={-a.from}
              initial={reduced ? false : { strokeDasharray: "0 100" }}
              animate={{ strokeDasharray: `${a.length} ${100 - a.length}` }}
              transition={reduced ? { duration: 0 } : { duration: 0.7, ease: [0.2, 0, 0, 1] }}
              onPointerEnter={() => setOver(a.key)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5 px-7 text-center">
          <span className="font-heading text-2xl leading-none">{share(shown.value)}</span>
          <span className="line-clamp-2 text-xs text-muted-foreground">{shown.label}</span>
        </div>
      </div>
      <ul className="flex min-w-40 flex-1 flex-col gap-0.5 text-sm">
        {arcs.map((a) => (
          <li
            key={a.key}
            onPointerEnter={() => setOver(a.key)}
            className={cn("flex items-center gap-2 rounded-md px-2 py-1 transition-[background-color,opacity] duration-base ease-standard", over === a.key && "bg-muted/60", over !== null && over !== a.key && "opacity-60")}
          >
            <span className={cn("size-2.5 shrink-0 rounded-[3px]", a.rest ? "bg-chart-3" : DOT[a.i % DONUT_PARTS])} aria-hidden="true" />
            {a.icon}
            <span className="min-w-0 flex-1 truncate" title={a.label}>
              {a.label}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">{a.value.toLocaleString("en-GB")}</span>
            <span className="w-9 text-right tabular-nums">{share(a.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
