"use client"

import { useEffect, useState } from "react"
import { usePlayHeld } from "../../lib/round-moment"
import { useGame } from "./context"

/** How long after the start screen goes the turn still waits, in milliseconds: the table takes a few frames to say that it opens (`usePlayHeld`), and the turn must not show between the two */
const OPENING_NOTICE_MS = 600

/** Whether the game is behind its start screen, or has just left it */
function useStarting(starting: boolean): boolean {
  const [late, setLate] = useState(starting)
  if (starting && !late) setLate(true)
  useEffect(() => {
    if (starting || !late) return
    const timer = window.setTimeout(() => setLate(false), OPENING_NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [starting, late])
  return starting || late
}

/** Whether nobody may play yet, so that nothing says whose turn it is: the table opens, or puts a round away and deals the next one. The banner and the crown of the players' list read the same one */
export function useTurnHeld(): boolean {
  const { game } = useGame()
  const playHeld = usePlayHeld()
  const starting = useStarting(game.status === "starting")
  return starting || (playHeld && game.status === "playing")
}
