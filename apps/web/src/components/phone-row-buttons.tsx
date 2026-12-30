"use client"

import { useEffect, useState, useSyncExternalStore, type ComponentProps } from "react"
import { HoverLink as Link } from "@/components/hover-link"
import { ArrowRight01Icon, SparklesIcon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { AvatarCount } from "@pbgo/ui/platform/avatar"
import { BottomSheet } from "@pbgo/ui/platform/bottom-sheet"
import { Button } from "@pbgo/ui/platform/button"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { cn } from "@pbgo/ui/utils"
import type { HomeArticle } from "@/lib/home-aside"
import { directionOf, hrefIn } from "@/lib/i18n/locales"
import { HOME_TEXTS } from "@/lib/i18n/home"
import { NEWS_TEXTS } from "@/lib/i18n/news"
import { useSiteLocale } from "@/lib/i18n/site-locale"
import { ArticleCard } from "./article-card"

/*
 * What stands at the top right of a member's phone (the flag `web-app-install`), across from their picture (`SiteSocial`): the news, on the home, and the friends, on every page that has nothing else there. Each opens a sheet that comes up from the foot of the screen.
 * The row is the hub layout's and the news are the home's, read on the server, so the home hands them over while it is on screen (`SharePhoneNews`).
 */

/** The key of local storage that holds the id of the latest news this device opened the list on (`docs/legal.md`). */
export const SEEN_NEWS_KEY = "pbgo:seen-news"

const NONE: readonly HomeArticle[] = []
let shared: readonly HomeArticle[] = NONE
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((listener) => listener())
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Hands the latest news to the row at the top of the screen while the home is on screen. It draws nothing itself. */
export function SharePhoneNews({ articles }: { articles: readonly HomeArticle[] }) {
  useEffect(() => {
    shared = articles
    tell()
    return () => {
      shared = NONE
      tell()
    }
  }, [articles])
  return null
}

function readSeen(): string | null {
  try {
    return window.localStorage.getItem(SEEN_NEWS_KEY)
  } catch {
    return null
  }
}

function keepSeen(id: string) {
  try {
    window.localStorage.setItem(SEEN_NEWS_KEY, id)
  } catch {
    // A browser that keeps nothing marks the news again on the next visit: nothing else to do
  }
  tell()
}

/** A button of the row: a glass capsule of its own, as tall as the picture across from it. */
export function RowButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "pointer-events-auto relative flex h-12 min-w-12 shrink-0 items-center justify-center gap-2 rounded-full border glass text-foreground shadow-surface outline-none [--cutout:var(--background)] focus-visible:ring-3 focus-visible:ring-ring/30",
        className,
      )}
      {...props}
    />
  )
}

/** The news: a dot while the latest one was not seen on this device, and a sheet with the last ones, then the way to all of them. Nothing on a page that shares none. */
export function PhoneNewsButton() {
  const locale = useSiteLocale()
  const t = HOME_TEXTS[locale].aside
  const articles = useSyncExternalStore(subscribe, () => shared, () => NONE)
  const seen = useSyncExternalStore(subscribe, readSeen, () => null)
  const [open, setOpen] = useState(false)
  const latest = articles[0]
  if (!latest) return null
  const fresh = seen !== latest.id
  return (
    <>
      <RowButton
        aria-label={fresh ? `${t.whatsNew} (1)` : t.whatsNew}
        onClick={() => {
          setOpen(true)
          keepSeen(latest.id)
        }}
      >
        <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-5.5" aria-hidden="true" />
        {fresh && <span aria-hidden="true" className="absolute top-0 right-0 size-3 rounded-full bg-destructive ring-2 ring-(color:--cutout)" />}
      </RowButton>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={t.whatsNew} showTitle>
        <div lang={locale} dir={directionOf(locale)} className="flex flex-col gap-4 px-4 pt-2 pb-8">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
          <Button asChild variant="outline" size="lg" className="self-center">
            <Link href={hrefIn("/news", locale)}>
              {NEWS_TEXTS[locale].all}
              <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </BottomSheet>
    </>
  )
}

/** The friends: how many are connected, after a green dot, and what waits for the member there (messages, requests, invitations) on its corner. A press opens them. */
export function PhoneFriendsButton({ online, waiting, label, onClick }: { online: number; waiting: number; label: string; onClick: () => void }) {
  const s = useUiWords().social
  return (
    <RowButton aria-label={[label, `${s.online}: ${online}`, ...(waiting > 0 ? [`+${waiting}`] : [])].join(", ")} className={cn(online > 0 && "px-3.5")} onClick={onClick}>
      <HugeiconsIcon icon={UserMultipleIcon} strokeWidth={2} className="size-5.5" aria-hidden="true" />
      {online > 0 && (
        <span aria-hidden="true" className="flex items-center gap-1.5 text-sm tabular-nums">
          <span className="size-2 rounded-full bg-presence-online" />
          {online}
        </span>
      )}
      <AvatarCount count={waiting} />
    </RowButton>
  )
}
