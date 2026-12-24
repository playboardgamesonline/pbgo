"use client"

import * as React from "react"
import { Cancel01Icon, FilterHorizontalIcon, Search01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type HugeiconsIconProps } from "@hugeicons/react"

import { cn } from "../utils"
import { Popover, PopoverContent, PopoverTrigger } from "./popover"

// The search of a list and its filters in one capsule (`FilterBar`): the field (`SearchField`, bare) takes the room that is left, then a segment for each filter (`FilterSegment`: its icon, its name and what it
// is set to), and a round button for the ones that have no segment (`FilterMore`). What there is to pick is drawn, in tiles (`FilterTiles`): seats round a table, a dial, an icon, a cover. On a phone the
// bar has the field and the round button alone, and the page shows the same tiles in a sheet.

const PRESS = "rounded-full outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/30"
const ROUND = cn(PRESS, "relative flex size-10 shrink-0 items-center justify-center bg-foreground/8 text-foreground hover:bg-foreground/15 aria-expanded:bg-foreground aria-expanded:text-background md:size-13")

/** The capsule: the field, the segments and the round button on one line. */
function FilterBar({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="filter-bar" className={cn("flex h-12 w-full items-center rounded-full bg-muted pe-1 md:h-17 md:pe-2", className)} {...props} />
}

type FilterSegmentProps = {
  icon: HugeiconsIconProps["icon"]
  /** What it filters: "Players". */
  label: string
  /** What it says while nothing is asked: "Any". */
  any: string
  /** The pick, in a few words ("4 players"), none while nothing is asked. */
  value?: string
  /** Takes the pick back. */
  onClear: () => void
  /** What the cross says to a screen reader: "Clear". The name of the filter is added to it. */
  clearLabel: string
  /** What is in the panel, from what closes it. */
  children: (close: () => void) => React.ReactNode
  /** The panel's width. */
  contentClassName?: string
  className?: string
}

/** A filter of the bar: a press opens its panel and turns it white, and one with a pick has a cross that takes it back. */
function FilterSegment({ icon, label, any, value, onClear, clearLabel, children, contentClassName, className }: FilterSegmentProps) {
  const [open, setOpen] = React.useState(false)
  const picked = value !== undefined
  return (
    <div data-slot="filter-segment" data-picked={picked || undefined} className={cn("relative ms-1.5 flex shrink-0 items-center before:absolute before:-start-1 before:h-7 before:w-px before:bg-border", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger aria-label={`${label}: ${value ?? any}`} className={cn(PRESS, "flex h-13 items-center gap-3 ps-4 text-start hover:bg-foreground/5 aria-expanded:bg-foreground aria-expanded:text-background", picked ? "pe-11" : "pe-5")}>
          <HugeiconsIcon icon={icon} strokeWidth={2} className="size-5.5 shrink-0 opacity-75" aria-hidden="true" />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="text-xs opacity-60">{label}</span>
            <span className="max-w-36 truncate text-sm">{value ?? any}</span>
          </span>
        </PopoverTrigger>
        <PopoverContent align="center" sideOffset={16} aria-label={label} className={cn("w-auto p-2.5", contentClassName)}>
          {children(() => setOpen(false))}
        </PopoverContent>
      </Popover>
      {picked && (
        <button type="button" aria-label={`${clearLabel}: ${label}`} onClick={onClear} className={cn(PRESS, "absolute end-2.5 flex size-7 items-center justify-center opacity-60 hover:opacity-100", open && "text-background")}>
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2.5} className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

/** How many picks are behind the round button, at its corner. */
function FilterCount({ count, className }: { count: number; className?: string }) {
  if (count === 0) return null
  return <span aria-hidden="true" className={cn("absolute -end-0.5 -top-0.5 flex size-4.5 items-center justify-center rounded-full bg-foreground text-2xs text-background", className)}>{count}</span>
}

/** The round button that leads to the filters which have no segment: a trigger of the panel, or of a phone's sheet. */
function FilterButton({ className, children, ...props }: React.ComponentProps<"button">) {
  return (
    <button type="button" className={cn(ROUND, className)} {...props} data-slot="filter-button">
      <HugeiconsIcon icon={FilterHorizontalIcon} strokeWidth={2} className="size-5" aria-hidden="true" />
      {children}
    </button>
  )
}

/** The white button at the end of every bar: it sends the search where the results are on another page, and leads down to them where they are under the bar. It is the magnifier alone, round, until the bar has the room for its word (`lg`). */
function FilterSubmit({ className, children, ...props }: Omit<React.ComponentProps<"button">, "children"> & { children: string }) {
  return (
    <button type="button" data-slot="filter-submit" aria-label={children} className={cn(PRESS, "ms-1.5 flex size-13 shrink-0 items-center justify-center bg-foreground text-base text-background hover:bg-foreground/85 lg:w-auto lg:px-6", className)} {...props}>
      <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-5 lg:hidden" aria-hidden="true" />
      <span aria-hidden="true" className="max-lg:hidden">{children}</span>
    </button>
  )
}

/** The round button of a wide bar with its panel, where the filters with no segment stand one under the other. `children` is given what closes it. */
function FilterMore({ label, counts, children, className }: { label: string; counts?: React.ReactNode; children: (close: () => void) => React.ReactNode; className?: string }) {
  const [open, setOpen] = React.useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <FilterButton aria-label={label} className={cn("ms-1.5", className)}>
          {counts}
        </FilterButton>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={16} aria-label={label} className="w-136 gap-6">
        {children(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  )
}

/** A filter in a panel or a sheet that has several: its icon and its name over its tiles. */
function FilterSection({ icon, label, className, children }: { icon: HugeiconsIconProps["icon"]; label: string; className?: string; children: React.ReactNode }) {
  return (
    <section data-slot="filter-section" className={cn("flex flex-col gap-3", className)}>
      <h3 className="flex items-center gap-2 text-sm text-muted-foreground">
        <HugeiconsIcon icon={icon} strokeWidth={2} className="size-4.5" aria-hidden="true" />
        {label}
      </h3>
      {children}
    </section>
  )
}

type FilterTile<T> = {
  value: T
  /** What is written under the figure or at its end. A figure that says it all needs none. */
  label?: React.ReactNode
  /** The choice as a screen reader hears it, where the label is too short to say it: "4 players". */
  says?: string
  /** What draws the choice: `SeatsFigure`, `DialFigure`, an icon, a cover. */
  figure?: React.ReactNode
}

/** What there is to pick, as tiles: a figure over its label, or before it on one line (`inline`). The picks are white, and a press on one takes it back. `className` is the grid's columns. */
function FilterTiles<T extends string | number>({ label, tiles, picked, onToggle, inline = false, className }: { label: string; tiles: readonly FilterTile<T>[]; picked: readonly T[]; onToggle: (value: T) => void; inline?: boolean; className?: string }) {
  return (
    <div data-slot="filter-tiles" role="group" aria-label={label} className={cn("grid gap-2", className)}>
      {tiles.map((tile) => {
        const on = picked.includes(tile.value)
        return (
          <button
            key={tile.value}
            type="button"
            aria-pressed={on}
            aria-label={tile.says}
            onClick={() => onToggle(tile.value)}
            className={cn(
              "flex min-h-12 min-w-0 items-center rounded-2xl text-sm tabular-nums outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/30",
              inline ? "gap-3 px-4 text-start" : "flex-col justify-center gap-2 p-2.5 text-center",
              on ? "bg-foreground text-background" : "bg-foreground/5 hover:bg-foreground/10"
            )}
          >
            {tile.figure}
            {tile.label !== undefined && <span className="max-w-full truncate">{tile.label}</span>}
          </button>
        )
      })}
    </div>
  )
}

/** A round table with its seats round it and their number in the middle (`label`, "8+" for eight or more). */
function SeatsFigure({ count, label = String(count), className }: { count: number; label?: string; className?: string }) {
  const seats = Array.from({ length: count }, (_, index) => -Math.PI / 2 + (index * 2 * Math.PI) / count)
  // Rounded: the server and the browser do not write the last digits of a cosine alike
  const at = (value: number) => Math.round((32 + 25 * value) * 100) / 100
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-16", className)}>
      <circle cx="32" cy="32" r="15.5" className="fill-current opacity-15" />
      {seats.map((angle, index) => (
        <circle key={index} cx={at(Math.cos(angle))} cy={at(Math.sin(angle))} r="5" className="fill-current" />
      ))}
      <text x="32" y="38" textAnchor="middle" className="fill-current font-strong" fontSize="17">
        {label}
      </text>
    </svg>
  )
}

/** The face of a clock with a part of the hour filled in, from the top: `minutes` under 60. */
function DialFigure({ minutes, className }: { minutes: number; className?: string }) {
  const angle = (minutes / 60) * 2 * Math.PI
  const at = (value: number) => Math.round((32 + 24 * value) * 100) / 100
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-10", className)}>
      <circle cx="32" cy="32" r="29" className="fill-current opacity-15" />
      <path d={`M32 32V8A24 24 0 ${minutes > 30 ? 1 : 0} 1 ${at(Math.sin(angle))} ${at(-Math.cos(angle))}Z`} className="fill-current" />
    </svg>
  )
}

export { FilterBar, FilterButton, FilterCount, FilterMore, FilterSection, FilterSegment, FilterSubmit, FilterTiles, SeatsFigure, DialFigure }
export type { FilterSegmentProps, FilterTile }
