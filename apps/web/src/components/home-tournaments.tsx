"use client"
import { useState } from "react"
import Link from "next/link"
import { ArrowRight01Icon, HierarchySquare05Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { TimeFormat } from "@pbgo/accounts"
import { Button } from "@pbgo/ui/platform/button"
import { Pager } from "@pbgo/ui/platform/pager"
import { cn } from "@pbgo/ui/utils"
import { pagesOf, type HomeTournament } from "@/lib/home-aside"
import { useHomeTexts, useHrefIn } from "@/lib/i18n/site-locale"
import { EmptyBlock } from "./empty-block"
import { TournamentRow } from "./tournament-row"
import { CoverTile } from "@pbgo/ui/platform/cover-tile"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@pbgo/ui/platform/item"
import { DEMO_AVATARS } from "@pbgo/accounts/demo-avatars"

// The open tournaments of the signed-in home, the second block of its right column: a heading with the way to the page of the tournaments, and the tournaments as rows, in pages that scroll sideways with a dot under them for each (`Pager`). How many rows a page holds, up to four, is
// the column's to say (`HomeAside` measures it with the article, which takes the height that the tournaments leave: `fitAside`), and the pages are the ones that the rows do not fit in. The block is what is left of the column's height from `xl`, the dots are under the rows, at the foot
// of the list and not of the card, which the block need not reach. With no tournament open it says so, in a frame.

export function HomeTournaments({ tournaments, perPage, timeFormat = "auto", className }: { tournaments: readonly HomeTournament[]; perPage: number; timeFormat?: TimeFormat; className?: string }) {
  const t = useHomeTexts().aside
  const hrefIn = useHrefIn()
  const [page, setPage] = useState(0)
  const tables = MOCK_TABLES.map((table, i) => ({ ...table, game: tournaments[i % tournaments.length]?.game }))
  const tournamentPages = [tournaments.slice(0, perPage)]
  const tablePages = [tables.slice(0, perPage)]
  const onTables = page >= tournamentPages.length
  return (
    <section aria-labelledby="open-tournaments" className={cn("flex min-h-0 flex-col gap-3", className)}>
      <div className="flex items-center justify-between gap-4">
        <h2 id="open-tournaments" className="font-heading text-lg">
          {onTables ? "Open tables" : t.openTournaments}
        </h2>
        <Button asChild variant="ghost" size="sm">
          <Link href={hrefIn(onTables ? "/tables" : "/tournaments")}>
            {t.seeAll}
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <div data-slot="tournaments-area" className="flex min-h-0 flex-col xl:grow xl:basis-0">
        <Pager
          className="gap-2"
          label={t.openTournaments}
          onPageChange={setPage}
          pages={[
            ...tournamentPages.map((rows, index) => (
              <ul key={`t${index}`} className="flex flex-col gap-3">
                {rows.map((tournament) => (
                  <li key={tournament.id}>
                    <TournamentRow tournament={tournament} timeFormat={timeFormat} game={tournament.game} compact />
                  </li>
                ))}
              </ul>
            )),
            ...tablePages.map((rows, index) => (
              <ul key={`tb${index}`} className="flex flex-col gap-3">
                {rows.map((table) => (
                  <li key={table.host}>
                    <Item size="sm">
                      <ItemMedia><CoverTile className="size-12" picture={table.game?.picture} logo={table.game?.logo} /></ItemMedia>
                      <ItemContent>
                        <ItemTitle>{table.host}</ItemTitle>
                        <ItemDescription>{table.mode} · {table.seats}</ItemDescription>
                      </ItemContent>
                      <ItemActions>
                        <span className="flex -space-x-2">{table.people.map((k) => <img key={k} src={DEMO_AVATARS[k]} alt="" className="size-7 rounded-full ring-2 ring-card" />)}</span>
                        <Button size="sm">Join</Button>
                      </ItemActions>
                    </Item>
                  </li>
                ))}
              </ul>
            )),
          ]}
        />
      </div>
    </section>
  )
}

const MOCK_TABLES = [
  { host: "Marly", mode: "Normal", seats: "3/4", people: ["marly", "zoe", "tom"] },
  { host: "Hervé", mode: "Ranked", seats: "2/6", people: ["herve", "jade"] },
  { host: "Jade", mode: "Normal", seats: "1/5", people: ["jade"] },
  { host: "Tom", mode: "Normal", seats: "4/6", people: ["tom", "zoe", "marly"] },
] as const
