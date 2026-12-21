"use client"

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { ArrowLeft01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { MAX_QUERY_LENGTH } from "@pbgo/catalog/filter"
import { SearchBarClear } from "@pbgo/ui/platform/search-bar"
import { cn } from "@pbgo/ui/utils"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import { useHubTexts, useSiteLocale } from "@/lib/i18n/site-locale"

/*
 * The search of a page of the tabs on a member's phone (the flag `web-app-install`), the way a native app has it: a round button at the top right of the screen, in the row of the member's
 * picture (`SiteSocial`), opens a screen of its own over the page, with a round button that goes back, the field, already focused with the keyboard up, the page's filters under it and what
 * the text finds under them, which follows it as it is typed. The page owns the text, the filters and the results (`PhoneSearch`); the row only knows that the page has a search and opens it.
 * The screen is a step of the browser's history, so the back gesture of a phone closes it like its button does.
 */

/** What the page offers the top row: its search (`label`: "Search games", and the words of its field, `placeholder`). */
type Offer = { label: string; placeholder: string } | null
type Screen = "search"
let offer: Offer = null
let open: Screen | null = null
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

/**
 * A page's search screen on a phone. It offers the button of the top row while it is mounted, and draws the screen while the button has opened it: the field (`query`, `onQueryChange`), the page's
 * filters on a line under it that scrolls sideways (`filters`), then what the text finds (`children`). Enter puts the keyboard away and leaves the screen open on its results. From `md` nothing is drawn.
 */
export function PhoneSearch({
  label,
  placeholder,
  query,
  onQueryChange,
  filters,
  children,
}: {
  /** What a screen reader hears of the button and of the field: "Search games". */
  label: string
  placeholder: string
  query: string
  onQueryChange: (query: string) => void
  filters?: ReactNode
  children?: ReactNode
}) {
  const shown = useOpen() === "search"
  const field = useRef<HTMLInputElement>(null)
  const words = useHubTexts().search
  const back = GAME_PAGE_TEXTS[useSiteLocale()].back

  useEffect(() => {
    setOffer({ label, placeholder })
    const closed = () => {
      if (open === null) return
      open = null
      emit()
    }
    window.addEventListener("popstate", closed)
    return () => {
      window.removeEventListener("popstate", closed)
      open = null
      setOffer(null)
    }
  }, [label, placeholder])

  return (
    <PhoneScreen open={shown} label={label} back={back}>
      <form
        role="search"
        aria-label={label}
        onSubmit={(event) => {
          event.preventDefault()
          field.current?.blur()
        }}
        className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-muted pr-1.5 pl-4"
      >
        <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          ref={field}
          type="search"
          autoFocus
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          aria-label={label}
          placeholder={placeholder}
          maxLength={MAX_QUERY_LENGTH}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        />
        {query !== "" && (
          <SearchBarClear
            aria-label={words.clear}
            onClick={() => {
              onQueryChange("")
              field.current?.focus()
            }}
          />
        )}
      </form>
      {filters && <div className="flex shrink-0 items-center gap-2 overflow-x-auto px-3 pt-3 [scrollbar-width:none]">{filters}</div>}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-4 pb-8">{children}</div>
    </PhoneScreen>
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
 * The search of the top row on a page that has one, across the whole width of the row: a grey field with no outline, its icon and the page's words in it ("Search games, designers…"). It is a button
 * that opens the search screen, where the real field is: typing starts there, with the keyboard up.
 */
export function PhoneSearchField({ label, placeholder, className }: { label: string; placeholder: string; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => openPhoneScreen("search")}
      className={cn(
        "pointer-events-auto flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-muted px-4 text-start text-base text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30 active:bg-secondary",
        className
      )}
    >
      <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-5 shrink-0" aria-hidden="true" />
      <span className="truncate">{placeholder}</span>
    </button>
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
