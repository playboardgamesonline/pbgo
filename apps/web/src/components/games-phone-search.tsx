"use client"

import { useGameFilters } from "@/components/game-filters"
import { useGameSearch } from "@/components/game-search"
import { PhoneSearch, PhoneSearchResult } from "@/components/phone-search"
import { useHubTexts } from "@/lib/i18n/site-locale"

/** The search screen of `/games` on a member's phone (`PhoneSearch`): the text and the filters of the page's search (`GameSearch`), and the games they find as rows, each leading to its page. */
export function GamesPhoneSearch() {
  const { categories, filter, pick, setQuery, shown } = useGameSearch()
  const { filters, clearAll, showLabel } = useGameFilters({ categories, filter, pick, found: shown.length })
  const t = useHubTexts()
  return (
    <PhoneSearch label={t.search.label} placeholder={t.search.placeholder} query={filter.query} onQueryChange={setQuery} filters={filters} onClearAll={clearAll} showLabel={showLabel}>
      {shown.length > 0 ? (
        <ul className="flex flex-col">
          {shown.map((game) => (
            <li key={game.slug}>
              <PhoneSearchResult
                href={game.props.href}
                data-game={game.live ? game.slug : undefined}
                picture={game.props.picture ?? game.props.logo}
                pictureFills={game.props.picture !== undefined}
                title={game.name}
                detail={[game.props.players, game.props.duration].filter(Boolean).join(" · ")}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-1 px-6 pt-16 text-center">
          <p className="text-base text-foreground">{t.list.noMatch}</p>
          <p className="text-sm text-muted-foreground">{t.list.noMatchHint}</p>
        </div>
      )}
    </PhoneSearch>
  )
}
