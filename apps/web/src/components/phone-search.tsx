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

type Offer = { label: string } | null
let offer: Offer = null
let open = false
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

/** Opens the search screen of the page, from the button of the top row. */
export function openPhoneSearch() {
  if (open || offer === null) return
  open = true
  window.history.pushState({ phoneSearch: true }, "")
  emit()
}

function useOpen() {
  return useSyncExternalStore(subscribe, () => open, () => false)
}

/** Closes the screen: the step it pushed in the history goes back, and the history's answer closes it (`popstate`). */
function closePhoneSearch() {
  if (!open) return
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
  const shown = useOpen()
  const field = useRef<HTMLInputElement>(null)
  const words = useHubTexts().search
  const back = GAME_PAGE_TEXTS[useSiteLocale()].back

  useEffect(() => {
    offer = { label }
    emit()
    const closed = () => {
      if (!open) return
      open = false
      emit()
    }
    window.addEventListener("popstate", closed)
    return () => {
      window.removeEventListener("popstate", closed)
      offer = null
      open = false
      emit()
    }
  }, [label])

  // The screen leaves nothing of the page to scroll under it
  useEffect(() => {
    if (!shown) return
    const root = document.documentElement
    const before = root.style.overflow
    root.style.overflow = "hidden"
    return () => {
      root.style.overflow = before
    }
  }, [shown])

  // `shown` is false on the server and at hydration (`useOpen`), so the portal is only made in the browser
  if (!shown) return null
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={label} data-slot="phone-search" className="fixed inset-0 z-50 flex flex-col bg-background md:hidden">
      <div className="flex shrink-0 items-center gap-2.5 px-3 pt-6">
        <button
          type="button"
          aria-label={back}
          onClick={closePhoneSearch}
          className="flex size-12 shrink-0 items-center justify-center rounded-full border glass text-foreground shadow-surface outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-5.5" aria-hidden="true" />
        </button>
        <form
          role="search"
          aria-label={label}
          onSubmit={(event) => {
            event.preventDefault()
            field.current?.blur()
          }}
          className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full border glass pr-1.5 pl-4 shadow-surface"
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
      </div>
      {filters && <div className="flex shrink-0 items-center gap-2 overflow-x-auto px-3 pt-3 [scrollbar-width:none]">{filters}</div>}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-4 pb-8">{children}</div>
    </div>,
    document.body
  )
}

/** The button of the top row that opens the page's search screen (`usePhoneSearchOffer`), round like the button that installs the app, whose place it takes. */
export function PhoneSearchButton({ label, className }: { label: string; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={openPhoneSearch}
      className={cn(
        "pointer-events-auto flex size-11 items-center justify-center rounded-full border glass text-foreground shadow-surface outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
        className
      )}
    >
      <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-5" aria-hidden="true" />
    </button>
  )
}

/** A result of a search screen: a link with its picture (a cover that fills it, else a logo contained), its name and a line under it. */
export function PhoneSearchResult({ href, picture, pictureFills = true, title, detail, ...props }: React.ComponentProps<"a"> & { href: string; picture?: string; pictureFills?: boolean; title: string; detail?: string }) {
  return (
    <a href={href} className="flex items-center gap-4 rounded-nested p-2 outline-none active:bg-foreground/10 focus-visible:bg-foreground/10" {...props}>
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
