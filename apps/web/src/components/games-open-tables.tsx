"use client"

import { useEffect, useState } from "react"
import { HoverLink as Link } from "@/components/hover-link"

import { isGameSlug } from "@pbgo/analytics"
import { trackClient } from "@pbgo/analytics/client"
import { Badge } from "@pbgo/ui/platform/badge"
import { CoverTile } from "@pbgo/ui/platform/cover-tile"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { cn } from "@pbgo/ui/utils"
import type { HomeTable } from "@/lib/home-aside"
import { useHomeTexts } from "@/lib/i18n/site-locale"
import { SeatedPictures } from "./home-lists"

/** How often the line asks for the tables again while the page is in view, in milliseconds: as often as `/tables`. */
const REFRESH = 20_000

/** How many tables the line shows: what fits in the middle of a desktop window; a tablet shows one fewer, and a phone scrolls them. */
const SHOWN = 4

/**
 * The open tables under the search of `/games`, quietly: one line of small capsules in the middle of the page, with no title, one for each of the newest public lobbies that has a seat free, with its game, who sits at it
 * and how many seats are taken. A press leads to the table's page, where the visitor sits down. The page is static, so the browser asks for them (`GET /api/hub/tables`) when it opens and again now and then
 * while it is in view. No table, no line.
 */
export function GamesOpenTables() {
  const [tables, setTables] = useState<readonly HomeTable[]>([])
  const title = useHomeTexts().aside.openTables
  const words = useUiWords()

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
  if (open.length === 0) return null
  return (
    <ul aria-label={title} className="flex gap-2 overflow-x-auto px-gutter pt-4 pb-1 [scrollbar-width:none] max-sm:[--gutter:1.5rem] md:justify-center md:pt-6 md:pb-5">
      {open.map((table, index) => (
        <li key={table.id} className={cn("shrink-0", index === SHOWN - 1 && "md:max-lg:hidden")}>
          <Link
            href={`/game/${table.game.slug}/${table.code}`}
            onClick={() => isGameSlug(table.game.slug) && trackClient("public_table_clicked", { game: table.game.slug, from: "games_tab" })}
            className="flex h-11 items-center gap-2.5 rounded-full bg-card ps-1.5 pe-4 text-sm ring-1 ring-foreground/10 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30"
          >
            <CoverTile className="h-8 w-11 rounded-full" picture={table.game.picture} logo={table.game.logo} />
            <span className="max-w-32 truncate">{table.game.name}</span>
            {table.games.length > 1 && <span className="-ms-1.5 text-muted-foreground tabular-nums">{`+${table.games.length - 1}`}</span>}
            {table.mode === "ranked" && (
              <Badge variant="ranked" className="h-4.5 py-0 leading-none">
                {words.modes.ranked}
              </Badge>
            )}
            <SeatedPictures seated={table.seated} />
            <span className="text-muted-foreground tabular-nums">{`${table.seated.length}/${table.seats}`}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
