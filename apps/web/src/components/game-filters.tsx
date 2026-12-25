"use client"

import { Brain02Icon, ChildIcon, GridViewIcon, HourglassIcon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { AGE_LIMITS, ANY_AGE, ANY_COMPLEXITY, COMPLEXITY_LEVELS, MANY_PLAYERS, PLAYER_COUNTS, type GameFilter } from "@pbgo/catalog/filter"
import { DialFigure, FilterSection, FilterTiles, SeatsFigure } from "@pbgo/ui/platform/filters"
import { cn } from "@pbgo/ui/utils"
import { categoryIcon } from "@/lib/category-icons"
import { categoryName } from "@/lib/i18n/hub"
import { useHubTexts, useSiteLocale } from "@/lib/i18n/site-locale"

/** The limits of duration that the filters offer, in minutes, among those an address can hold (`DURATION_LIMITS`). */
const MINUTES = [10, 15, 20, 30, 45, 55] as const
/** The last age and the last complexity are no limit, so they are not picks: taking the pick back is. */
const AGES = AGE_LIMITS.filter((age) => age < ANY_AGE)
const LEVELS = COMPLEXITY_LEVELS.filter((level) => level < ANY_COMPLEXITY)

/** How complex a game is, as bars that fill. */
function Bars({ level }: { level: number }) {
  return (
    <span aria-hidden="true" className="flex shrink-0 gap-1">
      {COMPLEXITY_LEVELS.map((step) => (
        <span key={step} className={cn("h-3.5 w-1 rounded-full bg-current", step > level && "opacity-25")} />
      ))}
    </span>
  )
}

/**
 * The filters of a search of the games, one under the other, in the window of the search (`SiteSearch`): the players as seats round a table, the duration as a dial, the categories the games have (`categories`) with their icon, the complexity and the age. A pick changes the search that
 * the window holds (`onChange`) and nothing on the page until it is sent. The rules are `@pbgo/catalog/filter`'s.
 */
export function GameFilters({ categories, filter, onChange }: { categories: readonly string[]; filter: GameFilter; onChange: (next: GameFilter) => void }) {
  const t = useHubTexts().filters
  const locale = useSiteLocale()
  const one = <T,>(value: T, now: T | null) => (value === now ? null : value)

  return (
    <div className="grid gap-7 md:grid-cols-2">
      <FilterSection icon={UserMultipleIcon} label={t.players} className="md:col-span-2">
        <FilterTiles
          label={t.players}
          className="grid-cols-4 md:grid-cols-8"
          tiles={PLAYER_COUNTS.map((count) => ({ value: count, figure: <SeatsFigure count={count} label={count >= MANY_PLAYERS ? `${count}+` : undefined} className="size-14" />, says: t.playersSays(count, count >= MANY_PLAYERS) }))}
          picked={PLAYER_COUNTS.filter((count) => count === filter.players)}
          onToggle={(players) => onChange({ ...filter, players: one(players, filter.players) })}
        />
      </FilterSection>
      <FilterSection icon={HourglassIcon} label={t.longest} className="md:col-span-2">
        <FilterTiles
          label={t.longest}
          className="grid-cols-6 max-md:gap-1.5"
          tiles={MINUTES.map((minutes) => ({ value: minutes, label: `${minutes}′`, figure: <DialFigure minutes={minutes} className="size-8" />, says: t.upToMinutes(minutes) }))}
          picked={MINUTES.filter((minutes) => minutes === filter.duration)}
          onToggle={(duration) => onChange({ ...filter, duration: one(duration, filter.duration) })}
        />
      </FilterSection>
      {categories.length > 0 && (
        <FilterSection icon={GridViewIcon} label={t.categories} className="md:col-span-2">
          <FilterTiles
            inline
            label={t.categories}
            className="grid-cols-2 md:grid-cols-4"
            tiles={categories.map((name) => ({ value: name, label: categoryName(name, locale), figure: <HugeiconsIcon icon={categoryIcon(name)} strokeWidth={2} className="size-5 shrink-0" aria-hidden="true" /> }))}
            picked={filter.categories}
            onToggle={(name) => onChange({ ...filter, categories: filter.categories.includes(name) ? filter.categories.filter((other) => other !== name) : [...filter.categories, name] })}
          />
        </FilterSection>
      )}
      <FilterSection icon={Brain02Icon} label={t.complexity}>
        <FilterTiles
          inline
          label={t.complexity}
          className="grid-cols-2"
          tiles={LEVELS.map((level) => ({
            value: level,
            label: <span className="inline-block first-letter:uppercase">{t.complexityNames[level - 1]}</span>,
            figure: <Bars level={level} />,
            says: `${t.complexityUpTo(level, COMPLEXITY_LEVELS.length)}, ${t.complexityNames[level - 1] ?? ""}`,
          }))}
          picked={LEVELS.filter((level) => level === filter.complexity)}
          onToggle={(complexity) => onChange({ ...filter, complexity: one(complexity, filter.complexity) })}
        />
      </FilterSection>
      <FilterSection icon={ChildIcon} label={t.age}>
        <FilterTiles label={t.age} className="grid-cols-5" tiles={AGES.map((age) => ({ value: age, label: `${age}+` }))} picked={AGES.filter((age) => age === filter.age)} onToggle={(age) => onChange({ ...filter, age: one(age, filter.age) })} />
      </FilterSection>
    </div>
  )
}
