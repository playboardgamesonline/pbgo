import { Card, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { cn } from "@pbgo/ui/utils"
import { Sparkline } from "./charts"
import { Delta } from "./figures"
import { CountUp, type FigureFormat } from "./motion"

/**
 * A key figure of a page of the gamemaster's Platform, in one card: its label, the figure counting to its value, its change against the
 * period before when there is one, a line under it (or the shape of the figure over the period), and the pulse of something live.
 */
export function StatTile({
  label,
  value,
  format = "number",
  delta,
  previous,
  invert,
  hint,
  series,
  live,
  tone,
  className,
}: {
  label: string
  value: number | null
  format?: FigureFormat
  delta?: number | null
  previous?: number
  invert?: boolean
  hint?: React.ReactNode
  series?: number[]
  live?: boolean
  /** A figure that needs a look is drawn in the colour of its state */
  tone?: "destructive" | "gold" | "success"
  className?: string
}) {
  return (
    <Card className={cn("gap-3", series && "pb-0", className)}>
      <CardHeader>
        <CardDescription className="flex items-center gap-2">
          {live && (
            <span className="relative flex size-2" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
          )}
          {label}
        </CardDescription>
        <div className="flex items-baseline gap-2.5">
          <CardTitle className={cn("text-3xl leading-none tabular-nums", tone === "destructive" && "text-destructive", tone === "gold" && "text-piece-gold", tone === "success" && "text-success")}>
            {value === null ? "—" : <CountUp value={value} format={format} />}
          </CardTitle>
          {delta !== undefined && <Delta value={delta} previous={previous} invert={invert} />}
        </div>
        {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
      </CardHeader>
      {series && <Sparkline data={series} className="h-12" />}
    </Card>
  )
}
