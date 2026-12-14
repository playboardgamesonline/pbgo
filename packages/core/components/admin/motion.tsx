"use client"

import { useReducedMotion } from "@pbgo/ui/reduced-motion"
import { cn } from "@pbgo/ui/utils"
import { motion } from "motion/react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import * as React from "react"

// The motion of the platform's pages of the gamemaster: figures that count to their new value, the period picker whose pill slides to the
// period pressed while the page fades a little until its new figures are there, and the cards that come in when a page opens. All of it
// follows the member's choice of reduced motion (`useReducedMotion` of `@pbgo/ui`): figures then change at once and nothing travels.

export type FigureFormat = "number" | "decimal" | "percent" | "minutes" | "seconds" | "hours"

const INT = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 })
const ONE = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 })

/** A figure written in its format: "1,240", "3.4", "42%", "25 min", "41 s", "7.8". */
export function formatFigure(value: number, format: FigureFormat): string {
  switch (format) {
    case "decimal":
      return ONE.format(value)
    case "percent":
      return `${value > 0 && value < 10 ? ONE.format(value) : INT.format(value)}%`
    case "minutes":
      return `${INT.format(value)} min`
    case "seconds":
      return `${INT.format(value)} s`
    case "hours":
      return value < 10 ? ONE.format(value) : INT.format(value)
    default:
      return INT.format(value)
  }
}

/** How long a figure takes to count to its new value, in ms: long enough to be seen, short enough not to wait for it. */
const COUNT_MS = 700

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

/** A figure that counts from what it showed to its new value (from 0 when the page opens), in its format. */
export function CountUp({ value, format = "number", className }: { value: number; format?: FigureFormat; className?: string }) {
  const reduced = useReducedMotion()
  const [shown, setShown] = React.useState(reduced ? value : 0)
  const from = React.useRef(reduced ? value : 0)
  React.useEffect(() => {
    if (reduced) {
      from.current = value
      return
    }
    const start = performance.now()
    const origin = from.current
    let frame = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_MS)
      const v = origin + (value - origin) * easeOut(t)
      from.current = v
      setShown(v)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, reduced])
  return <span className={cn("tabular-nums", className)}>{formatFigure(reduced ? value : shown, format)}</span>
}

// ---------------------------------------------------------------- The period

const PeriodContext = React.createContext<{ pending: boolean; go: (href: string) => void }>({ pending: false, go: () => {} })

/** Holds the change of period: the picker asks for the new period, the content fades a little until the server has drawn it. */
export function PeriodScope({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [pending, start] = React.useTransition()
  const go = React.useCallback((href: string) => start(() => router.push(href, { scroll: false })), [router])
  return <PeriodContext.Provider value={{ pending, go }}>{children}</PeriodContext.Provider>
}

/** The part of the page that a new period redraws: a little faded while it is read. */
export function PeriodContent({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = React.useContext(PeriodContext)
  return (
    <div className={cn("transition-opacity duration-slow ease-standard", pending && "opacity-60", className)} aria-busy={pending || undefined}>
      {children}
    </div>
  )
}

/** The periods as a segmented control: the pill slides to the period pressed. */
export function PeriodPicker({ options, current }: { options: { key: string; label: string; href: string }[]; current: string }) {
  const { go } = React.useContext(PeriodContext)
  const [picked, setPicked] = React.useState(current)
  // The server's period wins once it has drawn it (the back button, a link): state adjusted while rendering, not in an effect
  const [seen, setSeen] = React.useState(current)
  if (seen !== current) {
    setSeen(current)
    setPicked(current)
  }
  const reduced = useReducedMotion()
  return (
    <div className="flex gap-1 rounded-xl bg-muted p-1" role="group" aria-label="Period">
      {options.map((o) => {
        const active = o.key === picked
        return (
          <Link
            key={o.key}
            href={o.href}
            scroll={false}
            aria-current={o.key === current ? "page" : undefined}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return
              event.preventDefault()
              if (o.key === picked) return
              setPicked(o.key)
              go(o.href)
            }}
            className={cn(
              "relative rounded-lg px-3 py-1.5 text-sm transition-colors duration-base ease-standard focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="period-pill"
                className="absolute inset-0 rounded-lg bg-background ring-1 ring-border"
                transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{o.label}</span>
          </Link>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------- Coming in

/** A block that rises into place when the page opens, after the blocks before it (`order`, from 0). */
export function Rise({ order = 0, children, className }: { order?: number; children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.2, 0, 0, 1], delay: reduced ? 0 : Math.min(order, 10) * 0.04 }}
    >
      {children}
    </motion.div>
  )
}

/** The props the charts take to move when their data changes. */
export function useChartMotion() {
  const reduced = useReducedMotion()
  return { isAnimationActive: !reduced, animationDuration: 600, animationEasing: "ease-out" as const }
}

/** The fill of a bar, `percent` of its track wide: it grows from nothing when the page opens and slides to its new width when the figure changes. */
export function Fill({ percent, className, title }: { percent: number; className?: string; title?: string }) {
  const reduced = useReducedMotion()
  const width = `${Math.max(0, Math.min(100, percent))}%`
  return (
    <motion.span
      className={cn("block", className)}
      title={title}
      aria-hidden="true"
      initial={reduced ? false : { width: 0 }}
      animate={{ width }}
      transition={reduced ? { duration: 0 } : { duration: 0.6, ease: [0.2, 0, 0, 1] }}
    />
  )
}

/** A ring that fills to a share (0 to 1, drawn up to 1), in the colour of how full it is, with the share counted in its middle. */
export function Gauge({ share, state, className }: { share: number | null; state: "fine" | "watch" | "near" | "over"; className?: string }) {
  const reduced = useReducedMotion()
  const r = 42
  const length = Math.min(1, Math.max(share && share > 0 ? 0.015 : 0, share ?? 0))
  const tone = state === "over" || state === "near" ? "stroke-destructive" : state === "watch" ? "stroke-piece-gold" : "stroke-success"
  return (
    <div className={cn("relative aspect-square w-28", className)} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={share === null ? undefined : Math.round(share * 100)}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="8" className="stroke-muted" />
        {share !== null && (
          <motion.circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            className={tone}
            initial={{ pathLength: reduced ? length : 0 }}
            animate={{ pathLength: length }}
            transition={reduced ? { duration: 0 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-xl">
        {share === null ? <span className="text-muted-foreground">—</span> : <CountUp value={share * 100} format="percent" />}
      </div>
    </div>
  )
}
