"use client"

import { suggestCredits } from "@pbgo/catalog/credits"
import { filterGames, suggestGames } from "@pbgo/catalog/filter"
import { useGameFilters } from "@/components/game-filters"
import { useGameSearch } from "@/components/game-search"
import { leavePhoneSearch, PhoneSearch, PhoneSearchResult } from "@/components/phone-search"
import { nameSearch, SearchCredits } from "@/components/search-credits"
import { useHubTexts } from "@/lib/i18n/site-locale"

/** The search screen of `/games` on a member's phone (`PhoneSearch`): the text and the filters that the bar holds (`GameSearch`), and, while something is typed, the games it finds as rows, each leading to its page, then the designers and artists and the publishers (`SearchCredits`), each launching the search of its name. Sending it shows its results on the page. */
export function GamesPhoneSearch() {
  const { games, categories, draft, setDraft, dismiss, send } = useGameSearch()
  const { filters, clearAll, showLabel } = useGameFilters({ categories, filter: draft, pick: setDraft, found: filterGames(games, draft).length })
  const t = useHubTexts()
  const found = suggestGames(games, draft.query)
  return (
    <PhoneSearch label={t.search.label} placeholder={t.search.placeholder} query={draft.query} onQueryChange={(query) => setDraft({ ...draft, query })} onSearch={(inScreen) => send(inScreen)} filters={filters} onClearAll={clearAll} onDismiss={dismiss} showLabel={showLabel}>
      {draft.query.trim() === "" ? null : found.length > 0 ? (
        <div className="flex flex-col gap-3">
        <ul className="flex flex-col">
          {found.map((game) => (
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
        <SearchCredits {...suggestCredits(games, draft.query)} onPick={(name) => send(leavePhoneSearch(), nameSearch(name))} />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1 px-6 pt-16 text-center">
          <p className="text-base text-foreground">{t.list.noMatch}</p>
          <p className="text-sm text-muted-foreground">{t.list.noMatchHint}</p>
        </div>
      )}
    </PhoneSearch>
  )
}
