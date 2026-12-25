"use client"

import { useEffect, useSyncExternalStore, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { ArrowLeft01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { MAX_QUERY_LENGTH } from "@pbgo/catalog/filter"
import { FilterButton, FilterCount } from "@pbgo/ui/platform/filter-bar"
import { SearchField } from "@pbgo/ui/platform/search-field"
import { cn } from "@pbgo/ui/utils"
import { ListFilterSheet, type ListFilter } from "@/components/list-filters"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import { useHubTexts, useSiteLocale } from "@/lib/i18n/site-locale"

/*
 * The search of a page of the tabs on a member's phone (the flag `web-app-install`), the way a native app has it: a round button at the top right of the screen, in the row of the member's
 * picture (`SiteSocial`), opens a screen of its own over the page, with a round button that goes back, the field, already focused with the keyboard up, the round button of the page's filters at its end and what
 * the text finds under them. The page owns the text, the filters and the results (`PhoneSearch`); the row only knows that the page has a search and opens it.
 * The screen is a step of the browser's history, so the back gesture of a phone closes it like its button does.
 */

/** What the page offers the top row: its search (`label`: "Search games", and the words of its field, `placeholder`) and how many of its filters are set (`filters`, none for a page with no filter). */
type Offer = { label: string; placeholder: string; filters?: number } | null
type Screen = "search"
let offer: Offer = null
let open: Screen | null = null
let filtering = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The search the page offers, for the button of the top row: its label ("Search games"), or none on a page with no search. */
export function usePhoneSearchOffer(): Offer {
  return useSyncExternalStore(subscribe, () => offer, () => null)
}

/** Opens a screen of the page, from a button of the top row: its search. */
export function openPhoneScreen(screen: Screen) {
  if (open !== null || offer === null) return
  open = screen
  window.history.pushState({ phoneScreen: screen }, "")
  emit()
}

/** Opens the filters of the page in a sheet: the round button at the end of its field, in the top row, in the page and in the search screen. */
export function openPhoneFilters() {
  setFiltering(true)
}

function setFiltering(next: boolean) {
  filtering = next
  emit()
}

function useOpen() {
  return useSyncExternalStore(subscribe, () => open, () => null)
}

function setOffer(next: Offer) {
  offer = next
  emit()
}

/** Closes the screen: the step it pushed in the history goes back, and the history's answer closes it (`popstate`). */
function closePhoneScreen() {
  if (open === null) return
  window.history.back()
}

/** Closes the search screen for a search that is sent from it, and says whether it was open: its step of the history is still the current one, for the results to take. */
export function leavePhoneSearch(): boolean {
  const inScreen = open !== null
  open = null
  emit()
  return inScreen
}

/**
 * A page's search screen on a phone. It offers the button of the top row while it is mounted, and draws the screen while the button has opened it: the field (`query`, `onQueryChange`),
 * the button of the page's filters at its end, then what the text finds (`children`). The filters (`filters`) are a sheet over the page or over this screen (`ListFilterSheet`), for a guest's phone too. Enter, or the button of that sheet, sends the search (`onSearch`): the screen closes on its results, on the page, which has not moved until then. From `md` nothing is drawn.
 */
export function PhoneSearch({
  label,
  placeholder,
  query,
  onQueryChange,
  onSearch,
  filters,
  onClearAll,
  onDismiss,
  showLabel,
  children,
}: {
  /** What a screen reader hears of the button and of the field: "Search games". */
  label: string
  placeholder: string
  query: string
  onQueryChange: (query: string) => void
  /** Sends the search, by Enter or by the button of the sheet of the filters: the screen is closed and the page shows its results. `inScreen` says whether the search screen was open, whose step of the history is still the current one. */
  onSearch: (inScreen: boolean) => void
  filters: readonly ListFilter[]
  onClearAll: () => void
  /** The sheet was closed without sending: drops its picks. */
  onDismiss: () => void
  /** The button of the sheet of the filters, which sends the search: "Show 12 games". */
  showLabel: string
  children?: ReactNode
}) {
  const shown = useOpen() === "search"
  const sheet = useSyncExternalStore(subscribe, () => filtering, () => false)
  const count = filters.length === 0 ? undefined : filters.filter((filter) => filter.value !== undefined).length
  const words = useHubTexts()
  const back = GAME_PAGE_TEXTS[useSiteLocale()].back

  useEffect(() => {
    setOffer({ label, placeholder, filters: count })
  }, [label, placeholder, count])

  useEffect(() => {
    const closed = () => {
      if (open === null) return
      open = null
      emit()
    }
    window.addEventListener("popstate", closed)
    return () => {
      window.removeEventListener("popstate", closed)
      open = null
      filtering = false
      setOffer(null)
    }
  }, [])

  const send = () => {
    setFiltering(false)
    onSearch(leavePhoneSearch())
  }

  return (
    <>
      <PhoneScreen open={shown} label={label} back={back}>
        <div className="flex h-12 min-w-0 flex-1 items-center rounded-full bg-muted pe-1">
          <SearchField bare autoFocus aria-label={label} placeholder={placeholder} value={query} onValueChange={onQueryChange} clearLabel={words.search.clear} onSearch={send} maxLength={MAX_QUERY_LENGTH} />
          <PhoneFilterButton count={count} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-4 pb-8">{children}</div>
      </PhoneScreen>
      <ListFilterSheet
        open={sheet && filters.length > 0}
        onClose={() => {
          setFiltering(false)
          onDismiss()
        }}
        onShow={send}
        filters={filters}
        onClearAll={onClearAll}
        showLabel={showLabel}
      />
    </>
  )
}

/** The round button at the end of a phone's field that opens the page's filters, with how many are set; none on a page with no filter. */
function PhoneFilterButton({ count }: { count?: number }) {
  const label = useHubTexts().filters.filters
  if (count === undefined) return null
  return (
    <FilterButton aria-label={label} aria-haspopup="dialog" onClick={openPhoneFilters}>
      <FilterCount count={count} />
    </FilterButton>
  )
}

/**
 * A screen of the page over it on a phone, while it is open: a round button that goes back, then what the screen puts at its right on the same line (the field of the search) as the first
 * child, and the rest under it. It leaves nothing of the page to scroll under it. `open` is false on the server and at hydration (`useOpen`), so the portal is only made in the browser.
 */
function PhoneScreen({ open: shown, label, back, children }: { open: boolean; label: string; back: string; children: ReactNode }) {
  useEffect(() => {
    if (!shown) return
    const root = document.documentElement
    const before = root.style.overflow
    root.style.overflow = "hidden"
    return () => {
      root.style.overflow = before
    }
  }, [shown])
  if (!shown) return null
  const [head, ...rest] = Array.isArray(children) ? children : [children]
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={label} data-slot="phone-screen" className="fixed inset-0 z-50 flex flex-col bg-background md:hidden">
      <div className="flex shrink-0 items-center gap-2.5 px-3 pt-6">
        <button
          type="button"
          aria-label={back}
          onClick={closePhoneScreen}
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-5.5" aria-hidden="true" />
        </button>
        {head}
      </div>
      {rest}
    </div>,
    document.body
  )
}

/**
 * The search of the top row on a page that has one, across the whole width of the row: a grey field with no outline, its icon and the page's words in it ("Search games, designers…"), and the round button of
 * the page's filters at its end (`filters`: how many are set). The field is a button that opens the search screen, where the real field is: typing starts there, with the keyboard up.
 */
export function PhoneSearchField({ label, placeholder, filters }: { label: string; placeholder: string; filters?: number }) {
  return (
    <div className="pointer-events-auto flex h-12 min-w-0 flex-1 items-center rounded-full bg-muted pe-1">
      <button
        type="button"
        aria-label={label}
        onClick={() => openPhoneScreen("search")}
        className="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-full ps-4 pe-2 text-start text-base text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30 active:bg-secondary"
      >
        <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-5 shrink-0" aria-hidden="true" />
        <span className="truncate">{placeholder}</span>
      </button>
      <PhoneFilterButton count={filters} />
    </div>
  )
}

/** A result of a search screen: a link with its picture (a cover that fills it, else a logo contained), its name and a line under it. */
export function PhoneSearchResult({ href, picture, pictureFills = true, title, detail, className, ...props }: React.ComponentProps<"a"> & { href: string; picture?: string; pictureFills?: boolean; title: string; detail?: string }) {
  return (
    <a href={href} className={cn("flex items-center gap-4 rounded-nested p-2 outline-none active:bg-foreground/10 focus-visible:bg-foreground/10", className)} {...props}>
      <span aria-hidden="true" className="flex aspect-4/3 w-20 shrink-0 items-center justify-center overflow-hidden rounded-tile bg-foreground/10">
        {picture && (
          // eslint-disable-next-line @next/next/no-img-element -- a small picture of the image CDN, sized by its address: next/image would resize it again
          <img src={picture} alt="" className={cn("size-full", pictureFills ? "object-cover" : "object-contain p-2")} />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-base text-foreground">{title}</span>
        {detail && <span className="truncate text-sm text-muted-foreground">{detail}</span>}
      </span>
    </a>
  )
}
