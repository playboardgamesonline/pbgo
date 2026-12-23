"use client"

import { useState, type ReactNode } from "react"
import { ToggleGroup, ToggleGroupItem } from "@pbgo/ui/platform/toggle-group"
import { cn } from "@pbgo/ui/utils"

export type CareerView = "stats" | "history"

/**
 * The layout of the career. From `lg` two columns: the activity and the partners (`aside`) at the left, and at the right the overview with the games (`stats`) over the history. On a tablet held upright one column: the overview, then the aside in two columns, then the history. On a phone that column would put the history very far down, so the
 * page is two views under one switch, the figures and the history: the switch is the phone's alone, and the view that is picked stays when the career is narrowed to a game (`initial` is the one the page opens on). Everything is drawn by the server and kept in the page: the switch only shows and hides.
 */
export function CareerViews({ initial, label, names, stats, aside, history }: { initial: CareerView; label: string; names: Record<CareerView, string>; stats: ReactNode; aside: ReactNode; history: ReactNode }) {
  const [view, setView] = useState(initial)
  const only = (mine: CareerView) => view !== mine && "max-md:hidden"
  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:gap-y-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <ToggleGroup type="single" variant="segmented" value={view} onValueChange={(next) => next && setView(next as CareerView)} aria-label={label} className="w-full md:hidden">
        {(["stats", "history"] as const).map((value) => (
          <ToggleGroupItem key={value} value={value}>
            {names[value]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className={cn("flex min-w-0 flex-col gap-6 md:gap-8 lg:col-start-2 lg:row-start-1", only("stats"))}>{stats}</div>
      <div className={cn("grid min-w-0 grid-cols-1 items-start gap-6 md:grid-cols-2 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:grid-cols-1 lg:content-start lg:gap-8", only("stats"))}>{aside}</div>
      <div className={cn("min-w-0 lg:col-start-2 lg:row-start-2", only("history"))}>{history}</div>
    </div>
  )
}
