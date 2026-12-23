"use client"

import { useHomeTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight01Icon, News01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { TimeFormat } from "@pbgo/accounts"
import { Button } from "@pbgo/ui/platform/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { cn } from "@pbgo/ui/utils"
import { ARTICLE_LINES, fitAside, ROWS_MAX, type AsideMeasure, type HomeArticle, type HomeTable, type HomeTournament } from "@/lib/home-aside"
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
 * The article: its cover, when it has one, at the top of the card, then its day, its title and its summary, three lines of it fading out (`ARTICLE_LINES`), and the button that opens it laid over the last of them, so that the card is no taller than two lines of text and its button.
 * The room is the card's own rhythm: 24px under the cover and at the foot, 12px between the title and the summary.
 */
function ArticleCard({ article }: { article: HomeArticle }) {
  const locale = useSiteLocale()
  const t = useHomeTexts().aside
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" })
  return (
    <Card className="gap-3">
      {article.picture && (
        // eslint-disable-next-line @next/next/no-img-element -- the cover is a URL of the platform's image CDN, drawn as the game cards draw theirs
        <img src={article.picture} alt="" loading="lazy" decoding="async" className="aspect-video w-full object-cover lg:[@media(max-height:56rem)]:aspect-5/2" />
      )}
      <CardHeader className={cn(article.picture && "pt-3")}>
        <CardDescription>
          <time dateTime={article.date}>{day.format(new Date(`${article.date}T00:00:00Z`))}</time>
        </CardDescription>
        <CardTitle className="text-lg leading-snug">{article.title}</CardTitle>
      </CardHeader>
      <CardContent className="relative flex flex-col items-start">
        <p data-slot="article-summary" className="text-muted-foreground" style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: ARTICLE_LINES, overflow: "hidden" }}>
          {article.summary}
        </p>
        {/* One fade over the summary, from just under the title (the gap of the card above it) down to the foot of the card (its padding under it), the button laid over it */}
        <div aria-hidden="true" data-slot="article-fade" className="pointer-events-none absolute inset-x-0 -top-3 -bottom-(--card-spacing) bg-linear-to-b from-card/0 via-card/85 via-45% to-card to-70%" />
        <Button asChild variant="secondary" size="lg" className="relative -mt-5">
          <Link href={article.href}>
            {t.readMore}
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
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
        {article ? <ArticleCard article={article} /> : <EmptyBlock title={t.nothingNew} icon={News01Icon} />}
      </section>
      <HomeLists tables={tables} tournaments={tournaments} perPage={perPage} timeFormat={timeFormat} className="lg:min-h-46 lg:grow lg:basis-0" />
    </aside>
  )
}
