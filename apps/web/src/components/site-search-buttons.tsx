"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import { Search01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Kbd } from "@pbgo/ui/platform/kbd"
import { NavbarSearch } from "@pbgo/ui/platform/navbar"
import { cn } from "@pbgo/ui/utils"
import { RowButton } from "@/components/phone-row-buttons"
import { useHubTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { loadSearchIndex } from "@/lib/search-index"
import { openSiteSearch, sayPageField, usePageFieldInView, useSiteSearchOpen } from "@/lib/site-search-state"

// What opens the window of the search (`SiteSearch`), where the field is: the navbar's button on every page of the hub and, on a phone, whose bar has no room for it, a button or a field at the top.

/** What every way in has: it opens the window, and asks for its games as soon as the pointer or the keyboard is on it. */
function useOpener() {
  const locale = useSiteLocale()
  const open = useSiteSearchOpen()
  const load = () => {
    // The window asks again when it opens, and draws what fails to come
    loadSearchIndex(locale).catch(() => {})
  }
  return { "aria-haspopup": "dialog", "aria-expanded": open, "aria-label": useHubTexts().search.label, onClick: openSiteSearch, onPointerEnter: load, onFocus: load } as const
}

const never = () => () => {}
const readKeys = () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K")

/** The keys that open the search on this device, once the browser has said which it is. */
const useKeys = () => useSyncExternalStore(never, readKeys, () => undefined)

/** The field of the navbar, at the right of the bar, just before the account, with the keys that open the search too. On the front page (`onHome`) it comes once the page's own field has left the screen. */
export function NavSearchButton({ onHome }: { onHome: boolean }) {
  const opener = useOpener()
  const keys = useKeys()
  const inPage = usePageFieldInView() ?? onHome
  return (
    <NavbarSearch hint={keys} aria-keyshortcuts="Meta+K Control+K" className={cn("transition-[opacity,visibility] duration-base ease-standard max-md:hidden", inPage && "invisible opacity-0")} {...opener}>
      {useHubTexts().search.short}
    </NavbarSearch>
  )
}

/** The button of the row at the top of a member's phone. */
export function PhoneSearchButton() {
  return (
    <RowButton {...useOpener()}>
      <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-5.5" aria-hidden="true" />
    </RowButton>
  )
}

/** A field as wide as it is given, up to the most its place sets (the row at the top of a member's phone, a page): a button that looks like the field it opens, so that typing starts in the window, with the keyboard up. */
export function SearchFieldButton({ className, hint }: { className?: string; hint?: string }) {
  return (
    <button
      type="button"
      className={cn("pointer-events-auto flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-muted px-4 text-start text-base text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30 active:bg-secondary", className)}
      {...useOpener()}
    >
      <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{useHubTexts().search.placeholder}</span>
      {hint && (
        <Kbd aria-hidden="true" className="max-md:hidden">
          {hint}
        </Kbd>
      )}
    </button>
  )
}

/** The same field in a page, for a phone whose row at the top has none: a visitor's, or a member's with no tab bar. */
export function PageSearchField() {
  return (
    <div className="flex justify-center px-gutter md:hidden [html[data-tab-bar]_&]:hidden">
      <SearchFieldButton className="max-w-72" />
    </div>
  )
}

/** The field of the front page, large, under its title. While it is on screen the navbar shows none (`NavSearchButton`). */
export function HomeSearchField() {
  const box = useRef<HTMLDivElement>(null)
  const keys = useKeys()
  useEffect(() => {
    if (!box.current) return
    // The navbar covers the top of the window
    const watch = new IntersectionObserver(([entry]) => sayPageField(entry.isIntersecting), { rootMargin: "-88px 0px 0px" })
    watch.observe(box.current)
    return () => {
      watch.disconnect()
      sayPageField(null)
    }
  }, [])
  return (
    <div ref={box} className="flex w-full max-w-72 md:max-w-md lg:max-w-xl">
      <SearchFieldButton hint={keys} className="text-sm md:h-16 md:gap-3 md:px-6 md:hover:bg-secondary" />
    </div>
  )
}
