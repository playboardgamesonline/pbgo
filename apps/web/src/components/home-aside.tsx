"use client"

import { useHomeTexts } from "@/lib/i18n/site-locale"
import { useEffect, useRef, useState } from "react"
import { SparklesIcon } from "@hugeicons/core-free-icons"
import type { TimeFormat } from "@pbgo/accounts"
import { cn } from "@pbgo/ui/utils"
import { fitAside, ROWS_MAX, type AsideMeasure, type HomeArticle, type HomeTable, type HomeTournament } from "@/lib/home-aside"
import { ArticleCard } from "./article-card"
import { EmptyBlock } from "./empty-block"
import { HomeLists } from "./home-lists"

// The right column of the signed-in home, beside the play zone: what's new at the top (the latest article of the platform, its summary cut after three lines, and the way to open it) and under it one block of two pages, the open tables then the open tournaments (`HomeLists`).
// It is the smaller of the two spaces of the home and starts at the top of the zone's card, the two blocks a little apart, each under a heading, with an empty state where there is nothing yet. From `lg` it is beside the card and as tall as it: the article takes the height it
// needs and the lists what is left, as many rows to a page as fit, up to four (`fitAside`) and never less than the room of one whole row (`min-h-46`: the heading, a row and the dots), the picture of the article being lower in a window under 56rem. Under `lg` the two blocks are side by side from `md`, where the column is under the zone, and each has its own height. The day of an article is written in UTC, like the tournaments'
// dates, since the page does not know where the visitor is.

/** From this width the column is beside the card, as tall as it (`lg`: 64rem). */
const BESIDE = "(min-width: 64rem)"

/**
 * What the column measures of itself: the height left to the lists and their tallest row (so that a page of rows that are not all as tall as the first is never cut). The sizes are exact, not `clientHeight` and the like, which are rounded to a whole pixel. None where the
 * block is not drawn; a row is a default height while no list has one (both are empty).
 */
function measureAside(aside: HTMLElement): AsideMeasure | null {
  const area = aside.querySelector<HTMLElement>('[data-slot="aside-lists"]')
  if (!area) return null
  const rowHeight = Math.max(0, ...Array.from(area.querySelectorAll<HTMLElement>('[data-slot="item"]'), (row) => row.getBoundingClientRect().height))
  return { area: area.getBoundingClientRect().height, rowHeight }
}

/**
 * The column: `article` is the latest one, none when there is none yet, `tables` the open tables (the public lobbies, the newest first) and `tournaments` the open ones that start first (`openTournaments`). Each block has its heading, and an empty state when it has nothing.
 * `className` places the column: its width and where it sits are the page's.
 */
export function HomeAside({ article, tables, tournaments, timeFormat = "auto", className }: { article: HomeArticle | null; tables: readonly HomeTable[]; tournaments: readonly HomeTournament[]; timeFormat?: TimeFormat; className?: string }) {
  const t = useHomeTexts().aside
  const aside = useRef<HTMLElement>(null)
  const [perPage, setPerPage] = useState(ROWS_MAX)

  // How many rows a page shows, measured from what is drawn: again when the column or the lists change size (the window, the fonts), keeping the last answer while the room does not clearly say otherwise (`fitAside`)
  useEffect(() => {
    const element = aside.current
    if (!element) return
    const beside = window.matchMedia(BESIDE)
    const measure = () => {
      const measured = beside.matches ? measureAside(element) : null
      setPerPage((now) => (measured ? fitAside(measured, now) : ROWS_MAX))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    const area = element.querySelector('[data-slot="aside-lists"]')
    if (area) observer.observe(area)
    beside.addEventListener("change", measure)
    return () => {
      observer.disconnect()
      beside.removeEventListener("change", measure)
    }
  }, [article, tables.length, tournaments.length])

  return (
    <aside ref={aside} aria-label={`${t.whatsNew}, ${t.openTables}, ${t.openTournaments}`} className={cn("grid min-w-0 grid-cols-1 content-start gap-8 md:grid-cols-2 lg:flex lg:flex-col", className)}>
      <section aria-labelledby="whats-new" className="flex flex-col gap-3">
        <h2 id="whats-new" className="font-heading text-lg">
          {t.whatsNew}
        </h2>
        {article ? <ArticleCard article={article} /> : <EmptyBlock title={t.nothingNew} icon={SparklesIcon} />}
      </section>
      <HomeLists tables={tables} tournaments={tournaments} perPage={perPage} timeFormat={timeFormat} className="lg:min-h-46 lg:grow lg:basis-0" />
    </aside>
  )
}
