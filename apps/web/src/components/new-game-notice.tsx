"use client"

import { useSyncExternalStore } from "react"
import { ArrowRight01Icon, Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useAccount } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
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
 * The notice of a game that went live, on every page of the hub with a navbar (the layout mounts it once): a small bar that covers nothing a page starts with (at the foot of the window, above the tab bar of a phone, and not on a member's home, whose foot is the Play button; on the front page it is over the title, `HomeGameNotice`) that says the game is new (and in beta, when it is: `isBetaGame`) and leads to its page, with a cross that closes it for good on this device
 * (`pbgo:closed-launches`). It tells the latest game that went live in the last two weeks (`recentLaunches`, from the registry's `launchedAt`) and that this device has not closed; a member who turned "New games" off in their settings
 * (`notifyNewGames`) never sees it. It is drawn after the page has loaded, in the browser, so that it never makes a page dynamic. The navbar draws it (`SiteHeader`), so it is on the pages that have one, and not on the game's own page (`/game/<slug>`, `/<slug>`), which says it already. Its words and its link are in the navbar's language (`locale`).
 */
export function NewGameNotice({ pathname, locale }: { pathname: string; locale: SiteLocale }) {
  // The front page has it over its title (`HomeGameNotice`), and the foot of a member's home is the Play button
  if (pathname === "/" || pathname === "/play") return null
  return (
    <LaunchNotice
      pathname={pathname}
      locale={locale}
      className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-gutter max-md:[html[data-tab-bar]_&]:bottom-[calc(var(--spacing-tab-bar)-0.25rem)]"
    />
  )
}

/** The same notice on the front page, just over its title. The browser draws it once the page has loaded, so it stands in the room the page keeps there (its parent is `relative`, the title starts under it) and moves nothing as it comes or goes. */
export function HomeGameNotice({ locale }: { locale: SiteLocale }) {
  return <LaunchNotice pathname="/" locale={locale} className="absolute inset-x-0 bottom-full mb-5 flex justify-center" />
}

function LaunchNotice({ pathname, locale, className }: { pathname: string; locale: SiteLocale; className: string }) {
  const state = useAccount()
  const seen = useSyncExternalStore(subscribe, snapshot, serverSnapshot)
  if (seen === null || state.status === "loading") return null
  if (state.status === "signed-in" && !state.account.preferences.notifyNewGames) return null
  const [day, raw] = [seen.slice(0, 10), seen.slice(11)]
  const closed = new Set(closedOf(raw || null))
  const launch = recentLaunches(new Date(`${day}T12:00:00Z`)).find(({ slug }) => !closed.has(slug))
  if (!launch || pathname === `/game/${launch.slug}` || pathname === `/${launch.slug}`) return null

  const t = LAUNCH_TEXTS[locale]

  function close() {
    if (!launch) return
    trackClient("launch_notice_closed", { game: launch.slug })
    closeLaunch(launch.slug)
  }

  return (
    <aside
      aria-label={t.label}
      className={className}
    >
      <div className="pointer-events-auto flex max-w-full items-center gap-1 rounded-full border bg-popover/80 py-1 pr-1 pl-4 text-sm text-popover-foreground shadow-lg backdrop-blur-md">
        <span className="truncate">
          <span className="font-medium">{t.isNew}</span>
          <span className="text-muted-foreground"> · {(isBetaGame(launch.slug) ? t.liveInBeta : t.live)(launch.name)}</span>
        </span>
        <Button size="sm" variant="ghost" className="rounded-full" asChild>
          <a href={hrefIn(`/game/${launch.slug}`, locale)} onClick={() => trackClient("launch_notice_opened", { game: launch.slug })}>
            {t.play}
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
          </a>
        </Button>
        <Button size="icon-sm" variant="ghost" className="rounded-full" aria-label={t.close(launch.name)} onClick={close}>
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
        </Button>
      </div>
    </aside>
  )
}
