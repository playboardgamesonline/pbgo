"use client"

import type { MouseEvent } from "react"
import type { AnyProvider } from "@pbgo/accounts"
import { isGameSlug } from "@pbgo/analytics"
import { trackClient } from "@pbgo/analytics/client"
import type { ComboboxOption } from "@pbgo/ui/platform/combobox"
import { DesertScene } from "@pbgo/ui/platform/desert-scene"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@pbgo/ui/platform/empty"
import { CreateTablePicker } from "@/components/create-table-picker"
import { ListPageHeader } from "@/components/list-page-header"
import { TableTile } from "@/components/table-tile"
import type { PublicTableRow } from "@/lib/public-table-rows"
import { useChromeTexts, useGamePageTexts, useHubTexts } from "@/lib/i18n/site-locale"

// The Tables tab (PLT-21): the head of the pages of the tabs and the public tables under it, the tables that their hosts opened to everyone and that wait for players, the newest first, each as a tile
// that starts with its game: its cover and its name, who hosts it, what it asks and is played with, who sits at it and how long ago it was opened. A press on a tile leads to the table's page, and its Join button sits the visitor down at it and takes them there (`TableTile`).
// A page with no table says so in the middle of the screen, with a button that creates one: it asks for the game and leads to where its table is created (`CreateTablePicker`).

/** A press on a row leads to the table's page, `/game/<slug>/<code>`: the game is the second segment of that address, and the code is never read. The page is about to change, so the count leaves at once. */
function countRowClick(event: MouseEvent<HTMLUListElement>) {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="/game/"]') : null
  const game = link?.getAttribute("href")?.split("/")[2]
  if (isGameSlug(game)) trackClient("public_table_clicked", { game, from: "tables_tab" }, { instant: true })
}

export function PublicTables({ rows, games, signedIn, providers = null }: { rows: readonly PublicTableRow[]; /** The games a table can be created of, the trending ones first. */ games: readonly ComboboxOption[]; signedIn: boolean; providers?: readonly AnyProvider[] | null }) {
  const title = useChromeTexts().tabs.tables
  const empty = useHubTexts().empty.tables
  const t = useGamePageTexts()
  return (
    <>
      <ListPageHeader title={title} tab phoneHead="none" />
      <section aria-label={title} className="mx-auto w-full max-w-page px-gutter pt-10 pb-section md:pt-4">
        {rows.length > 0 ? (
          <ul aria-label={title} className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" onClick={countRowClick}>
            {rows.map((row) => (
              <TableTile key={row.id} row={row} signedIn={signedIn} providers={providers} />
            ))}
          </ul>
        ) : (
          <Empty className="p-0 md:min-h-[calc(100svh-var(--spacing-navbar)-8rem)] max-md:[html[data-tab-bar]_&]:min-h-[calc(100svh-18rem)]">
            <EmptyHeader>
              <EmptyMedia>
                <DesertScene />
              </EmptyMedia>
              <EmptyTitle className="text-2xl">{empty.heading}</EmptyTitle>
              <EmptyDescription className="text-base">{t.createDescription}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <CreateTablePicker games={games} />
            </EmptyContent>
          </Empty>
        )}
      </section>
    </>
  )
}
