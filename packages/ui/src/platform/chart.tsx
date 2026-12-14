"use client"

import * as React from "react"
import * as RechartsPrimitive from "recharts"
import { cn } from "../utils"

// shadcn's chart (https://ui.shadcn.com/docs/components/chart) on Recharts, in the platform's theme: a `ChartContainer` that sizes the chart and gives each series of its `config` a colour as `--color-<key>`, a tooltip and a legend drawn with the
// platform's tokens. A series takes a colour of the theme (`var(--chart-1)`, `var(--primary)`, `var(--success)`…), never a literal. The axes and the grid are quiet: `text-muted-foreground` and `border`.

export type ChartConfig = Record<string, { label?: React.ReactNode; icon?: React.ComponentType; color?: string }>

type ChartContextProps = { config: ChartConfig }

const ChartContext = React.createContext<ChartContextProps | null>(null)

function useChart() {
  const context = React.useContext(ChartContext)
  if (!context) throw new Error("useChart must be used within a <ChartContainer />")
  return context
}

function ChartContainer({
  id,
  className,
  children,
  config,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"]
}) {
  const uniqueId = React.useId()
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, "")}`
  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-slot="chart"
        data-chart={chartId}
        className={cn(
          "flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-border/60 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-layer]:outline-hidden [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted/50 [&_.recharts-reference-line_line]:stroke-border [&_.recharts-sector]:outline-hidden [&_.recharts-surface]:outline-hidden",
          className
        )}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        <RechartsPrimitive.ResponsiveContainer>{children}</RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
}

function ChartStyle({ id, config }: { id: string; config: ChartConfig }) {
  const colors = Object.entries(config).filter(([, item]) => item.color)
  if (!colors.length) return null
  // The colours are the config's, written by the code (theme variables), never what a visitor typed.
  const css = `[data-chart=${id}] {\n${colors.map(([key, item]) => `  --color-${key}: ${item.color};`).join("\n")}\n}`
  return <style dangerouslySetInnerHTML={{ __html: css }} />
}

const ChartTooltip = RechartsPrimitive.Tooltip

type TooltipItem = {
  name?: string | number
  dataKey?: string | number | ((obj: unknown) => unknown)
  value?: number | string | ReadonlyArray<number | string>
  color?: string
  payload?: Record<string, unknown> & { fill?: string }
}

function ChartTooltipContent({
  active,
  payload,
  className,
  indicator = "dot",
  hideLabel = false,
  hideIndicator = false,
  label,
  labelFormatter,
  formatter,
  nameKey,
  labelKey,
}: {
  active?: boolean
  payload?: ReadonlyArray<TooltipItem>
  label?: React.ReactNode
  className?: string
  indicator?: "line" | "dot" | "dashed"
  hideLabel?: boolean
  hideIndicator?: boolean
  labelFormatter?: (label: React.ReactNode, payload: ReadonlyArray<TooltipItem>) => React.ReactNode
  formatter?: (value: TooltipItem["value"], name: string, item: TooltipItem) => React.ReactNode
  nameKey?: string
  labelKey?: string
}) {
  const { config } = useChart()
  if (!active || !payload?.length) return null

  const first = payload[0]!
  const labelConfig = config[String(labelKey ?? first.dataKey ?? first.name ?? "value")]
  const title = hideLabel ? null : labelFormatter ? labelFormatter(label, payload) : labelKey ? (labelConfig?.label ?? label) : label

  return (
    <div className={cn("grid min-w-32 items-start gap-1.5 rounded-lg bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-float ring-1 ring-border", className)}>
      {title != null && title !== "" && <div className="text-foreground">{title}</div>}
      <div className="grid gap-1.5">
        {payload.map((item) => {
          const key = String(nameKey ? (item.payload?.[nameKey] ?? item.name) : (item.dataKey ?? item.name ?? "value"))
          const itemConfig = config[key]
          const color = item.payload?.fill ?? item.color
          return (
            <div key={key} className="flex w-full items-center gap-2">
              {!hideIndicator && (
                <div
                  className={cn("shrink-0 rounded-sm border-(--color-border) bg-(--color-bg)", {
                    "size-2.5": indicator === "dot",
                    "h-2.5 w-1": indicator === "line",
                    "w-0 border-[1.5px] border-dashed bg-transparent": indicator === "dashed",
                  })}
                  style={{ "--color-bg": color, "--color-border": color } as React.CSSProperties}
                />
              )}
              {formatter ? (
                formatter(item.value, key, item)
              ) : (
                <div className="flex flex-1 items-center justify-between gap-4 leading-none">
                  <span className="text-muted-foreground">{itemConfig?.label ?? item.name}</span>
                  {item.value != null && <span className="text-foreground tabular-nums">{typeof item.value === "number" ? item.value.toLocaleString("en-GB") : String(item.value)}</span>}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const ChartLegend = RechartsPrimitive.Legend

function ChartLegendContent({
  className,
  hideIcon = false,
  payload,
  verticalAlign = "bottom",
  nameKey,
}: {
  className?: string
  hideIcon?: boolean
  payload?: ReadonlyArray<{ value?: string; dataKey?: unknown; color?: string }>
  verticalAlign?: "top" | "bottom" | "middle"
  nameKey?: string
}) {
  const { config } = useChart()
  if (!payload?.length) return null
  return (
    <div className={cn("flex items-center justify-center gap-4", verticalAlign === "top" ? "pb-3" : "pt-3", className)}>
      {payload.map((item) => {
        const key = String(nameKey ?? item.dataKey ?? item.value ?? "value")
        const itemConfig = config[key]
        return (
          <div key={key} className="flex items-center gap-1.5 text-muted-foreground">
            {itemConfig?.icon && !hideIcon ? <itemConfig.icon /> : <div className="size-2 shrink-0 rounded-sm" style={{ backgroundColor: item.color }} />}
            {itemConfig?.label}
          </div>
        )
      })}
    </div>
  )
}

export { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent, ChartStyle }
