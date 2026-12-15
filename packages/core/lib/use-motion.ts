"use client"

import { useSyncExternalStore } from "react"
import { useBinding } from "./binding-context"
import { resolveMotion, type Motion } from "./motion-preference"

const QUERY = "(prefers-reduced-motion: reduce)"

/** A page that shows both motions side by side (the motion lab of the docs) may say which one the page moves with, over the visitor's own: null follows the visitor */
let forced: boolean | null = null
const listeners = new Set<() => void>()

/** Makes every part of the page that reads `usePrefersReducedMotion` move as if the visitor asked for less motion (true), as if not (false), or as the visitor asks (null). For a page that shows the motion, never for a game */
export function forceReducedMotion(value: boolean | null) {
  forced = value
  for (const listener of listeners) listener()
}

function subscribe(onChange: () => void) {
  const query = window.matchMedia(QUERY)
  query.addEventListener("change", onChange)
  listeners.add(onChange)
  return () => {
    query.removeEventListener("change", onChange)
    listeners.delete(onChange)
  }
}

/** Whether the visitor asks for less motion; false on the server, corrected as soon as the page hydrates */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => forced ?? window.matchMedia(QUERY).matches,
    () => false,
  )
}

/** The one place the in-game UI decides how much it moves: the visitor's preference, then the game's `UI_THEME.motion` */
export function useMotion(): Motion {
  const { UI_THEME } = useBinding()
  return resolveMotion(usePrefersReducedMotion(), UI_THEME?.motion)
}
