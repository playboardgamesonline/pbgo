"use client"

import type { ReactNode } from "react"
import { HugeiconsIcon, type HugeiconsIconProps } from "@hugeicons/react"

import { BottomSheet } from "@pbgo/ui/platform/bottom-sheet"
import { Button } from "@pbgo/ui/platform/button"
import { FilterCount, FilterMore, FilterSection, FilterSegment } from "@pbgo/ui/platform/filter-bar"
import { useHubTexts } from "@/lib/i18n/site-locale"

/**
 * A filter of a page that lists something, said once and drawn where the window has the room (`ListFilterSegments`, `ListFilterSheet`): a segment of the bar from the breakpoint of `segment`, else a section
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
  /** From which width the filter is a segment of the bar: none, and it is always behind the round button. */
  segment?: "md" | "lg"
  /** What there is to pick. `done` closes the panel of a segment that holds one choice; a section of several filters has none. */
  tiles: (done?: () => void) => ReactNode
  /** The width of the panel of its segment. */
  panel?: string
}

/** The filters that are set behind the round button: from `lg`, and between `md` and it, where fewer of them are segments. */
export function countBehind(filters: readonly ListFilter[]): { md: number; lg: number } {
  const behind = filters.filter((filter) => filter.value !== undefined && filter.segment !== "md")
  return { md: behind.length, lg: behind.filter((filter) => filter.segment === undefined).length }
}

/** The filters at the end of the bar, from `md`: the segments, then the round button with the filters that have none. */
export function ListFilterSegments({ filters, onClearAll }: { filters: readonly ListFilter[]; onClearAll: () => void }) {
  const t = useHubTexts().filters
  const behind = filters.filter((filter) => filter.segment !== "md")
  const always = behind.some((filter) => filter.segment === undefined)
  const counts = countBehind(filters)
  return (
    <>
      {filters.map(({ id, icon, label, value, onClear, segment, tiles, panel }) =>
        segment === undefined ? null : (
          <FilterSegment key={id} icon={icon} label={label} any={t.noMatter} value={value} onClear={onClear} clearLabel={t.clear} contentClassName={panel} className={segment === "md" ? "max-md:hidden" : "max-lg:hidden"}>
            {tiles}
          </FilterSegment>
        )
      )}
      {behind.length > 0 && (
        <FilterMore
          label={t.moreFilters}
          className={always ? "max-md:hidden" : "max-md:hidden lg:hidden"}
          counts={
            <>
              <FilterCount count={counts.md} className="lg:hidden" />
              <FilterCount count={counts.lg} className="max-lg:hidden" />
            </>
          }
        >
          {behind.map(({ id, icon, label, segment, tiles }) => (
            <FilterSection key={id} icon={icon} label={label} className={segment === "lg" ? "lg:hidden" : undefined}>
              {tiles()}
            </FilterSection>
          ))}
          {filters.some((filter) => filter.value !== undefined) && (
            <Button type="button" variant="ghost" className="self-start" onClick={onClearAll}>
              {t.clear}
            </Button>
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
      <div className="sticky bottom-0 mt-auto flex items-center gap-2 bg-background px-4 pt-3 pb-[max(env(safe-area-inset-bottom),1rem)]">
        <Button type="button" variant="ghost" size="xl" disabled={none} onClick={onClearAll}>
          {t.clear}
        </Button>
        <Button type="button" size="xl" className="flex-1" onClick={onShow}>
          {showLabel}
        </Button>
      </div>
    </BottomSheet>
  )
}

/** The icon of a tile. */
export function TileIcon({ icon }: { icon: HugeiconsIconProps["icon"] }) {
  return <HugeiconsIcon icon={icon} strokeWidth={2} className="size-5 shrink-0" aria-hidden="true" />
}
