"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { PlusSignIcon } from "@hugeicons/core-free-icons"
import { cn } from "../utils"

import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "./popover"

type SearchBarOverflowItem = {
  /** Stable key of the filter. */
  key: string
  /** What the filter is, written in the panel of the filters that did not fit: "Players". */
  label: string
  /** The filter itself, as it stands in the row. */
  node: React.ReactNode
  /** Something is picked in it: the "Filters" button counts the picks it holds. */
  active?: boolean
  /** Always in the panel of the "Filters" button, whatever the room: a filter that most searches do not need. */
  folded?: boolean
}

type SearchBarOverflowFiltersProps = Omit<React.ComponentProps<"div">, "children" | "role"> & {
  /** The filters, in the order they stand in the row: the last ones are the first to go into the panel when the room runs out. */
  items: readonly SearchBarOverflowItem[]
  /** The word of the button that opens the filters that did not fit, and the title of its panel. */
  moreLabel?: string
}

/** The room between two filters of the row (`gap-1`), in pixels. */
const GAP = 4

/** How many of the filters, from the first, fit in `available` pixels: all of them, or as many as leave the room of the button that holds the others. */
function fittingCount(widths: readonly number[], moreWidth: number, available: number): number {
  const all = widths.reduce((sum, width) => sum + width, 0) + GAP * Math.max(0, widths.length - 1)
  if (all <= available) return widths.length
  let used = moreWidth
  let count = 0
  for (const width of widths) {
    used += width + GAP
    if (used > available) break
    count += 1
  }
  return count
}

/**
 * The filters of the second line of a `box` search bar, on one line whatever its width: the filters that fit stand in the row, from the first, and the others go into a
 * panel that a "Filters" button with a plus opens, at the end of the row (with the number of picks the panel holds). The search stays two lines on a phone as on a wide
 * screen. A `folded` filter is always in the panel, whatever the room. Each filter is measured once in a copy of the row that nobody sees or reaches, so the row knows its width whether it is in the row or in the panel. Name it with an `aria-label`.
 */
function SearchBarOverflowFilters({ items, moreLabel = "Filters", className, ...props }: SearchBarOverflowFiltersProps) {
  const row = React.useRef<HTMLDivElement>(null)
  const ruler = React.useRef<HTMLDivElement>(null)
  const titleId = React.useId()
  const [shown, setShown] = React.useState<number | null>(null)

  const anyFolded = items.some((item) => item.folded)

  React.useLayoutEffect(() => {
    const rowEl = row.current
    const rulerEl = ruler.current
    if (!rowEl || !rulerEl) return
    const fit = () => {
      const children = [...rulerEl.children] as HTMLElement[]
      const more = children.pop()
      const widths = children.map((child) => child.getBoundingClientRect().width)
      const moreWidth = more?.getBoundingClientRect().width ?? 0
      // With a folded filter the button is always there, so its room is kept whatever fits
      setShown(anyFolded ? fittingCount(widths, 0, rowEl.clientWidth - moreWidth - GAP) : fittingCount(widths, moreWidth, rowEl.clientWidth))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(rowEl)
    for (const child of rulerEl.children) observer.observe(child)
    return () => observer.disconnect()
  }, [items.length, anyFolded])

  const inRow = items.filter((item) => !item.folded)
  const count = shown ?? inRow.length
  const visible = inRow.slice(0, count)
  const hidden = [...inRow.slice(count), ...items.filter((item) => item.folded)]
  const picks = hidden.filter((item) => item.active).length

  return (
    <div
      ref={row}
      data-slot="search-bar-filters"
      role="group"
      // Before it is measured (the page as the server sends it), what does not fit is clipped, never on a third line
      className={cn("relative flex min-w-0 flex-1 flex-nowrap items-center gap-1", shown === null && "overflow-hidden", className)}
      {...props}
    >
      {visible.map((item) => (
        <React.Fragment key={item.key}>{item.node}</React.Fragment>
      ))}
      {hidden.length > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <MoreButton label={moreLabel} picks={picks} />
          </PopoverTrigger>
          <PopoverContent aria-labelledby={titleId} align="end" className="w-auto min-w-56 gap-1 p-2">
            <PopoverHeader className="px-2 pt-1 pb-1">
              <PopoverTitle id={titleId}>{moreLabel}</PopoverTitle>
            </PopoverHeader>
            {/* The filters keep the size they have on the second line of the box */}
            <div data-layout="box" className="group/search-bar flex flex-col gap-1">
              {hidden.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 pl-2">
                  <span className="text-sm text-muted-foreground">{item.label}</span>
                  {item.node}
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      )}
      {/* The ruler: every filter and the button, laid out in a row of no size that clips them, never seen, never reached, only measured */}
      <div aria-hidden="true" inert className="pointer-events-none invisible absolute top-0 left-0 h-0 w-0 overflow-hidden">
        <div ref={ruler} className="flex w-max items-center gap-1">
          {inRow.map((item) => (
            <div key={item.key} className="flex shrink-0">
              {item.node}
            </div>
          ))}
          <div className="flex shrink-0">
            <MoreButton label={moreLabel} picks={items.length} />
          </div>
        </div>
      </div>
    </div>
  )
}

/** The button at the end of the row that opens the filters that did not fit: a plus and its word, and how many picks they hold. As high as the filters of the box. */
function MoreButton({ label, picks, className, ...props }: Omit<React.ComponentProps<"button">, "children" | "type"> & { label: string; picks: number }) {
  return (
    <button
      type="button"
      aria-label={picks > 0 ? `${label}, ${picks} picked` : label}
      className={cn(
        "flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-2 text-sm outline-none select-none hover:bg-input/30 focus-visible:ring-3 focus-visible:ring-ring/30 aria-expanded:bg-foreground/10",
        className
      )}
      {...props}
      data-slot="search-bar-more"
    >
      <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} aria-hidden="true" className="size-5 shrink-0 text-foreground/70" />
      <span>{label}</span>
      {picks > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-foreground/15 px-1 text-xs tabular-nums">{picks}</span>}
    </button>
  )
}

export { SearchBarOverflowFilters, fittingCount }
export type { SearchBarOverflowItem, SearchBarOverflowFiltersProps }
