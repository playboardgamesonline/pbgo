"use client"

import { useSyncExternalStore } from "react"
import { ArrowRight01Icon, Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { trackClient } from "@pbgo/analytics/client"
import { gameNameIn } from "@pbgo/core/lib/game-name"
import { isBetaGame, recentLaunches } from "@pbgo/games/registry"
import { Button } from "@pbgo/ui/platform/button"
import { LAUNCH_TEXTS } from "@/lib/i18n/launch"
import { hrefIn, type SiteLocale } from "@/lib/i18n/locales"

/** The key of local storage that holds the slugs of the launches whose notice this device closed (the Cookie Policy names it). */
export const CLOSED_LAUNCHES_KEY = "pbgo:closed-launches"

/** The slugs this device closed, read from what local storage holds (anything else reads as none). */
function closedOf(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]")
    return Array.isArray(value) ? value.filter((slug): slug is string => typeof slug === "string") : []
  } catch {
    return []
  }
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(CLOSED_LAUNCHES_KEY)
  } catch {
    return null
  }
}

// The closed notices are a store of the browser: a close in this tab tells its listeners, one in another tab comes with the `storage` event
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

function closeLaunch(slug: string): void {
  try {
    window.localStorage.setItem(CLOSED_LAUNCHES_KEY, JSON.stringify([...closedOf(readRaw()), slug].slice(-20)))
  } catch {
    // A browser that keeps nothing (private mode, storage full) shows the notice again on the next page: nothing else to do
  }
  for (const listener of listeners) listener()
}

/** What the notice is drawn from, in the browser: today's date and what local storage holds, as one string that only changes when one of them does. The server has none, so the notice is never in its HTML. */
const snapshot = () => `${new Date().toISOString().slice(0, 10)}|${readRaw() ?? ""}`
const serverSnapshot = () => null

/**
 * The notice of a game that went live, on the front page alone, just over its title: a small bar that says the game is new (and in beta, when it is: `isBetaGame`) and leads to its page, with a cross that closes it for good on this device
 * (`pbgo:closed-launches`). It tells the latest game that went live in the last two weeks (`recentLaunches`, from the registry's `launchedAt`) and that this device has not closed. The browser draws it once the page has loaded, so it never makes
 * the page dynamic, and it stands in the room the page keeps there (its parent is `relative`, the title starts under it), so it moves nothing as it comes or goes. Its words and its link are in the language of the page (`locale`).
 */
export function HomeGameNotice({ locale }: { locale: SiteLocale }) {
  const seen = useSyncExternalStore(subscribe, snapshot, serverSnapshot)
  if (seen === null) return null
  const [day, raw] = [seen.slice(0, 10), seen.slice(11)]
  const closed = new Set(closedOf(raw || null))
  const launch = recentLaunches(new Date(`${day}T12:00:00Z`)).find(({ slug }) => !closed.has(slug))
  if (!launch) return null

  const t = LAUNCH_TEXTS[locale]

  function close() {
    if (!launch) return
    trackClient("launch_notice_closed", { game: launch.slug })
    closeLaunch(launch.slug)
  }

  return (
    <aside aria-label={t.label} className="absolute inset-x-0 bottom-full mb-5 flex justify-center">
      <div className="flex max-w-full items-center gap-1 rounded-full border bg-popover/80 py-1 pr-1 pl-4 text-sm text-popover-foreground shadow-lg backdrop-blur-md">
        <span className="truncate">
          <span className="font-medium">{t.isNew}</span>
          <span className="text-muted-foreground"> · {(isBetaGame(launch.slug) ? t.liveInBeta : t.live)(gameNameIn(launch, locale))}</span>
        </span>
        <Button size="sm" variant="ghost" className="rounded-full" asChild>
          <a href={hrefIn(`/game/${launch.slug}`, locale)} onClick={() => trackClient("launch_notice_opened", { game: launch.slug })}>
            {t.play}
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
          </a>
        </Button>
        <Button size="icon-sm" variant="ghost" className="rounded-full" aria-label={t.close(gameNameIn(launch, locale))} onClick={close}>
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
        </Button>
      </div>
    </aside>
  )
}
