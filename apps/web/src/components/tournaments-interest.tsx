"use client"

import { useState, useSyncExternalStore } from "react"
import { Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { trackClient } from "@pbgo/analytics/client"
import { Button } from "@pbgo/ui/platform/button"
import { useGamePageTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { TOURNAMENT_TEXTS } from "@/lib/i18n/tournament"

/** The key of local storage that says this device pressed the button (`docs/legal.md`). */
const INTEREST_KEY = "pbgo:tournaments-wanted"

const subscribe = () => () => {}

function readPressed(): boolean {
  try {
    return window.localStorage.getItem(INTEREST_KEY) !== null
  } catch {
    return false
  }
}

/** The button of the Tournaments tab while there is none: a press counts that somebody would play in one (`tournaments_wanted`), once per device, and nothing else: no account, no address. The button then says it was heard, on the next visits too. */
export function TournamentsInterest() {
  const [pressed, setPressed] = useState(false)
  const kept = useSyncExternalStore(subscribe, readPressed, () => false)
  const { interested } = TOURNAMENT_TEXTS[useSiteLocale()]
  const { thanks } = useGamePageTexts()
  const done = pressed || kept

  function press() {
    if (done) return
    setPressed(true)
    trackClient("tournaments_wanted", {})
    try {
      window.localStorage.setItem(INTEREST_KEY, "1")
    } catch {
      // A browser that keeps nothing offers the button again on the next visit: nothing else to do
    }
  }

  // Not `disabled`: a button that goes off under the keyboard loses the focus, and the answer with it
  return (
    <Button size="xl" variant={done ? "outline" : "default"} aria-disabled={done} className="aria-disabled:pointer-events-none" onClick={press}>
      {done && <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />}
      <span aria-live="polite">{done ? thanks : interested}</span>
    </Button>
  )
}
