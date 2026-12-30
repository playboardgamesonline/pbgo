"use client"

import { cn } from "@pbgo/ui/utils"
import * as React from "react"

/** The shape of a count over a period, a thin column for each of its hours or days, the last one at the right; the one under the pointer is told above them, from its label (`12 Dec`) and its count. */
export function MiniBars({ data, labels, unit, className }: { data: readonly number[]; labels: readonly string[]; unit: string; className?: string }) {
  const [over, setOver] = React.useState<number | null>(null)
  const max = Math.max(1, ...data)
  const said = (n: number) => `${n.toLocaleString("en-GB")} ${n === 1 ? unit : `${unit}s`}`
  return (
    <div className={cn("relative flex min-w-0 items-stretch", className)} role="img" aria-label={`${said(data.reduce((a, b) => a + b, 0))}, ${max} at the most`} onPointerLeave={() => setOver(null)}>
      {data.map((n, i) => (
        <span key={i} className="flex flex-1 items-end px-px" onPointerEnter={() => setOver(i)}>
          <span className={cn("w-full rounded-t-[2px] transition-opacity duration-base ease-standard", n ? "bg-series-1" : "bg-muted", over !== null && over !== i && "opacity-40")} style={{ height: n ? `${Math.max(8, (n / max) * 100)}%` : "2px" }} />
        </span>
      ))}
      {over !== null && (
        <span className="pointer-events-none absolute right-0 bottom-full z-10 mb-1.5 rounded-lg bg-popover px-2.5 py-1.5 text-xs whitespace-nowrap shadow-float ring-1 ring-border tabular-nums">
          <span className="text-muted-foreground">{labels[over]}</span> {said(data[over]!)}
        </span>
      )}
    </div>
  )
}
