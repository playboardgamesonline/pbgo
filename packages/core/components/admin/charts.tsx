"use client"

import * as React from "react"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@pbgo/ui/platform/chart"
import { cn } from "@pbgo/ui/utils"
import { useChartMotion } from "./motion"

// The charts of the platform's dashboard in the gamemaster, on shadcn's chart (Recharts) in the platform's theme: one measure at a time on
// one axis, the series in the theme's colours, the axes and the grid quiet, a tooltip under the pointer. The CSS ones (the funnel, the
// heatmap, the bars of a list) are plain elements with the same tokens.

const HOUR_FMT = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" })
const DAY_FMT = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", day: "numeric", month: "short" })
const LONG_FMT = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", day: "numeric", month: "short" })

/** How long each point of a chart is */
export type ChartStep = "hour" | "day" | "week"

/** A time of a bucket, as its axis writes it: the hour for a day cut in hours, the day (the last one of a week) otherwise (the bucket's end, in Paris). */
const tick = (at: number, step: ChartStep) => (step === "hour" ? HOUR_FMT.format(at) : DAY_FMT.format(at - 1))
const longTick = (at: number, step: ChartStep) =>
  step === "hour" ? `${LONG_FMT.format(at)}, ${HOUR_FMT.format(at - 3600_000)}–${HOUR_FMT.format(at)}` : step === "week" ? `${DAY_FMT.format(at - 7 * 24 * 3600_000)} – ${DAY_FMT.format(at - 1)}` : LONG_FMT.format(at - 1)

// ---------------------------------------------------------------- A small line

/** A sparkline: the shape of a figure over the period, no axis. */
export function Sparkline({ data, className }: { data: number[]; className?: string }) {
  const id = React.useId().replace(/:/g, "")
  const motion = useChartMotion()
  const points = data.map((value, i) => ({ i, value }))
  return (
    <ChartContainer config={{ value: { label: "Value", color: "var(--primary)" } }} className={cn("aspect-auto h-10 w-full", className)}>
      <AreaChart data={points} margin={{ top: 2, right: 0, bottom: 2, left: 0 }}>
        <defs>
          <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-value)" stopOpacity={0.25} />
            <stop offset="100%" stopColor="var(--color-value)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area dataKey="value" type="monotone" stroke="var(--color-value)" strokeWidth={1.5} fill={`url(#spark-${id})`} dot={false} {...motion} />
      </AreaChart>
    </ChartContainer>
  )
}

// ---------------------------------------------------------------- Activity over time

export type ActivityMetric = { key: string; label: string; total: string; values: number[] }

/**
 * The activity of the period, one measure at a time: a row of the measures with their totals over the chart, the one pressed drawn
 * as an area over the buckets of the period (hours for a day, then days, then weeks).
 */
export function ActivityChart({ times, step, metrics }: { times: number[]; step: ChartStep; metrics: ActivityMetric[] }) {
  const [picked, setPicked] = React.useState(metrics[0]?.key ?? "")
  const motion = useChartMotion()
  const metric = metrics.find((m) => m.key === picked) ?? metrics[0]
  if (!metric) return null
  const data = times.map((at, i) => ({ at, value: metric.values[i] ?? 0 }))
  const config: ChartConfig = { value: { label: metric.label, color: "var(--primary)" } }
  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-2 border-b sm:grid-cols-4" role="tablist" aria-label="Measure">
        {metrics.map((m) => (
          <button
            key={m.key}
            type="button"
            role="tab"
            aria-selected={m.key === metric.key}
            onClick={() => setPicked(m.key)}
            className="flex flex-col items-start gap-1 border-t px-5 py-3 text-left transition-colors first:border-t-0 hover:bg-muted/40 data-[active=true]:bg-muted/60 sm:border-t-0 sm:border-l sm:first:border-l-0"
            data-active={m.key === metric.key}
          >
            <span className="text-xs text-muted-foreground">{m.label}</span>
            <span className="font-heading text-2xl leading-none tabular-nums">{m.total}</span>
          </button>
        ))}
      </div>
      <ChartContainer config={config} className="aspect-auto h-64 w-full px-2 pt-4 pb-1">
        <AreaChart data={data} margin={{ left: 4, right: 12, top: 4 }}>
          <defs>
            <linearGradient id="activity-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-value)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="var(--color-value)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="at" tickLine={false} axisLine={false} tickMargin={8} minTickGap={28} tickFormatter={(at: number) => tick(at, step)} />
          <YAxis width={32} tickLine={false} axisLine={false} allowDecimals={false} tickMargin={4} />
          <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="line" labelFormatter={(_, payload) => longTick(Number(payload[0]?.payload?.at), step)} />} />
          <Area dataKey="value" name={metric.label} type="monotone" stroke="var(--color-value)" strokeWidth={2} fill="url(#activity-fill)" {...motion} />
        </AreaChart>
      </ChartContainer>
    </div>
  )
}

// ---------------------------------------------------------------- Bars

/** Vertical bars of a few categories ("2 players", "3 players"…): how many in each. */
export function ColumnChart({ data, unit, className }: { data: { label: string; value: number }[]; unit: string; className?: string }) {
  const config: ChartConfig = { value: { label: unit, color: "var(--chart-1)" } }
  const motion = useChartMotion()
  return (
    <ChartContainer config={config} className={cn("aspect-auto h-44 w-full", className)}>
      <BarChart data={data} margin={{ left: 0, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis width={28} tickLine={false} axisLine={false} allowDecimals={false} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent hideIndicator />} />
        <Bar dataKey="value" name={unit} fill="var(--color-value)" radius={[4, 4, 0, 0]} maxBarSize={40} {...motion} />
      </BarChart>
    </ChartContainer>
  )
}
