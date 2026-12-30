"use client"

import { useEffect, useState } from "react"
import { HoverLink as Link } from "@/components/hover-link"

import { isGameSlug } from "@pbgo/analytics"
import { trackClient } from "@pbgo/analytics/client"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button, buttonVariants } from "@pbgo/ui/platform/button"
import type { ComboboxOption } from "@pbgo/ui/platform/combobox"
import { CoverTile } from "@pbgo/ui/platform/cover-tile"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { cn } from "@pbgo/ui/utils"
import type { HomeTable } from "@/lib/home-aside"
import { GAMES_PAGE_TEXTS } from "@/lib/i18n/games-page"
import { hrefIn } from "@/lib/i18n/locales"
import { useHomeTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { tableName } from "@/lib/table-games"
import { CreateTablePicker } from "./create-table-picker"
import { SeatedPictures } from "./home-lists"
import { PaceFact, paceLabel } from "./played-game-bits"
import { TableCover } from "./table-cover"

/** How often the line asks for the tables again while the page is in view, in milliseconds: as often as `/tables`. */
const REFRESH = 20_000

/** How many tables it shows at the most: a line of a wide window. The others are the page of the tables. */
const SHOWN = 3

/** How many covers the empty interlude fans out. */
const FANNED = 5

/** How the covers of the fan lean and drop, from its left to its right. */
const FAN = ["-rotate-12 translate-y-4", "-rotate-6 translate-y-1", "z-10", "rotate-6 translate-y-1", "rotate-12 translate-y-4"]

/**
 * The interlude of `/games` between two of its rows: the newest public tables that have a seat free, each as a wide tile (its game, how it counts, its speed, who sits at it and the seats taken) that leads to the table's page, where the visitor
 * sits down. The page is static, so the browser asks for them (`GET /api/hub/tables`) when it opens and again now and then while it is in view. While no table is open, which is what the server draws, the same band offers to open one
 * (`CreateTablePicker`) beside a fan of the covers of the most played games. Both are as tall (`min-h-72`, from `lg`), so that the rows under it do not move when the tables come.
 */
export function GamesOpenTables({ games }: { games: readonly ComboboxOption[] }) {
  const [tables, setTables] = useState<readonly HomeTable[]>([])
  const title = useHomeTexts().aside.openTables
  const words = useUiWords()
  const locale = useSiteLocale()
  const t = GAMES_PAGE_TEXTS[locale]

  useEffect(() => {
    let live = true
    const read = async () => {
      if (document.visibilityState !== "visible") return
      try {
        const response = await fetch("/api/hub/tables", { cache: "no-store" })
        if (!response.ok) return
        const body = (await response.json()) as { tables: HomeTable[] }
        if (live) setTables(body.tables)
      } catch {
        // A line that cannot be read keeps what it shows
      }
    }
    void read()
    const timer = window.setInterval(read, REFRESH)
    return () => {
      live = false
      window.clearInterval(timer)
    }
  }, [])

  const open = tables.filter((table) => table.joinable).slice(0, SHOWN)
  return (
    <section aria-labelledby="games-tables" data-slot="games-tables" className="mb-section border-y bg-card">
      <div className="flex min-h-72 flex-col justify-center gap-6 px-gutter py-10 max-sm:[--gutter:1.5rem]">
        {open.length > 0 ? (
          <>
            <div className="flex items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 id="games-tables" className="font-heading text-2xl max-sm:text-xl">
                  {title}
                </h2>
                <p className="text-muted-foreground max-sm:text-sm">{t.tablesHint}</p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href={hrefIn("/tables", locale)}>{t.allTables}</Link>
              </Button>
            </div>
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {open.map((table, index) => (
                <li key={table.id} className={cn("relative flex items-center gap-4 rounded-2xl bg-background p-4 ring-1 ring-foreground/10 transition-shadow hover:ring-foreground/25", index === SHOWN - 1 && "md:max-lg:hidden")}>
                  <TableCover className="h-20" games={table.games} />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <p className="flex min-w-0 items-center gap-2">
                      <Link
                        href={`/game/${table.game.slug}/${table.code}`}
                        onClick={() => isGameSlug(table.game.slug) && trackClient("public_table_clicked", { game: table.game.slug, from: "games_tab" })}
                        className="truncate font-medium outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/30"
                      >
                        {tableName(table.games)}
                      </Link>
                      {table.mode === "ranked" && <Badge variant="ranked">{words.modes.ranked}</Badge>}
                    </p>
                    <p className="flex min-w-0 text-sm text-muted-foreground">
                      <PaceFact value={table.pace} label={paceLabel(table.pace, locale)} />
                    </p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <SeatedPictures seated={table.seated} />
                      <span className="tabular-nums">{`${table.seated.length}/${table.seats}`}</span>
                      {/* The tile is the link: this is only how it looks */}
                      <span aria-hidden="true" className={cn(buttonVariants({ size: "sm" }), "ms-auto")}>
                        {t.join}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="flex items-center justify-between gap-10">
            <div className="flex max-w-xl flex-col items-start gap-6">
              <div className="flex flex-col gap-2">
                <h2 id="games-tables" className="font-heading text-3xl max-sm:text-2xl">
                  {t.openOne}
                </h2>
                <p className="text-pretty text-muted-foreground">{t.openOneHint}</p>
              </div>
              <CreateTablePicker games={games} />
            </div>
            <div aria-hidden="true" className="flex shrink-0 -space-x-10 pe-6 max-md:hidden">
              {games.slice(0, FANNED).map((game, index) => (
                <CoverTile key={game.value} className={cn("aspect-3/4 h-44 w-auto shadow-float ring-1 ring-foreground/10", FAN[index])} {...game.cover} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
