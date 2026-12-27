"use client"

import type { MouseEvent } from "react"
import Link from "next/link"
import type { AnyProvider } from "@pbgo/accounts"
import { isGameSlug } from "@pbgo/analytics"
import { trackClient } from "@pbgo/analytics/client"
import { Button } from "@pbgo/ui/platform/button"
import { DesertScene } from "@pbgo/ui/platform/desert-scene"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@pbgo/ui/platform/empty"
import { ListPageHeader } from "@/components/list-page-header"
import { TableTile } from "@/components/table-tile"
import type { PublicTableRow } from "@/lib/public-table-rows"
import { useChromeTexts, useHrefIn, useHubTexts, useListTexts } from "@/lib/i18n/site-locale"

// The Tables tab (PLT-21): the head of the pages of the tabs and the public tables under it, the tables that their hosts opened to everyone and that wait for players, the newest first, each as a tile
// that starts with its game: its cover and its name, who hosts it, what it asks and is played with, who sits at it and how long ago it was opened. A press on a tile leads to the table's page, and its Join button sits the visitor down at it and takes them there (`TableTile`).
// A page with no table says so, and leads to the games, where one is opened.

/** A press on a row leads to the table's page, `/game/<slug>/<code>`: the game is the second segment of that address, and the code is never read. The page is about to change, so the count leaves at once. */
function countRowClick(event: MouseEvent<HTMLUListElement>) {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="/game/"]') : null
  const game = link?.getAttribute("href")?.split("/")[2]
  if (isGameSlug(game)) trackClient("public_table_clicked", { game, from: "tables_tab" }, { instant: true })
}

export function PublicTables({ rows, signedIn, providers = null }: { rows: readonly PublicTableRow[]; signedIn: boolean; providers?: readonly AnyProvider[] | null }) {
  const title = useChromeTexts().tabs.tables
  const empty = useHubTexts().empty.tables
  const t = useListTexts().tables
  const hrefIn = useHrefIn()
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
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia>
                <DesertScene />
              </EmptyMedia>
              <EmptyTitle>{empty.heading}</EmptyTitle>
              <EmptyDescription>{empty.description}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild variant="outline">
                <Link href={hrefIn("/games")}>{t.pickGame}</Link>
              </Button>
            </EmptyContent>
          </Empty>
        )}
      </section>
    </>
  )
}
