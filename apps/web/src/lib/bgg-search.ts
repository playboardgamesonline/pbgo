"use client"

import { useEffect, useState } from "react"
import { BGG_QUERY_MIN, searchWords, type BggGame } from "@pbgo/core/lib/game-wishes"
import { normalize } from "@pbgo/catalog/filter"

// The games of BoardGameGeek that the platform does not have, for the words typed in the search (`GET /api/hub/bgg`). They come after the platform's own, which need no request, and the search works the same without them.

/** How long the visitor has stopped typing before BoardGameGeek is asked, in milliseconds. */
const PAUSE_MS = 300

/** What each text of this visit found. */
const answers = new Map<string, readonly BggGame[]>()
const NONE: readonly BggGame[] = []

/** The games for a text, and whether they are still being asked for. While they are, the last ones stay as long as the text still fits their names, so the rows do not blink at each letter. */
export function useBggGames(text: string): { games: readonly BggGame[]; asking: boolean } {
  const words = searchWords(text)
  const asked = Array.from(words).length >= BGG_QUERY_MIN
  const [last, setLast] = useState<{ words: string; games: readonly BggGame[] }>({ words: "", games: NONE })
  const known = answers.get(words)

  useEffect(() => {
    if (!asked) return
    const kept = answers.get(words)
    const abort = new AbortController()
    const timer = setTimeout(
      async () => {
        try {
          const response = kept ? null : await fetch(`/api/hub/bgg?q=${encodeURIComponent(words)}`, { signal: abort.signal })
          const games = kept ?? (response?.ok ? ((await response.json()) as { games: BggGame[] }).games : null)
          if (abort.signal.aborted) return
          // An answer that failed is not kept: the next time these words are typed, they are asked again
          if (games) answers.set(words, games)
          setLast({ words, games: games ?? NONE })
        } catch {
          if (!abort.signal.aborted) setLast({ words, games: NONE })
        }
      },
      kept ? 0 : PAUSE_MS,
    )
    return () => {
      clearTimeout(timer)
      abort.abort()
    }
  }, [asked, words])

  if (!asked) return { games: NONE, asking: false }
  if (known) return { games: known, asking: false }
  if (last.words === words) return { games: last.games, asking: false }
  return { games: last.games.filter(({ name }) => normalize(name).includes(normalize(words))), asking: true }
}
