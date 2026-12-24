"use client"

import { Brain02Icon, ChildIcon, GridViewIcon, HourglassIcon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { AGE_LIMITS, ANY_AGE, ANY_COMPLEXITY, COMPLEXITY_LEVELS, MANY_PLAYERS, NO_FILTER, PLAYER_COUNTS, type GameFilter } from "@pbgo/catalog/filter"
import { DialFigure, FilterTiles, SeatsFigure } from "@pbgo/ui/platform/filter-bar"
import { cn } from "@pbgo/ui/utils"
import { TileIcon, type ListFilter } from "@/components/list-filters"
import { categoryIcon } from "@/lib/category-icons"
import { categoryName } from "@/lib/i18n/hub"
import { useHubTexts, useSiteLocale } from "@/lib/i18n/site-locale"

/** The limits of duration that the panel offers, in minutes, among those an address can hold (`DURATION_LIMITS`). */
const MINUTES = [10, 15, 20, 30, 45, 55] as const
/** The last age and the last complexity are no limit, so they are not picks: taking the pick back is. */
const AGES = AGE_LIMITS.filter((age) => age < ANY_AGE)
const LEVELS = COMPLEXITY_LEVELS.filter((level) => level < ANY_COMPLEXITY)

/** How complex a game is, as bars that fill: the scale of the filter of the home. */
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
 * The filters of a search of the games, for the bar and the sheet of a phone (`ListFilter`), from the picks and the way to change them: the players as seats round a table, the duration as a dial and the category
 * with its icon are segments of the bar, the complexity and the age stand behind its round button. `/games` filters its list at once (`GameSearch`), the public home sends the picks there (`HomeSearch`). `found` is
 * how many games they leave, which the button of the sheet says. The rules are `@pbgo/catalog/filter`'s.
 */
export function useGameFilters({ categories, filter, pick, found }: { categories: readonly string[]; filter: GameFilter; pick: (next: GameFilter) => void; found: number }): { filters: ListFilter[]; clearAll: () => void; showLabel: string } {
  const words = useHubTexts()
  const t = words.filters
  const locale = useSiteLocale()
  const nameOf = (category: string) => categoryName(category, locale)
  const one = <T,>(value: T, now: T | null) => (value === now ? null : value)

  const filters: ListFilter[] = [
    {
      id: "players",
      icon: UserMultipleIcon,
      label: t.players,
      value: filter.players === null ? undefined : filter.players >= MANY_PLAYERS ? `${filter.players}+` : t.playersSays(filter.players, false),
      onClear: () => pick({ ...filter, players: null }),
      segment: "md",
      tiles: (done) => (
        <FilterTiles
          label={t.players}
          className="grid-cols-4"
          tiles={PLAYER_COUNTS.map((count) => ({ value: count, figure: <SeatsFigure count={count} label={count >= MANY_PLAYERS ? `${count}+` : undefined} className="size-14 md:size-18" />, says: t.playersSays(count, count >= MANY_PLAYERS) }))}
          picked={PLAYER_COUNTS.filter((count) => count === filter.players)}
          onToggle={(players) => {
            pick({ ...filter, players: one(players, filter.players) })
            done?.()
          }}
        />
      ),
    },
    {
      id: "duration",
      icon: HourglassIcon,
      label: t.duration,
      value: filter.duration === null ? undefined : `≤ ${filter.duration}′`,
      onClear: () => pick({ ...filter, duration: null }),
      segment: "md",
      panel: "w-88",
      tiles: (done) => (
        <FilterTiles
          label={t.longest}
          className={done ? "grid-cols-3" : "grid-cols-6 max-md:gap-1.5"}
          tiles={MINUTES.map((minutes) => ({ value: minutes, label: `${minutes}′`, figure: <DialFigure minutes={minutes} className={done ? "size-12" : "size-8"} />, says: t.upToMinutes(minutes) }))}
          picked={MINUTES.filter((minutes) => minutes === filter.duration)}
          onToggle={(duration) => {
            pick({ ...filter, duration: one(duration, filter.duration) })
            done?.()
          }}
        />
      ),
    },
    {
      id: "category",
      icon: GridViewIcon,
      label: t.category,
      value: filter.categories.length > 0 ? filter.categories.map(nameOf).join(", ") : undefined,
      onClear: () => pick({ ...filter, categories: [] }),
      segment: "lg",
      panel: "w-184",
      // Several at once, so the panel stays open
      tiles: (done) =>
        categories.length > 0 ? (
          <FilterTiles
            inline
            label={t.categories}
            className={done ? "grid-cols-4" : "grid-cols-2 md:grid-cols-3"}
            tiles={categories.map((name) => ({ value: name, label: nameOf(name), figure: <TileIcon icon={categoryIcon(name)} /> }))}
            picked={filter.categories}
            onToggle={(name) => pick({ ...filter, categories: filter.categories.includes(name) ? filter.categories.filter((other) => other !== name) : [...filter.categories, name] })}
          />
        ) : (
          <p className="text-sm text-muted-foreground">{t.noCategory}</p>
        ),
    },
    {
      id: "complexity",
      icon: Brain02Icon,
      label: t.complexity,
      value: filter.complexity === null ? undefined : `≤ ${t.complexityNames[filter.complexity - 1] ?? filter.complexity}`,
      onClear: () => pick({ ...filter, complexity: null }),
      tiles: () => (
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
          onToggle={(complexity) => pick({ ...filter, complexity: one(complexity, filter.complexity) })}
        />
      ),
    },
    {
      id: "age",
      icon: ChildIcon,
      label: t.age,
      value: filter.age === null ? undefined : `${filter.age}+`,
      onClear: () => pick({ ...filter, age: null }),
      tiles: () => <FilterTiles label={t.age} className="grid-cols-5" tiles={AGES.map((age) => ({ value: age, label: `${age}+` }))} picked={AGES.filter((age) => age === filter.age)} onToggle={(age) => pick({ ...filter, age: one(age, filter.age) })} />,
    },
  ]
  return { filters, clearAll: () => pick({ ...NO_FILTER, query: filter.query }), showLabel: t.show(words.list.games(found)) }
}
