"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

import { Button } from "@pbgo/ui/platform/button"
import { ScrollRow } from "@pbgo/ui/platform/scroll-row"
import { Section } from "@pbgo/ui/platform/section"
import type { HomeTable } from "@/lib/home-aside"
import { useHomeTexts, useHrefIn, useHubTexts } from "@/lib/i18n/site-locale"
import { TableRow } from "./home-lists"

/** How often the row asks for the tables again while the page is in view, in milliseconds: as often as `/tables`. */
const REFRESH = 20_000

/**
 * The open tables over the games of `/games`: a row that scrolls sideways, one card for each public lobby, the newest first, with who sits at it and its Join button (`TableRow`, the home's), and "See all" to `/tables`.
 * The page is static, so the browser asks for them (`GET /api/hub/tables`) when it opens and again now and then while it is in view. No table, no row.
 */
export function GamesOpenTables() {
  const [tables, setTables] = useState<readonly HomeTable[]>([])
  const words = useHomeTexts().aside
  const scroll = useHubTexts().scroll
  const hrefIn = useHrefIn()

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
        // A row that cannot be read keeps what it shows
      }
    }
    void read()
    const timer = window.setInterval(read, REFRESH)
    return () => {
      live = false
      window.clearInterval(timer)
    }
  }, [])

  if (tables.length === 0) return null
  const title = words.openTables
  return (
    <Section aria-label={title} className="pt-6 pb-0">
      <ScrollRow
        title={title}
        scrollLabels={{ back: scroll.back(title), forward: scroll.forward(title) }}
        action={
          <Button asChild variant="ghost" size="sm">
            <Link href={hrefIn("/tables")}>{words.seeAll}</Link>
          </Button>
        }
      >
        {tables.map((table) => (
          <div key={table.id}>
            <TableRow table={table} />
          </div>
        ))}
      </ScrollRow>
    </Section>
  )
}
