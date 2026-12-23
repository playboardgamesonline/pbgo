"use client"

import * as React from "react"
import { ArrowDown01Icon, Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type HugeiconsIconProps } from "@hugeicons/react"

import { cn } from "../utils"
import { Popover, PopoverContent, PopoverTrigger } from "./popover"

// The filters of a list, as a row of pills beside its search (`SearchField`): one pill for each thing to filter on. A pill that asks for nothing is outlined and says what it filters ("Players"); one with a
// pick is white and says the pick ("4 players"), with a cross that takes it back. What there is to pick is in a panel the pill opens, as large choices to press, never as a small control in the row.

/** The outline of a pill that asks for nothing, and the white of one that does. */
const IDLE = "border-border text-foreground hover:bg-muted has-data-[state=open]:bg-muted"
const PICKED = "border-transparent bg-foreground text-background"
const PILL = "inline-flex h-12 shrink-0 items-center rounded-full border text-sm whitespace-nowrap transition-colors"
const PRESS = "flex h-full items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/30"

/** The row of the pills: one line, which scrolls sideways where they do not fit. */
function FilterRow({ className, ...props }: React.ComponentProps<"div">) {
  // The padding leaves the ring of the focus its room inside the box that scrolls, and the margin gives it back to the page
  return <div data-slot="filter-row" role="group" className={cn("-m-1 flex min-w-0 items-center gap-2 overflow-x-auto p-1 [scrollbar-width:none]", className)} {...props} />
}

type FilterPillProps = {
  icon: HugeiconsIconProps["icon"]
  /** What it filters: "Players". */
  label: string
  /** The pick, in a few words ("4 players"), none while nothing is asked. */
  value?: string
  /** Takes the pick back. */
  onClear: () => void
  /** What the cross says to a screen reader: "Clear". The name of the filter is added to it. */
  clearLabel: string
  /** What is in the panel: what there is to pick, or a function of what closes the panel. */
  children: React.ReactNode | ((close: () => void) => React.ReactNode)
  /** The panel's width and padding. */
  contentClassName?: string
}

/** A filter that opens a panel: see the top of the file. */
function FilterPill({ icon, label, value, onClear, clearLabel, children, contentClassName }: FilterPillProps) {
  const [open, setOpen] = React.useState(false)
  const picked = value !== undefined
  return (
    <span data-slot="filter-pill" data-picked={picked || undefined} className={cn(PILL, picked ? PICKED : IDLE)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger className={cn(PRESS, "gap-2 pl-4", picked ? "pr-1.5" : "pr-3.5")} aria-label={picked ? `${label}: ${value}` : undefined}>
          <HugeiconsIcon icon={icon} strokeWidth={2} className="size-4.5 shrink-0" aria-hidden="true" />
          <span className="max-w-48 truncate">{value ?? label}</span>
          {!picked && <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />}
        </PopoverTrigger>
        <PopoverContent aria-label={label} className={contentClassName}>
          {typeof children === "function" ? children(() => setOpen(false)) : children}
        </PopoverContent>
      </Popover>
      {picked && (
        <button type="button" aria-label={`${clearLabel}: ${label}`} onClick={onClear} className={cn(PRESS, "pr-4 pl-1.5 opacity-60 hover:opacity-100")}>
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2.5} className="size-4" aria-hidden="true" />
        </button>
      )}
    </span>
  )
}

/** A filter that is only on or off: a pill that is pressed, with no panel. */
function FilterToggle({ pressed, onPressedChange, className, ...props }: Omit<React.ComponentProps<"button">, "type" | "onClick"> & { pressed: boolean; onPressedChange: (pressed: boolean) => void }) {
  return (
    <button
      data-slot="filter-toggle"
      type="button"
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      className={cn(PILL, "px-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/30", pressed ? PICKED : IDLE, className)}
      {...props}
    />
  )
}

type FilterChoice<T> = {
  value: T
  /** What the choice shows: "4", "≤ 30′". */
  label: React.ReactNode
  /** The choice as a screen reader hears it, where the label is too short to say it: "4 players". */
  says?: string
}

/**
 * What there is to pick in the panel of a pill, one at a time: a heading, then large choices in a grid of `columns`, or one under the other (`columns` of 1). The pick is white, and pressing it again
 * takes it back (`onPick(null)`).
 */
function FilterChoices<T extends string | number>({
  title,
  choices,
  picked,
  onPick,
  columns = 4,
}: {
  title: string
  choices: readonly FilterChoice<T>[]
  picked: T | null
  onPick: (next: T | null) => void
  columns?: 1 | 3 | 4
}) {
  return (
    <div data-slot="filter-choices" role="group" aria-label={title} className="flex flex-col gap-3">
      <p aria-hidden="true" className="px-1 text-sm text-muted-foreground">
        {title}
      </p>
      <div className={cn("grid", columns === 1 ? "grid-cols-1 gap-1" : columns === 3 ? "grid-cols-3 gap-2" : "grid-cols-4 gap-2")}>
        {choices.map((choice) => {
          const on = choice.value === picked
          return (
            <button
              key={choice.value}
              type="button"
              aria-pressed={on}
              aria-label={choice.says}
              onClick={() => onPick(on ? null : choice.value)}
              className={cn(
                "flex h-12 items-center rounded-full text-base tabular-nums outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/30",
                columns === 1 ? "justify-between gap-4 px-4 text-sm" : "justify-center",
                on ? "bg-foreground text-background" : columns === 1 ? "hover:bg-foreground/10" : "bg-foreground/5 hover:bg-foreground/10"
              )}
            >
              {choice.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export { FilterRow, FilterPill, FilterToggle, FilterChoices }
export type { FilterChoice, FilterPillProps }
