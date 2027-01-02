"use client"

import { useEffect, useRef } from "react"
import { countedTerm, type SearchFind } from "@pbgo/core/lib/game-wishes"

// The words of a search, counted with nothing of who typed them (`POST /api/hub/search-terms`, `docs/legal.md`): the text a visitor stopped on, never each letter.

/** How long a text stays for it to be one the visitor meant, in milliseconds. */
const SETTLED_MS = 1200

type Search = { text: string; found: SearchFind }

function send(search: Search) {
  if (countedTerm(search.text) === null) return
  // `keepalive`: it is sent as the window closes, or the page goes
  void fetch("/api/hub/search-terms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(search), keepalive: true }).catch(() => {})
}

/** Two texts of one search: the second goes on typing the first, or takes letters back. */
export const sameSearch = (before: string, after: string) => after !== "" && (after.startsWith(before) || before.startsWith(after))

/**
 * Counts the searches of a window while it is open: a text is held once it settled, and sent when the visitor goes on to another one, or when the window or the page closes. `found` is null while BoardGameGeek is still asked. The text the window opened on is the page's, not a search.
 */
export function useSearchCount(text: string, found: SearchFind | null) {
  const held = useRef<Search | null>(null)
  const opened = useRef(text)

  useEffect(() => {
    if (held.current && !sameSearch(held.current.text, text)) {
      send(held.current)
      held.current = null
    }
    if (text === "" || text === opened.current || found === null) return
    const timer = setTimeout(() => {
      held.current = { text, found }
    }, SETTLED_MS)
    return () => clearTimeout(timer)
  }, [text, found])

  useEffect(() => {
    const leave = () => {
      if (held.current) send(held.current)
      held.current = null
    }
    window.addEventListener("pagehide", leave)
    return () => {
      window.removeEventListener("pagehide", leave)
      leave()
    }
  }, [])

  /** The visitor acted on the text before it settled (Enter, a press on a row): it is what they looked for. */
  return () => {
    if (text !== "" && text !== opened.current) held.current = { text, found: found ?? "nothing" }
  }
}
