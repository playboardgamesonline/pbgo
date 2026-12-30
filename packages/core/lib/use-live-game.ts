"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ApiClientError } from "./api"
import { useApi, useGameSlug } from "./binding-context"
import type { PublicGame } from "./game-types"
import { pacedPoll, type PacedPoll } from "./paced-poll"
import { subscribeToGame } from "./realtime"
import { isBehind, pingMatters, sameTable } from "./table-sync"

export function useLiveGame(code: string) {
  const slug = useGameSlug()
  const api = useApi()
  const [game, setGame] = useState<PublicGame | null>(null)
  // When `game` arrived (`performance.now()`): the ready check's time left is a duration measured from then (`PublicGame.readyInMs`)
  const [receivedAt, setReceivedAt] = useState(0)
  const [error, setError] = useState<string | null>(null)
  // When the table was first read as gone, on the same clock
  const [goneAt, setGoneAt] = useState<number | null>(null)
  // The table shown, for what is worked out outside of a render: whether a ping or a poll brings anything (`table-sync`)
  const shown = useRef<PublicGame | null>(null)

  const polling = useRef<PacedPoll | null>(null)

  const apply = useCallback((p: PublicGame) => {
    if (isBehind(shown.current, p) || sameTable(shown.current, p)) return
    shown.current = p
    setGame(p)
    setReceivedAt(performance.now())
  }, [])

  const reload = useCallback(async () => {
    try {
      apply(await api.read(code))
      setError(null)
      setGoneAt(null)
    } catch (e) {
      if (e instanceof ApiClientError && (e.code === "GAME_NOT_FOUND" || e.code === "INVALID_CODE")) {
        setError(e.code)
        setGoneAt((at) => at ?? performance.now())
      }
    }
  }, [api, code, apply])

  useEffect(() => {
    // Every ping of a new move is read at once, never held back: the others see a card go where it was played as soon as they can. Only the poll waits, since a table that was just read has nothing to add
    const read = () => {
      poll.restart()
      void reload()
    }
    const poll = pacedPoll(read)
    polling.current = poll
    void Promise.resolve().then(read)
    // The channel may open, or open again after a cut, once the table was read: what was said in between was said to nobody here
    const stop = subscribeToGame(slug, code, {
      onUpdate: (v) => {
        if (pingMatters(shown.current, v)) read()
      },
      onOpen: () => {
        poll.setOpen(true)
        read()
      },
      onCut: () => poll.setOpen(false),
    })
    // A phone that wakes up, a page that comes back from the browser's cache, a network that is back: the table is read at once, not at the next poll
    let backAt = -Infinity
    const back = () => {
      // Several of these come together when a page comes back
      if (document.hidden || performance.now() - backAt < 1000) return
      backAt = performance.now()
      read()
    }
    const targets = [
      [window, "focus"],
      [window, "pageshow"],
      [window, "online"],
      [document, "visibilitychange"],
    ] as const
    for (const [target, event] of targets) target.addEventListener(event, back)
    return () => {
      stop()
      poll.stop()
      for (const [target, event] of targets) target.removeEventListener(event, back)
    }
  }, [slug, code, reload])

  // After the poll was made, and from what is shown: a rematch that this player began themselves comes with their own answer, not with a read
  const atRest = error !== null || game?.status === "over"
  useEffect(() => polling.current?.setAtRest(atRest), [atRest, slug, code])

  return { game, receivedAt, error, goneAt, apply, reload }
}
