"use client"

import { useGameSearch } from "@/components/game-search"
import { PhoneRanking, PhoneSearch, PhoneSearchResult } from "@/components/phone-search"
import { SearchFilters } from "@/components/search-filters"
import { useHubTexts } from "@/lib/i18n/site-locale"

/** How many games the screen of the most popular ones ranks. */
const RANKED = 20

/**
 * The screens of `/games` on a member's phone: the search (`PhoneSearch`: the text and the filters of the page's search, `GameSearch`, and the games they find as rows, each leading to its page) and
 * the most popular games, ranked in the order of the catalog, its hotness (`PhoneRanking`, opened by the podium of the top row).
 */
export function GamesPhoneSearch() {
  const { games, filter, setQuery, shown } = useGameSearch()
  const t = useHubTexts()
  const title = t.sort.trending
  return (
    <>
      <PhoneRanking title={title}>
        <ol className="flex flex-col">
          {games.slice(0, RANKED).map((game, index) => (
            <li key={game.slug} className="flex items-center gap-1">
              <span className="w-8 shrink-0 text-center font-heading text-xl text-muted-foreground tabular-nums">{index + 1}</span>
              <PhoneSearchResult
                className="min-w-0 flex-1"
                href={game.props.href}
                data-game={game.live ? game.slug : undefined}
                picture={game.props.picture ?? game.props.logo}
                pictureFills={game.props.picture !== undefined}
                title={game.name}
                detail={[game.props.players, game.props.duration].filter(Boolean).join(" · ")}
              />
            </li>
          ))}
        </ol>
      </PhoneRanking>
      <PhoneSearch label={t.search.label} placeholder={t.search.placeholder} query={filter.query} onQueryChange={setQuery} filters={<SearchFilters />} ranking={title}>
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
    </>
  )
}
