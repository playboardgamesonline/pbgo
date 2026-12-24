"use client"

import { useState, type MouseEvent } from "react"
import { flushSync } from "react-dom"
import { Cards01Icon, Medal01Icon, UserAdd01Icon } from "@hugeicons/core-free-icons"
import Link from "next/link"
import { isGameSlug } from "@pbgo/analytics"
import { trackClient, useSearchReport } from "@pbgo/analytics/client"
import { Button } from "@pbgo/ui/platform/button"
import { CoverTile } from "@pbgo/ui/platform/cover-tile"
import { FilterTiles, SeatsFigure } from "@pbgo/ui/platform/filter-bar"
import { DesertScene } from "@pbgo/ui/platform/desert-scene"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@pbgo/ui/platform/empty"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { QUEUE_MODES, type QueueMode } from "@pbgo/ui/queue"
import { TileIcon, type ListFilter } from "@/components/list-filters"
import { ListPageHeader } from "@/components/list-page-header"
import { PageSearch, scrollToResults } from "@/components/page-search"
import { PhoneSearch, openPhoneFilters } from "@/components/phone-search"
import { TableTile } from "@/components/table-tile"
import type { PublicTableRow } from "@/lib/public-table-rows"
import { useChromeTexts, useHrefIn, useHubTexts, useListTexts } from "@/lib/i18n/site-locale"

// The Tables tab (PLT-21): the head of the pages of the tabs (the title, and the search bar of what the page lists) and the public tables under it, the tables that their hosts opened to everyone and that wait for players, the newest first, each as a tile
// that starts with its game: its cover and its name, who hosts it, what it asks and is played with, who sits at it and how long ago it was opened. A press on a tile leads to the table's page, and its Join button sits the visitor down at it and takes them there (`TableTile`). A search that is sent narrows the list to the tables
// of the games and the hosts its text names, in the browser, and so do three filters beside it, nothing moving until then: the game, by its cover, how the table counts (Normal, Ranked) and how many seats are free. A page with no table says so, and leads to the games, where one is opened.

/** How many free seats the filter can ask for, at least. */
const FREE_SEATS = [1, 2, 3] as const

/** What a search of the tables asks: a text (a game or a host), a game, how the table counts and how many seats are free, at least. */
type TableSearch = { query: string; game: string | null; mode: QueueMode | null; free: number | null }
const NO_SEARCH: TableSearch = { query: "", game: null, mode: null, free: null }

/** The tables a search finds. A game whose last table has gone asks for nothing: the filter does not offer it any more. */
function searchTables(rows: readonly PublicTableRow[], { query, game, mode, free }: TableSearch): PublicTableRow[] {
  const text = query.trim().toLowerCase()
  const known = rows.some((row) => row.game === game)
  return rows.filter(
    (row) =>
      (text === "" || row.gameName.toLowerCase().includes(text) || row.host.toLowerCase().includes(text)) &&
      (!known || row.game === game) &&
      (mode === null || row.entry.mode === mode) &&
      (free === null || row.entry.seats.filter((seat) => seat === null).length >= free)
  )
}

/** A press on a row leads to the table's page, `/game/<slug>/<code>`: the game is the second segment of that address, and the code is never read. The page is about to change, so the count leaves at once. */
function countRowClick(event: MouseEvent<HTMLUListElement>) {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="/game/"]') : null
  const game = link?.getAttribute("href")?.split("/")[2]
  if (isGameSlug(game)) trackClient("public_table_clicked", { game, from: "tables_tab" }, { instant: true })
}

export function PublicTables({ rows, signedIn }: { rows: readonly PublicTableRow[]; signedIn: boolean }) {
  const title = useChromeTexts().tabs.tables
  const empty = useHubTexts().empty.tables
  const t = useListTexts().tables
  const hrefIn = useHrefIn()
  const hub = useHubTexts()
  const words = useUiWords()
  // What the bar holds, and the search that was sent, which the list follows
  const [draft, setDraft] = useState<TableSearch>(NO_SEARCH)
  const [sent, setSent] = useState<TableSearch>(NO_SEARCH)
  const { query, game, mode, free } = draft
  // The games that have a table, each once, by name: what the filter offers. A game picked whose last table has gone stays named by its slug's row only while there is one, so the pick is dropped with it
  const games = [...new Map(rows.map((row) => [row.game, row])).values()].sort((a, b) => a.gameName.localeCompare(b.gameName))
  const gameName = games.find((row) => row.game === game)?.gameName
  const shown = searchTables(rows, sent)
  const found = searchTables(rows, draft)
  const setQuery = (query: string) => setDraft({ ...draft, query })
  const clearAll = () => setDraft({ ...NO_SEARCH, query })
  function send(inScreen = false) {
    // The results take the place of the list before the page goes to them
    flushSync(() => setSent(draft))
    if (inScreen) window.history.back()
    scrollToResults()
  }
  const cover = "h-auto w-full aspect-4/3"
  // Nothing to narrow, no filters: a page with no table has only its field
  const filters: ListFilter[] =
    rows.length === 0
      ? []
      : [
          {
            id: "game",
            icon: Cards01Icon,
            label: hub.games.title,
            value: gameName,
            onClear: () => setDraft({ ...draft, game: null }),
            segment: true,
            panel: "w-136",
            tiles: (done) => (
              <FilterTiles
                label={hub.games.title}
                className="grid-cols-3 md:grid-cols-4"
                tiles={games.map((row) => ({ value: row.game, label: row.gameName, figure: <CoverTile className={cover} picture={row.picture} logo={row.logo} /> }))}
                picked={gameName === undefined || game === null ? [] : [game]}
                onToggle={(next) => {
                  setDraft({ ...draft, game: next === game ? null : next })
                  done?.()
                }}
              />
            ),
          },
          {
            id: "mode",
            icon: Medal01Icon,
            label: t.mode,
            value: mode === null ? undefined : words.modes[mode],
            onClear: () => setDraft({ ...draft, mode: null }),
            segment: true,
            panel: "w-80",
            tiles: (done) => (
              <FilterTiles
                inline
                label={t.mode}
                className="grid-cols-2"
                tiles={QUEUE_MODES.map((value) => ({ value, label: words.modes[value], figure: <TileIcon icon={value === "ranked" ? Medal01Icon : Cards01Icon} /> }))}
                picked={mode === null ? [] : [mode]}
                onToggle={(next) => {
                  setDraft({ ...draft, mode: next === mode ? null : next })
                  done?.()
                }}
              />
            ),
          },
          {
            id: "seats",
            icon: UserAdd01Icon,
            label: t.freeSeats,
            value: free === null ? undefined : `${free}+`,
            onClear: () => setDraft({ ...draft, free: null }),
            segment: true,
            panel: "w-80",
            tiles: (done) => (
              <FilterTiles
                label={t.freeSeats}
                className="grid-cols-3"
                tiles={FREE_SEATS.map((count) => ({ value: count, figure: <SeatsFigure count={count} label={`${count}+`} className="size-14 md:size-18" />, says: `${t.freeSeats}: ${count}+` }))}
                picked={free === null ? [] : [free]}
                onToggle={(next) => {
                  setDraft({ ...draft, free: next === free ? null : next })
                  done?.()
                }}
              />
            ),
          },
        ]
  const picks = [sent.game, sent.mode, sent.free].filter((pick) => pick !== null).length
  const text = sent.query.trim()
  // A search that was sent: whether a text was typed, how many filters are on and how many tables are left, never the text
  useSearchReport(text === "" && picks === 0 ? null : { list: "tables", with_text: text !== "", filters: picks }, shown.length)
  return (
    <>
      <ListPageHeader title={title} tab searchScreen>
        <PageSearch label={t.search} placeholder={t.placeholder} query={query} onQueryChange={setQuery} onSearch={() => send()} filters={filters} onClearAll={clearAll} showLabel={t.show(found.length)} onOpenFilters={openPhoneFilters} />
      </ListPageHeader>
      {/* On a member's phone the search is a screen of its own, opened from the top row: the tables its text finds, the same rows as the page's */}
      <PhoneSearch label={t.search} placeholder={t.placeholder} query={query} onQueryChange={setQuery} onSearch={send} filters={filters} onClearAll={clearAll} showLabel={t.show(found.length)}>
        {query.trim() === "" ? null : found.length > 0 ? (
          <ul aria-label={title} className="grid w-full grid-cols-1 gap-3" onClick={countRowClick}>
            {found.map((row) => (
              <TableTile key={row.id} row={row} signedIn={signedIn} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-1 px-6 pt-16 text-center">
            <p className="text-base text-foreground">{rows.length === 0 ? empty.heading : t.noMatch}</p>
            <p className="text-sm text-muted-foreground">{rows.length === 0 ? empty.description : t.tryHint}</p>
          </div>
        )}
      </PhoneSearch>
      <section id="results" aria-label={title} className="mx-auto w-full max-w-page scroll-mt-navbar px-gutter pt-10 pb-section md:pt-4">
        {shown.length > 0 ? (
          <ul aria-label={title} className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" onClick={countRowClick}>
            {shown.map((row) => (
              <TableTile key={row.id} row={row} signedIn={signedIn} />
            ))}
          </ul>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              {rows.length === 0 && (
                <EmptyMedia>
                  <DesertScene />
                </EmptyMedia>
              )}
              <EmptyTitle>{rows.length === 0 ? empty.heading : t.noMatch}</EmptyTitle>
              <EmptyDescription>{rows.length === 0 ? empty.description : t.tryHint}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {rows.length === 0 ? (
                <Button asChild variant="outline">
                  <Link href={hrefIn("/games")}>{t.pickGame}</Link>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setDraft(NO_SEARCH)
                    setSent(NO_SEARCH)
                  }}
                >
                  {hub.list.reset}
                </Button>
              )}
            </EmptyContent>
          </Empty>
        )}
      </section>
    </>
  )
}
