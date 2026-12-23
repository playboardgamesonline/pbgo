"use client"

import { forceReducedMotion } from "@pbgo/core/lib/use-motion"
import { useEffect, useState } from "react"
import type { Ambience } from "../ambience/settings"
import { MOTION_CLOCK } from "../motion/motion"
import type { TableCelebration } from "../transitions/moments"
import type { GroundName } from "./ground"
import { TRANSITIONS } from "../transitions/settings"

/** What a lab of the docs sets on the board it shows in a frame. What it leaves out is the game's own */
export type FramedTable = {
  /** The ambience to draw, null for none */
  ambience?: Ambience | null
  /** What the table is set on instead of the cloth of the game, null for the cloth */
  ground?: GroundName | null
  /** What falls at the end of the game */
  celebration?: TableCelebration
  /** The settings of the transitions */
  transitions?: typeof TRANSITIONS
  /** The clock of the motion: 1, or less for slow motion */
  speed?: number
  /** Whether to move as for a visitor who asks for less motion */
  still?: boolean
}

/** What a lab says to the board it frames */
export type FramedMessage = { type: "pbgo:table"; table: FramedTable }

/** What a board says to the page that frames it once its table is there: it can be told */
export const FRAMED_READY = "pbgo:table-ready"

/** The settings that every table of the page reads as it plays (`TRANSITIONS`, the clock of the motion) set to the lab's */
function applySettings({ transitions, speed, still }: FramedTable): void {
  if (transitions) for (const key of Object.keys(TRANSITIONS) as (keyof typeof TRANSITIONS)[]) Object.assign(TRANSITIONS[key], transitions[key])
  if (typeof speed === "number") MOTION_CLOCK.scale = speed
  forceReducedMotion(still ? true : null)
}

/**
 * What the lab that frames this table last set on it: a lab tunes the kit on the real boards of the games. Only a page of the same site that frames the board is heard, so a game that is played, in a window of its own, listens to nobody
 */
export function useFramedTable(): FramedTable {
  const [told, setTold] = useState<FramedTable>({})
  useEffect(() => {
    if (window.parent === window) return
    const hear = (event: MessageEvent<Partial<FramedMessage> | null>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.type !== "pbgo:table" || !event.data.table) return
      applySettings(event.data.table)
      setTold(event.data.table)
    }
    window.addEventListener("message", hear)
    window.parent.postMessage({ type: FRAMED_READY }, window.location.origin)
    return () => window.removeEventListener("message", hear)
  }, [])
  return told
}
