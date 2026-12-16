"use client"

import { type CSSProperties, useEffect, useState } from "react"
import { TURN_QUERY, TURNED_DOCUMENT, turnMove } from "../../lib/phone-turn"
import { useSkin } from "../skin-provider"

/**
 * Whether the game's screen is drawn turned (`lib/phone-turn`): a game that phones may play, on a phone held upright. While it is, the document carries the mark that the table's pointer and the size of its window read, and a
 * `resize` is sent when it changes, so that what measured the window measures it again the way the screen now stands.
 */
export function usePhoneTurn(): boolean {
  const { desktopOnly } = useSkin()
  const [upright, setUpright] = useState(false)
  useEffect(() => {
    const query = matchMedia(TURN_QUERY)
    const read = () => setUpright(query.matches)
    read()
    query.addEventListener("change", read)
    return () => query.removeEventListener("change", read)
  }, [])
  const turned = upright && !desktopOnly
  useEffect(() => {
    if (!turned) return
    const root = document.documentElement
    root.setAttribute(TURNED_DOCUMENT, "")
    window.dispatchEvent(new Event("resize"))
    return () => {
      root.removeAttribute(TURNED_DOCUMENT)
      window.dispatchEvent(new Event("resize"))
    }
  }, [turned])
  return turned
}

/** The style of the game's `<main>` while it is turned: as wide as the window is tall and as tall as it is wide, a quarter turn clockwise round its top left, then slid back into the window */
export const TURNED_STYLE: CSSProperties = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100dvh",
  height: "100dvw",
  transformOrigin: "top left",
  transform: "translateX(100dvw) rotate(90deg)",
}

/** A slide of the finger on the page, in the frame of the screen that `element` is drawn in (turned or not) */
export function turnedDelta(dx: number, dy: number, element: Element): { dx: number; dy: number } {
  return turnMove(dx, dy, !!element.closest("[data-turned]"))
}
