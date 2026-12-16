"use client"

import { useSyncExternalStore } from "react"
import type { TimeFormat } from "@pbgo/accounts"
import { cn } from "@pbgo/ui/utils"
import { useSiteLocale } from "../lib/i18n/site-locale"
import { perTimeFormat } from "../lib/time-format"

// A moment written in the time of the person who reads it, in their own time zone, which only their browser knows. The server and the first render in the browser write it the same way, in UTC and out of sight, so that the page they make is the same one; the browser writes it in its own
// zone as soon as it has taken the page over, and it shows. The day, the hour and the clock (12 or 24 hours) are the member's choice of the settings (`TimeFormat`), and the zone is not named: it is the reader's.

const make = (locale: string, timeZone?: string) =>
  perTimeFormat(({ hourCycle }) => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hourCycle, timeZone }))
/** The formats of each language of the page, made once: the reader's own time zone, and UTC for the server's render. */
const FORMATS = new Map<string, { local: ReturnType<typeof make>; utc: ReturnType<typeof make> }>()
const formatsOf = (locale: string) => {
  let formats = FORMATS.get(locale)
  if (!formats) FORMATS.set(locale, (formats = { local: make(locale), utc: make(locale, "UTC") }))
  return formats
}

const subscribe = () => () => {}

export function LocalTime({ iso, timeFormat = "auto", className }: { iso: string; timeFormat?: TimeFormat; className?: string }) {
  const locale = useSiteLocale()
  const here = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  return (
    <time dateTime={iso} className={cn(!here && "invisible", className)}>
      {formatsOf(locale)[here ? "local" : "utc"][timeFormat].format(new Date(iso))}
    </time>
  )
}
