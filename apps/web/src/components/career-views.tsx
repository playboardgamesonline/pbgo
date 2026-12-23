"use client"

import { useState, type ReactNode } from "react"
import { ToggleGroup, ToggleGroupItem } from "@pbgo/ui/platform/toggle-group"
import { cn } from "@pbgo/ui/utils"

export type CareerView = "stats" | "history"

/**
 * The layout of the career. From `md` the overview (`overview`) across the page, then two columns: the games they play the most (`games`) at the left, which stay in view while the page scrolls, and the history at the right, so that the latest games are seen without going down the page. A career narrowed to one game has
 * no `games`, and its history takes the width. On a phone one column would put the history very far down, so the page is two views under one switch, the figures and the history: the switch is the phone's alone, and the view that is picked stays when the career is narrowed to a game (`initial` is the one the page opens on).
 * Everything is drawn by the server and kept in the page: the switch only shows and hides.
 */
export function CareerViews({ initial, label, names, overview, games, history }: { initial: CareerView; label: string; names: Record<CareerView, string>; overview: ReactNode; games: ReactNode | null; history: ReactNode }) {
  const [view, setView] = useState(initial)
  const only = (mine: CareerView) => view !== mine && "max-md:hidden"
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <ToggleGroup type="single" variant="segmented" value={view} onValueChange={(next) => next && setView(next as CareerView)} aria-label={label} className="w-full md:hidden">
        {(["stats", "history"] as const).map((value) => (
          <ToggleGroupItem key={value} value={value}>
            {names[value]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className={cn("min-w-0", only("stats"))}>{overview}</div>
      <div className={cn("grid min-w-0 grid-cols-1 gap-6", games !== null && "md:grid-cols-[17rem_minmax(0,1fr)] lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-8")}>
        {/* Under the head of the page and the row of the games, which stay there too */}
        {games !== null && <div className={cn("min-w-0 md:sticky md:top-[calc(var(--head)+4.5rem)] md:self-start", only("stats"))}>{games}</div>}
        <div className={cn("min-w-0", only("history"))}>{history}</div>
      </div>
    </div>
  )
}
