"use client"

import { useCallback, useEffect, useState, useSyncExternalStore } from "react"
import { trackClient } from "@pbgo/analytics/client"
import { useSiteLocale } from "@/lib/i18n/site-locale"
import { readGameAlerts, setGameAlert, setGuestGameAlert } from "./game-alerts"

// The state of the e-mail of a game to come, shared by every button of the page that asks for it: the head's "Notify me when it's live" (`GameAlertButton`) and the one at the foot of
// the space that opens a table (`ComingSoonAsk`). A press on one is seen by the other at once, and the member's alerts are read once for the page, not once per button.
// A member: whether they asked for the game (null while it is read). A guest: whether they pressed it on this page, which opens the field of their address.

type Entry = { on: boolean | null; sent: boolean }

const entries = new Map<string, Entry>()
const listeners = new Set<() => void>()
let alerts: Promise<Set<string>> | null = null

function keyOf(slug: string, signedIn: boolean): string {
  return `${signedIn ? "member" : "guest"}:${slug}`
}

function entryOf(key: string, signedIn: boolean): Entry {
  let entry = entries.get(key)
  if (!entry) {
    entry = { on: signedIn ? null : false, sent: false }
    entries.set(key, entry)
  }
  return entry
}

function update(key: string, patch: Partial<Entry>) {
  entries.set(key, { ...entries.get(key)!, ...patch })
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The state of the alert of a game to come and the presses that change it, the same for every button that asks for it on the page. */
export function useGameAlert(slug: string, signedIn: boolean) {
  const key = keyOf(slug, signedIn)
  const locale = useSiteLocale()
  const entry = useSyncExternalStore(
    subscribe,
    () => entryOf(key, signedIn),
    () => entryOf(key, signedIn),
  )
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!signedIn || entryOf(key, signedIn).on !== null) return
    alerts ??= readGameAlerts().then(
      (rows) => new Set(rows.map((row) => row.game)),
      () => {
        alerts = null
        return new Set<string>()
      },
    )
    void alerts.then((games) => {
      if (entries.get(key)?.on === null) update(key, { on: games.has(slug) })
    })
  }, [key, signedIn, slug])

  /** A member asks for the e-mail, or takes it back. A guest says they want the game, which opens the field of their address. Answers what went wrong, or null: a button with no room for `error` says it another way. */
  const press = useCallback(async (): Promise<string | null> => {
    const current = entryOf(key, signedIn)
    if (!signedIn) {
      trackClient("game_wanted", { game: slug })
      update(key, { on: true })
      return null
    }
    const next = !current.on
    setPending(true)
    setError(null)
    try {
      await setGameAlert(slug, next, "game-page", locale)
      if (next) trackClient("game_wanted", { game: slug })
      trackClient("game_alert_set", { game: slug, on: next })
      update(key, { on: next })
      return null
    } catch (failure) {
      const problem = failure instanceof Error ? failure.message : "This could not be changed. Try again."
      setError(problem)
      return problem
    } finally {
      setPending(false)
    }
  }, [key, locale, signedIn, slug])

  /** A guest leaves their address for the e-mail (Loops e-mails them a link to confirm it first). */
  const sendGuest = useCallback(
    async (email: string) => {
      setPending(true)
      setError(null)
      try {
        await setGuestGameAlert(slug, email)
        trackClient("game_alert_set", { game: slug, on: true })
        update(key, { sent: true })
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : "This could not be sent. Try again.")
      } finally {
        setPending(false)
      }
    },
    [key, slug],
  )

  return { on: entry.on, sent: entry.sent, pending, error, press, sendGuest }
}
