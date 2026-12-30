import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon, ArrowUp01Icon } from "@hugeicons/core-free-icons"
import { cn } from "@pbgo/ui/utils"
import { Fill } from "./motion"

// The plain pieces of the platform's dashboard in the gamemaster, drawn on the server: a change beside a figure, a list with its bars,
// the steps of a funnel, the grid of the hours of a week and the table of the weeks of sign-ups. Tokens only; the charts that move under
// the pointer are in `charts.tsx`.

/** A change in percent, green up and red down; "New" when there was nothing before; nothing when it is null with nothing now. */
export function Delta({ value, previous, invert = false, className }: { value: number | null; previous?: number; invert?: boolean; className?: string }) {
  if (value === null) return previous === 0 ? <span className={cn("text-xs text-muted-foreground", className)}>New</span> : null
  if (value === 0) return <span className={cn("text-xs text-muted-foreground tabular-nums", className)}>0%</span>
  const good = invert ? value < 0 : value > 0
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs tabular-nums", good ? "text-success" : "text-destructive", className)} title="Against the period before">
      <HugeiconsIcon icon={value > 0 ? ArrowUp01Icon : ArrowDown01Icon} strokeWidth={2} className="size-3.5" aria-hidden="true" />
      {value > 0 ? "+" : ""}
      {value}%
    </span>
  )
}

/** A list of labels with a value and a bar each, the bars as long as their share of the first. `shares` writes the share of the total beside each: off where one person can be in several rows. */
export function BarList({ rows, empty, format = (n) => n.toLocaleString("en-GB"), shares = true, fill = "bg-muted" }: { shares?: boolean; /** The ground of the bars */ fill?: string; rows: { key: string; label: React.ReactNode; value: number; /** Written in place of the share */ note?: string; /** What is left over, on a grey ground */ rest?: boolean }[]; empty: string; format?: (n: number) => string }) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>
  const max = Math.max(1, ...rows.map((r) => r.value))
  const total = rows.reduce((n, r) => n + r.value, 0)
  return (
    <ul className="flex flex-col gap-1.5">
      {rows.map((r) => (
        <li key={r.key} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-lg px-2.5 py-1.5 text-sm">
          <Fill className={cn("absolute inset-y-0 left-0 rounded-lg", r.rest ? "bg-muted" : fill)} percent={Math.max(2, (r.value / max) * 100)} />
          <span className="relative flex min-w-0 items-center gap-2 truncate">{r.label}</span>
          <span className="relative flex shrink-0 items-baseline gap-2 tabular-nums">
            {format(r.value)}
            {r.note !== undefined && <span className="w-24 text-right text-xs text-muted-foreground">{r.note}</span>}
            {shares && r.note === undefined && <span className="w-9 text-right text-xs text-muted-foreground">{total ? `${Math.round((r.value / total) * 100)}%` : ""}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** The shape of a count over a period, a thin column for each of its hours or days, the last one at the right. */
export function MiniBars({ data, unit, className }: { data: readonly number[]; unit: string; className?: string }) {
  const max = Math.max(1, ...data)
  return (
    <div className={cn("flex min-w-0 items-end gap-0.5", className)} role="img" aria-label={`${data.reduce((a, b) => a + b, 0)} ${unit}s, ${max} at the most`}>
      {data.map((n, i) => (
        <span key={i} className={cn("min-w-px flex-1 rounded-t-[2px]", n ? "bg-series-1" : "bg-muted")} style={{ height: n ? `${Math.max(8, (n / max) * 100)}%` : "2px" }} title={`${n} ${n === 1 ? unit : `${unit}s`}`} />
      ))}
    </div>
  )
}

/** The steps of a funnel, each a bar as long as its share of the first step, with the share kept from the step before. */
export function Funnel({ steps }: { steps: { label: string; value: number; hint?: string }[] }) {
  const first = steps[0]?.value ?? 0
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((s, i) => {
        const prev = i > 0 ? steps[i - 1]!.value : null
        const kept = prev ? Math.round((s.value / prev) * 100) : null
        return (
          <li key={s.label} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span>{s.label}</span>
              <span className="flex items-baseline gap-2 tabular-nums">
                {s.value.toLocaleString("en-GB")}
                <span className="w-10 text-right text-xs text-muted-foreground" title="Share of the step before">{kept === null ? "" : `${kept}%`}</span>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <Fill className="h-full rounded-full bg-primary" percent={first ? Math.max(1, (s.value / first) * 100) : 0} />
            </div>
            {s.hint && <p className="text-xs text-muted-foreground">{s.hint}</p>}
          </li>
        )
      })}
    </ol>
  )
}

/** The hours of a week as a grid, Monday first, each cell as dark as it has games (one hue, from faint to full). */
export function WeekHeatmap({ cells, days, unit = "game" }: { cells: number[][]; days: readonly string[]; unit?: string }) {
  const max = Math.max(1, ...cells.flat())
  return (
    <div className="flex flex-col gap-1.5 overflow-x-auto">
      <div className="grid min-w-[36rem] grid-cols-[2.5rem_repeat(24,minmax(0,1fr))] gap-0.5">
        {cells.map((row, d) => (
          <React.Fragment key={days[d]}>
            <span className="self-center text-xs text-muted-foreground">{days[d]}</span>
            {row.map((n, h) => (
              <span
                key={h}
                title={`${days[d]} ${String(h).padStart(2, "0")}:00 · ${n} ${n === 1 ? unit : `${unit}s`}`}
                className={cn("aspect-square rounded-[3px] transition-[opacity,background-color] duration-slow ease-standard", n === 0 ? "bg-muted/50" : "bg-primary")}
                style={n ? { opacity: 0.18 + 0.82 * (n / max) } : undefined}
              />
            ))}
          </React.Fragment>
        ))}
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} className="text-center text-[10px] text-muted-foreground tabular-nums">
            {h % 3 === 0 ? h : ""}
          </span>
        ))}
      </div>
    </div>
  )
}

const WEEK_FMT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })

/** The weeks of sign-ups, each with its members and the share of them who played in each week after (one hue, from faint to full). */
export function RetentionTable({ cohorts }: { cohorts: { week: string; size: number; weeks: (number | null)[] }[] }) {
  const span = cohorts.length
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] border-separate border-spacing-0.5 text-xs">
        <thead>
          <tr className="text-muted-foreground">
            <th className="px-2 py-1 text-left font-normal">Signed up</th>
            <th className="px-2 py-1 text-right font-normal">Members</th>
            {Array.from({ length: span }, (_, k) => (
              <th key={k} className="px-1 py-1 text-center font-normal">
                {k === 0 ? "Week 0" : `+${k}`}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cohorts.map((c) => (
            <tr key={c.week}>
              <td className="px-2 py-1.5 whitespace-nowrap">Week of {WEEK_FMT.format(new Date(`${c.week}T00:00:00Z`))}</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{c.size}</td>
              {c.weeks.map((share, k) => (
                <td key={k} className="p-0">
                  {share === null ? (
                    <span className="block h-7" />
                  ) : (
                    <span className="relative block h-7 overflow-hidden rounded-md bg-muted/50 text-center leading-7 tabular-nums" title={c.size ? `${Math.round(share * c.size)} of ${c.size}` : undefined}>
                      {c.size > 0 && share > 0 && <span className="absolute inset-0 bg-primary transition-opacity duration-slow ease-standard" style={{ opacity: 0.12 + 0.6 * share }} aria-hidden="true" />}
                      <span className={cn("relative", share > 0.55 && "text-primary-foreground")}>{c.size ? `${Math.round(share * 100)}%` : "—"}</span>
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** A bar of how full an allowance is: grey while it is far, then the colours of what needs a look. */
export function UsageBar({ share, state }: { share: number; state: "fine" | "watch" | "near" | "over" }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}>
      <Fill className={cn("h-full rounded-full", state === "over" || state === "near" ? "bg-destructive" : state === "watch" ? "bg-piece-gold" : "bg-success")} percent={Math.max(share > 0 ? 1.5 : 0, share * 100)} />
    </div>
  )
}
