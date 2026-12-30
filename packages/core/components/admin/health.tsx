import { Alert02Icon, AlertCircleIcon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@pbgo/ui/utils"
import type { Tone } from "../../lib/game-health"
import { Fill } from "./motion"

// A figure that says whether something goes well: green, gold or red, always with the sign of its state beside it, so that the colour is not alone to say it. What rests on few tables or answers keeps its colour, fainter.

const TEXT: Record<Tone, string> = { good: "text-success", watch: "text-piece-gold", bad: "text-destructive" }
const TINT: Record<Tone, string> = { good: "bg-success/10", watch: "bg-piece-gold/10", bad: "bg-destructive/15" }
const FILL: Record<Tone, string> = { good: "bg-success", watch: "bg-piece-gold", bad: "bg-destructive" }
const SIGN = { good: CheckmarkCircle02Icon, watch: Alert02Icon, bad: AlertCircleIcon } as const
const SAID: Record<Tone, string> = { good: "Good", watch: "To watch", bad: "Bad" }

export const ToneSign = ({ tone, className }: { tone: Tone; className?: string }) => (
  <>
    <HugeiconsIcon icon={SIGN[tone]} strokeWidth={2} className={cn("size-4 shrink-0", TEXT[tone], className)} aria-hidden="true" />
    <span className="sr-only">{SAID[tone]}</span>
  </>
)

/** A figure in the colour of its state, for a cell of a table. */
export function ToneChip({ tone, faint, children }: { tone: Tone | null; faint?: boolean; children: React.ReactNode }) {
  if (!tone) return <span className="text-muted-foreground">{children}</span>
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 tabular-nums", TEXT[tone], TINT[tone], faint && "opacity-50")}>
      <ToneSign tone={tone} className="size-3.5" />
      {children}
    </span>
  )
}

/** A figure on a ground of the colour of its state, with a bar as long as its `share` and what it rests on under it. */
export function ToneTile({ label, value, tone, faint, share, note, title }: { label: string; value: string; tone: Tone | null; faint?: boolean; share: number; note: string; title?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 rounded-nested p-3", tone ? TINT[tone] : "bg-muted/40")} title={title}>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate">{label}</span>
        {tone && <ToneSign tone={tone} className={cn(faint && "opacity-50")} />}
      </div>
      <span className={cn("font-heading text-2xl leading-none", tone ? TEXT[tone] : "text-muted-foreground", faint && "opacity-60")}>{value}</span>
      <span className="h-1 overflow-hidden rounded-full bg-foreground/10">
        <Fill className={cn("h-full rounded-full", tone && FILL[tone], faint && "opacity-60")} percent={share} />
      </span>
      <span className="truncate text-xs text-muted-foreground tabular-nums">{note}</span>
    </div>
  )
}
