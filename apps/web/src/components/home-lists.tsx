"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight01Icon, MeetingRoomIcon, TrophyIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { TimeFormat } from "@pbgo/accounts"
import { Avatar, AvatarFallback, AvatarImage } from "@pbgo/ui/platform/avatar"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { CoverTile } from "@pbgo/ui/platform/cover-tile"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@pbgo/ui/platform/item"
import { Pager } from "@pbgo/ui/platform/pager"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { cn } from "@pbgo/ui/utils"
import type { HomeTable, HomeTournament } from "@/lib/home-aside"
import { useHomeTexts, useHrefIn, useSiteLocale } from "@/lib/i18n/site-locale"
import { EmptyBlock } from "./empty-block"
import { useJoinTable } from "./join-table"
import { PaceFact, paceLabel } from "./played-game-bits"
import { TournamentRow } from "./tournament-row"

// The block under what's new in the right column of the signed-in home: the open tables on its first page and the open tournaments on its second, two pages that scroll sideways with a dot under them for each (`Pager`), under one heading that names the page in view and leads to
// the page of its tab ("See all"). Each page shows the first rows of its list, as many as the column's height lets it (`perPage`, which `HomeAside` measures: `fitAside`), the rest being the page of its tab; a page with nothing on it says so, in a frame. The block is what is left
// of the column's height from `lg`; the dots are under the rows, at the foot of the list and not of the card, which the block need not reach.

/** The pictures of the people seated at a table, overlapping, the first seated on top. */
export function SeatedPictures({ seated }: { seated: HomeTable["seated"] }) {
  return (
    <span className="flex -space-x-1.5" aria-hidden="true">
      {seated.map((person, index) => (
        <Avatar key={index} size="sm" className="data-[size=sm]:size-5 ring-2 ring-card" style={{ zIndex: seated.length - index }}>
          {person.avatarUrl && <AvatarImage src={person.avatarUrl} alt="" />}
          <AvatarFallback>{person.name.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
      ))}
    </span>
  )
}

/** An open table as a row, as tall as a tournament's: its game's picture, the game's name (a link to the table's page) with how it counts in a badge, its speed and the expansions it is played with, then, on a line of its own under them, the pictures of who sits at it, how many seats are taken and the Join button that sits the member down and takes them there (`useJoinTable`) while it has a seat for them. */
export function TableRow({ table }: { table: HomeTable }) {
  const words = useUiWords()
  const locale = useSiteLocale()
  const { join, joining, dialogs } = useJoinTable(table.game.slug, true)
  return (
    <Item size="sm" className="gap-y-4">
      <ItemMedia>
        <CoverTile className="aspect-4/3 h-12 w-auto" picture={table.game.picture} logo={table.game.logo} />
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle>
          <Link href={`/game/${table.game.slug}/${table.code}`} className="truncate outline-none hover:underline focus-visible:underline">
            {table.game.name}
          </Link>
          <Badge variant={table.mode === "ranked" ? "ranked" : "secondary"} className="h-4.5 py-0 leading-none">
            {words.modes[table.mode]}
          </Badge>
        </ItemTitle>
        <ItemDescription className="flex min-w-0 items-baseline gap-1.5">
          <PaceFact value={table.pace} label={paceLabel(table.pace, locale)} />
          {table.expansions.length > 0 && <span className="min-w-0 truncate">{`· ${table.expansions.join(", ")}`}</span>}
        </ItemDescription>
      </ItemContent>
      {/* The second line, under the picture and the name: who sits at it, how many seats are taken, and the Join button at the right */}
      <div className="flex h-7 basis-full items-center gap-2 text-sm text-muted-foreground">
        <SeatedPictures seated={table.seated} />
        <span className="tabular-nums">{`${table.seated.length}/${table.seats}`}</span>
        {table.joinable && (
          <Button size="sm" className="ml-auto" disabled={joining} onClick={() => void join(table.code)}>
            {words.lobby.join}
          </Button>
        )}
      </div>
      {dialogs}
    </Item>
  )
}

export function HomeLists({ tables, tournaments, perPage, timeFormat = "auto", className }: { tables: readonly HomeTable[]; tournaments: readonly HomeTournament[]; perPage: number; timeFormat?: TimeFormat; className?: string }) {
  const t = useHomeTexts().aside
  const hrefIn = useHrefIn()
  const [page, setPage] = useState(0)
  const onTables = page === 0
  return (
    <section aria-labelledby="open-lists" className={cn("flex min-h-0 flex-col gap-3", className)}>
      <div className="flex items-center justify-between gap-4">
        <h2 id="open-lists" className="font-heading text-lg">
          {onTables ? t.openTables : t.openTournaments}
        </h2>
        <Button asChild variant="ghost" size="sm">
          <Link href={hrefIn(onTables ? "/tables" : "/tournaments")}>
            {t.seeAll}
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <div data-slot="aside-lists" className="flex min-h-0 flex-col lg:grow lg:basis-0">
        <Pager
          className="gap-2"
          label={`${t.openTables}, ${t.openTournaments}`}
          onPageChange={setPage}
          pages={[
            tables.length === 0 ? (
              <EmptyBlock key="tables" title={t.noTable} icon={MeetingRoomIcon} />
            ) : (
              <ul key="tables" aria-label={t.openTables} className="flex flex-col gap-3">
                {tables.slice(0, perPage).map((table) => (
                  <li key={table.id}>
                    <TableRow table={table} />
                  </li>
                ))}
              </ul>
            ),
            tournaments.length === 0 ? (
              <EmptyBlock key="tournaments" title={t.noTournament} icon={TrophyIcon} />
            ) : (
              <ul key="tournaments" aria-label={t.openTournaments} className="flex flex-col gap-3">
                {tournaments.slice(0, perPage).map((tournament) => (
                  <li key={tournament.id}>
                    <TournamentRow tournament={tournament} timeFormat={timeFormat} game={tournament.game} compact />
                  </li>
                ))}
              </ul>
            ),
          ]}
        />
      </div>
    </section>
  )
}
