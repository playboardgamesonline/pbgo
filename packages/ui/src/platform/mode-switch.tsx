"use client"

import * as React from "react"
import { cn } from "../utils"
import { ToggleGroup, ToggleGroupItem } from "./toggle-group"

// The switch at the top of the signed-in home's play zone: one case for each thing the zone does (Normal, Ranked, Custom), each its name alone, and nothing else. It is a segmented toggle (`ToggleGroup`) a step bigger than the one of a form, and it fits
// what it holds: it is as wide as its cases, centred in its column unless the page says otherwise (`className`), never the width of the page. The thumb glides to the case that is picked. Its corners are rounder than a form's toggle and short of a capsule
// (`rounded-2xl`, about 22px, and `rounded-xl`, about 17px, for the cases: near the switch's radius less its padding, so that they stay concentric). In a narrow column the cases keep their names with less room at their sides: the names are short words.
// A switch that is `disabled` shows the case that is picked as strong as when it is set. It decides nothing: `onValueChange` is how the page keeps the mode.

/** A case of the switch: the value the page keeps and its name. */
type ModeOption<T extends string = string> = { value: T; label: string }

type ModeSwitchProps<T extends string> = Omit<React.ComponentProps<"div">, "onChange" | "children" | "role" | "defaultValue"> & {
  options: readonly ModeOption<T>[]
  value: T
  onValueChange: (value: T) => void
  /** The switch cannot be pressed (a search is on): it shows the case that is picked. */
  disabled?: boolean
  /** Names the switch for a screen reader. */
  "aria-label": string
}

function ModeSwitch<T extends string>({ options, value, onValueChange, disabled = false, className, "aria-label": label, ...props }: ModeSwitchProps<T>) {
  return (
    <div data-slot="mode-switch" className={cn("@container/mode-switch flex w-full justify-center", className)} {...props}>
      <ToggleGroup type="single" variant="segmented" value={value} disabled={disabled} onValueChange={(next) => next && onValueChange(next as T)} aria-label={label} className="w-fit max-w-full rounded-2xl p-1.5">
        {options.map((option) => (
          <ToggleGroupItem
            key={option.value}
            value={option.value}
            fit
            className="h-12 rounded-xl px-6 text-base data-[state=on]:disabled:opacity-100 @max-md/mode-switch:px-4"
          >
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

export { ModeSwitch }
export type { ModeOption, ModeSwitchProps }
