"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { HugeiconsIcon, type HugeiconsIconProps } from "@hugeicons/react"

import { BottomSheet } from "@pbgo/ui/platform/bottom-sheet"
import { Button } from "@pbgo/ui/platform/button"
import { FilterCount, FilterMore, FilterSection, FilterSegment } from "@pbgo/ui/platform/filter-bar"
import { cn } from "@pbgo/ui/utils"
import { useHubTexts } from "@/lib/i18n/site-locale"

/**
 * A filter of a page that lists something, said once and drawn where the window has the room (`ListFilterSegments`, `ListFilterSheet`): a segment of the bar (`segment`), else a section
 * behind the bar's round button, and, on a phone, a section of the sheet.
 */
export type ListFilter = {
  id: string
  icon: HugeiconsIconProps["icon"]
  /** "Players". */
  label: string
  /** The pick in a few words ("4 players"), none while nothing is asked. */
  value?: string
  onClear: () => void
  /** The filter is a segment of the bar, else it is behind the round button. */
  segment?: boolean
  /** What there is to pick, in the panel of its own segment (`alone`), or as a section among others. */
  tiles: (alone?: boolean) => ReactNode
  /** The width of the panel of its segment. */
  panel?: string
}

/** How many filters are set behind the round button. */
export function countBehind(filters: readonly ListFilter[]): number {
  return filters.filter((filter) => !filter.segment && filter.value !== undefined).length
}

/** The foot of every panel and of the sheet of a phone: the button that clears what it holds and the one that closes it and launches the search, which says what it finds ("Show 12 games"). */
function ListFilterFoot({ size, none, onClear, onShow, showLabel, className }: { size: "lg" | "xl"; none: boolean; onClear: () => void; onShow: () => void; showLabel: string; className?: string }) {
  const t = useHubTexts().filters
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button type="button" variant="ghost" size={size} disabled={none} onClick={onClear}>
        {t.clear}
      </Button>
      <Button type="button" size={size} className="ms-auto tabular-nums" onClick={onShow}>
        {showLabel}
      </Button>
    </div>
  )
}

/** Calls the last `send` once what comes before it is drawn: a pick that is taken back and the search without it are one press. */
export function useSendAfter(send: () => void): (change: () => void) => void {
  const last = useRef(send)
  useLayoutEffect(() => {
    last.current = send
  })
  return (change) => {
    flushSync(change)
    last.current()
  }
}

/** The filters at the end of the bar, from `md`: the segments, then the round button with the filters that have none. A pick waits in its panel: the button at its foot (`showLabel`) closes it and launches the search (`onShow`), and so does the cross of a segment, without its pick. */
export function ListFilterSegments({ filters, onClearAll, onShow, showLabel }: { filters: readonly ListFilter[]; onClearAll: () => void; onShow: () => void; showLabel: string }) {
  const t = useHubTexts().filters
  const sendAfter = useSendAfter(onShow)
  const behind = filters.filter((filter) => !filter.segment)
  const foot = (close: () => void, none: boolean, onClear: () => void) => (
    <ListFilterFoot
      size="lg"
      none={none}
      onClear={onClear}
      onShow={() => {
        close()
        onShow()
      }}
      showLabel={showLabel}
    />
  )
  return (
    <>
      {filters.map(({ id, label, value, onClear, segment, tiles, panel }) =>
        !segment ? null : (
          <FilterSegment key={id} label={label} any={t.noMatter} value={value} onClear={() => sendAfter(onClear)} clearLabel={t.clear} contentClassName={panel} className="max-md:hidden">
            {(close) => (
              <>
                {tiles(true)}
                {foot(close, value === undefined, onClear)}
              </>
            )}
          </FilterSegment>
        )
      )}
      {behind.length > 0 && (
        <FilterMore label={t.moreFilters} className="max-md:hidden" counts={<FilterCount count={countBehind(filters)} />}>
          {(close) => (
            <>
              {behind.map(({ id, icon, label, tiles }) => (
                <FilterSection key={id} icon={icon} label={label}>
                  {tiles()}
                </FilterSection>
              ))}
              {foot(close, filters.every((filter) => filter.value === undefined), onClearAll)}
            </>
          )}
        </FilterMore>
      )}
    </>
  )
}

/** Every filter of the page in a sheet that comes up from the foot of a phone's screen, with, at its foot, the button that clears them and the one that shows what they leave (`showLabel`: "Show 12 games"): it closes the sheet, or leads to them (`onShow`) where they are on another page. */
export function ListFilterSheet({ open, onClose, onShow = onClose, filters, onClearAll, showLabel }: { open: boolean; onClose: () => void; onShow?: () => void; filters: readonly ListFilter[]; onClearAll: () => void; showLabel: string }) {
  const t = useHubTexts().filters
  const none = filters.every((filter) => filter.value === undefined)
  return (
    <BottomSheet open={open} onClose={onClose} title={t.filters} showTitle fit>
      <div className="flex flex-col gap-7 px-4 pt-3 pb-6">
        {filters.map(({ id, icon, label, tiles }) => (
          <FilterSection key={id} icon={icon} label={label}>
            {tiles()}
          </FilterSection>
        ))}
      </div>
      <ListFilterFoot size="xl" className="sticky bottom-0 mt-auto bg-background px-4 pt-3 pb-[max(env(safe-area-inset-bottom),1rem)] *:last:flex-1" none={none} onClear={onClearAll} onShow={onShow} showLabel={showLabel} />
    </BottomSheet>
  )
}

/** The icon of a tile. */
export function TileIcon({ icon }: { icon: HugeiconsIconProps["icon"] }) {
  return <HugeiconsIcon icon={icon} strokeWidth={2} className="size-5 shrink-0" aria-hidden="true" />
}
