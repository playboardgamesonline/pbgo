"use client"

import { forceReducedMotion } from "@pbgo/core/lib/use-motion"
import { useEffect, useState } from "react"
import type { Ambience } from "./settings"

/** What the ambience lab says to the board it shows in a frame: the ambience to draw (null: none), and whether to move as for a visitor who asks for less motion */
export type AmbienceMessage = { type: "pbgo:ambience"; ambience: Ambience | null; still: boolean }

/** What a board says to the page that frames it once its table is there: it can be told its ambience */
export const AMBIENCE_READY = "pbgo:ambience-ready"

/**
 * The ambience of a table shown in a frame of the ambience lab, which tunes it on the game's real board: what the lab last sent, or the game's `own`. Only a page of the same site that frames the board is heard, so a game that is played, in a window of its own, listens to nobody
 */
export function useFramedAmbience(own: Ambience | undefined): Ambience | undefined {
  const [told, setTold] = useState<{ ambience: Ambience | null } | null>(null)
  useEffect(() => {
    if (window.parent === window) return
    const hear = (event: MessageEvent<Partial<AmbienceMessage> | null>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.type !== "pbgo:ambience") return
      setTold({ ambience: event.data.ambience ?? null })
      forceReducedMotion(event.data.still ? true : null)
    }
    window.addEventListener("message", hear)
    window.parent.postMessage({ type: AMBIENCE_READY }, window.location.origin)
    return () => window.removeEventListener("message", hear)
  }, [])
  return told ? (told.ambience ?? undefined) : own
}
