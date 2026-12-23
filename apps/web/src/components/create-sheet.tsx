"use client"

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"
import { BottomSheet } from "@pbgo/ui/platform/bottom-sheet"
import { prefersReducedMotion } from "@pbgo/ui/reduced-motion"
import { CREATE_ANCHOR } from "@/lib/create-anchor"
import { directionOf } from "@/lib/i18n/locales"
import { useGamePageTexts, useSiteLocale } from "@/lib/i18n/site-locale"

/** The address of the space that opens a table on a phone, `/game/<slug>/new` or `/fr/game/<slug>/new`, and the game's page it belongs to. */
const NEW_TABLE = /^((?:\/[a-z]{2})?\/game\/[^/]+)\/new$/

const LeaveContext = createContext<(() => void) | null>(null)

/** Brings the lobby of the visitor into view, once the page is the one in view again. */
const showLobby = () => window.setTimeout(() => document.getElementById(CREATE_ANCHOR)?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" }), 50)

/**
 * The sheet in which a table of a game is opened on a phone (`/game/<slug>/new`), over the game's page. `over` says whether a link opened it over that page (the `@modal` slot of the hub: closing goes back to it) or its address was typed or reloaded (the page draws the game's page under it itself, and closing leads there).
 * A slot keeps what it showed when the address changes, so the sheet follows the address: it leaves as soon as it is no longer its own. Out of a sheet that is over the page, the way is always back: Next never ends a navigation that leads to the very page a slot was opened over.
 */
export function CreateSheet({ over, children }: { over: boolean; children: ReactNode }) {
  const router = useRouter()
  const t = useGamePageTexts()
  const locale = useSiteLocale()
  const page = NEW_TABLE.exec(usePathname())?.[1] ?? null
  const [closing, setClosing] = useState(false)
  const toLobby = useRef(false)

  const leave = useCallback(() => {
    toLobby.current = true
    setClosing(true)
  }, [])

  // The sheet leaves first and the address follows: going back takes the sheet off the page at once
  const closed = () => {
    if (page === null) return
    if (!over) router.replace(toLobby.current ? `${page}#${CREATE_ANCHOR}` : page, { scroll: toLobby.current })
    else {
      if (toLobby.current) window.addEventListener("popstate", showLobby, { once: true })
      router.back()
    }
  }

  return (
    <BottomSheet
      open={page !== null && !closing}
      title={t.createTitle}
      onClose={() => setClosing(true)}
      onClosed={closed}
    >
      {/* The sheet is drawn outside the page, whose language and direction it says again */}
      <div lang={locale} dir={directionOf(locale)} className="contents">
        <LeaveContext.Provider value={leave}>{children}</LeaveContext.Provider>
      </div>
    </BottomSheet>
  )
}

/** What the sheet holds for a visitor who has no table to open there: they sit at one (the one they have just opened, once the page is asked again, which draws the page under the sheet too), or the game has none. The sheet leaves and their lobby is brought into view, only while the address is the sheet's. */
export function LeaveCreate() {
  const leave = useContext(LeaveContext)
  const here = NEW_TABLE.test(usePathname())
  const left = useRef(false)
  useEffect(() => {
    if (!here) left.current = false
    else if (!left.current) {
      left.current = true
      leave?.()
    }
  }, [here, leave])
  return null
}
