"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ApiClientError } from "./api"
import { useApi, useGameSlug } from "./binding-context"
import type { PublicGame } from "./game-types"
import { pacedPoll, type PacedPoll } from "./paced-poll"
import { subscribeToGame } from "./realtime"
import { isBehind, pingMatters, sameTable } from "./table-sync"

/** How long a ping waits for the read on its way before it asks for its own, in milliseconds */
const SLOW_READ_MS = 2_000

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
    let stopped = false
    // How many reads are on their way, and the newest version a ping said while they were
    let reading = 0
    let said = -Infinity
    let readAt = -Infinity
    const read = async () => {
      poll.restart()
      reading++
      readAt = performance.now()
      await reload()
      reading--
      if (stopped || reading > 0 || said === -Infinity) return
      const version = said
      said = -Infinity
      if (pingMatters(shown.current, version)) void read()
    }
    const poll = pacedPoll(() => void read())
    polling.current = poll
    void Promise.resolve().then(read)
    // The channel may open, or open again after a cut, once the table was read: what was said in between was said to nobody here
    const stop = subscribeToGame(slug, code, {
      onUpdate: (v) => {
        // Several moves at once (every player bids together) are one read more, not one each: the answer on its way may hold them already. One that takes too long is not waited for
        if (reading > 0 && performance.now() - readAt < SLOW_READ_MS) said = Math.max(said, v)
        else if (pingMatters(shown.current, v)) void read()
      },
      onOpen: () => {
        poll.setOpen(true)
        void read()
      },
      onCut: () => poll.setOpen(false),
    })
    // A phone that wakes up, a page that comes back from the browser's cache, a network that is back: the table is read at once, not at the next poll
    let backAt = -Infinity
    const back = () => {
      // Several of these come together when a page comes back
      if (document.hidden || performance.now() - backAt < 1000) return
      backAt = performance.now()
      void read()
    }
    const targets = [
      [window, "focus"],
      [window, "pageshow"],
      [window, "online"],
      [document, "visibilitychange"],
    ] as const
    for (const [target, event] of targets) target.addEventListener(event, back)
    return () => {
      stopped = true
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
