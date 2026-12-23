"use client"

import { Brain02Icon, ChildIcon, GridViewIcon, HourglassIcon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { AGE_LIMITS, ANY_AGE, ANY_COMPLEXITY, COMPLEXITY_LEVELS, MANY_PLAYERS, NO_FILTER, PLAYER_COUNTS, countFilters } from "@pbgo/catalog/filter"
import { Button } from "@pbgo/ui/platform/button"
import { Combobox } from "@pbgo/ui/platform/combobox"
import { FilterChoices, FilterPill } from "@pbgo/ui/platform/filter-pill"
import { cn } from "@pbgo/ui/utils"
import { useGameSearch } from "@/components/game-search"
import { categoryIcon } from "@/lib/category-icons"
import { categoryName } from "@/lib/i18n/hub"
import { useHubTexts, useSiteLocale } from "@/lib/i18n/site-locale"

/** The limits of duration that the panel offers, in minutes, among those an address can hold (`DURATION_LIMITS`). */
const MINUTES = [10, 15, 20, 30, 45, 55] as const
/** The last age and the last complexity are no limit, so they are not picks: the cross of the pill is. */
const AGES = AGE_LIMITS.filter((age) => age < ANY_AGE)
const LEVELS = COMPLEXITY_LEVELS.filter((level) => level < ANY_COMPLEXITY)

/** How complex a game is, as bars that fill: the scale of the filter of the home. */
function Bars({ level }: { level: number }) {
  return (
    <span aria-hidden="true" className="flex gap-1">
      {COMPLEXITY_LEVELS.map((step) => (
        <span key={step} className={cn("h-3.5 w-1 rounded-full bg-current", step > level && "opacity-25")} />
      ))}
    </span>
  )
}

/**
 * The filters of the games as pills, beside the field of `/games` and under the one of a phone's search screen: the category, the players, the duration, the complexity and the age. Each opens a panel of
 * large choices, filters the list at once and goes into the address (`GameSearch`). From two picks, a button clears them all, the text apart. The rules are `@pbgo/catalog/filter`'s.
 */
export function GamePills() {
  const { categories, filter, pick } = useGameSearch()
  const t = useHubTexts().filters
  const locale = useSiteLocale()
  const nameOf = (category: string) => categoryName(category, locale)
  return (
    <>
      <FilterPill
        icon={GridViewIcon}
        label={t.category}
        value={filter.categories.length > 0 ? filter.categories.map(nameOf).join(", ") : undefined}
        onClear={() => pick({ ...filter, categories: [] })}
        clearLabel={t.clear}
        contentClassName="w-64 gap-0 p-0 pt-2"
      >
        {categories.length > 0 ? (
          <Combobox
            options={categories.map((name) => ({ value: name, label: nameOf(name), icon: categoryIcon(name) }))}
            value={filter.categories}
            onValueChange={(next) => pick({ ...filter, categories: next })}
            aria-label={t.categories}
            placeholder={t.searchCategories}
            empty={t.noCategoryMatches}
          />
        ) : (
          <p className="px-4 pt-2 pb-4 text-sm text-muted-foreground">{t.noCategory}</p>
        )}
      </FilterPill>
      <FilterPill
        icon={UserMultipleIcon}
        label={t.players}
        value={filter.players === null ? undefined : filter.players >= MANY_PLAYERS ? `${filter.players}+` : t.playersSays(filter.players, false)}
        onClear={() => pick({ ...filter, players: null })}
        clearLabel={t.clear}
      >
        {(close) => (
          <FilterChoices
            title={t.players}
            choices={PLAYER_COUNTS.map((count) => ({ value: count, label: count >= MANY_PLAYERS ? `${count}+` : count, says: t.playersSays(count, count >= MANY_PLAYERS) }))}
            picked={PLAYER_COUNTS.find((count) => count === filter.players) ?? null}
            onPick={(players) => {
              pick({ ...filter, players })
              close()
            }}
          />
        )}
      </FilterPill>
      <FilterPill
        icon={HourglassIcon}
        label={t.duration}
        value={filter.duration === null ? undefined : `≤ ${filter.duration}′`}
        onClear={() => pick({ ...filter, duration: null })}
        clearLabel={t.clear}
      >
        {(close) => (
          <FilterChoices
            title={t.longest}
            columns={3}
            choices={MINUTES.map((minutes) => ({ value: minutes, label: `${minutes}′`, says: t.upToMinutes(minutes) }))}
            picked={MINUTES.find((minutes) => minutes === filter.duration) ?? null}
            onPick={(duration) => {
              pick({ ...filter, duration })
              close()
            }}
          />
        )}
      </FilterPill>
      <FilterPill
        icon={Brain02Icon}
        label={t.complexity}
        value={filter.complexity === null ? undefined : `≤ ${t.complexityNames[filter.complexity - 1] ?? filter.complexity}`}
        onClear={() => pick({ ...filter, complexity: null })}
        clearLabel={t.clear}
        contentClassName="p-3"
      >
        {(close) => (
          <FilterChoices
            title={t.complexity}
            columns={1}
            choices={LEVELS.map((level) => ({
              value: level,
              label: (
                <>
                  <span className="first-letter:uppercase">{t.complexityNames[level - 1]}</span>
                  <Bars level={level} />
                </>
              ),
              says: `${t.complexityUpTo(level, COMPLEXITY_LEVELS.length)}, ${t.complexityNames[level - 1] ?? ""}`,
            }))}
            picked={LEVELS.find((level) => level === filter.complexity) ?? null}
            onPick={(complexity) => {
              pick({ ...filter, complexity })
              close()
            }}
          />
        )}
      </FilterPill>
      <FilterPill icon={ChildIcon} label={t.age} value={filter.age === null ? undefined : `${filter.age}+`} onClear={() => pick({ ...filter, age: null })} clearLabel={t.clear}>
        {(close) => (
          <FilterChoices
            title={t.age}
            columns={3}
            choices={AGES.map((age) => ({ value: age, label: `${age}+` }))}
            picked={AGES.find((age) => age === filter.age) ?? null}
            onPick={(age) => {
              pick({ ...filter, age })
              close()
            }}
          />
        )}
      </FilterPill>
      {countFilters({ ...filter, query: "" }) > 1 && (
        <Button type="button" variant="ghost" className="h-12 shrink-0 rounded-full px-4" onClick={() => pick({ ...NO_FILTER, query: filter.query })}>
          {t.clear}
        </Button>
      )}
    </>
  )
}
