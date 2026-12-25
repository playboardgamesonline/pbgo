"use client"

import { useSyncExternalStore } from "react"

// Whether the window of the search is open. The navbar mounts the window once (`SiteSearch`) and several buttons open it: the navbar's own, the row at the top of a member's phone and the field of a page.
// On a phone the window is the whole screen, so it is a step of the browser's history there, and the back gesture closes it.

const PHONE = "(max-width: 47.99rem)"

let open = false
let stepped = false
const listeners = new Set<() => void>()

function set(next: boolean) {
  open = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useSiteSearchOpen = (): boolean => useSyncExternalStore(subscribe, () => open, () => false)

export function openSiteSearch() {
  if (open) return
  stepped = window.matchMedia(PHONE).matches
  if (stepped) window.history.pushState({ siteSearch: true }, "")
  set(true)
}

/** Closes the window: on a phone the step it pushed goes back, and the history's answer closes it (`siteSearchLeft`). */
export function closeSiteSearch() {
  if (!open) return
  if (stepped) window.history.back()
  else set(false)
}

/** The history went back: whatever step it was, the window is not over it any more. */
export function siteSearchLeft() {
  if (!open) return
  stepped = false
  set(false)
}

/** Closes the window for a page that takes its place, and says whether its step of the history is still the current one, for that page to replace. */
export function leaveSiteSearch(): boolean {
  const inStep = stepped
  stepped = false
  set(false)
  return inStep
}

// Whether the field that a page has of its own (the front page's, under its title) is on screen: null on a page with none. The navbar's stands back meanwhile, so that there is one search to see.
let field: boolean | null = null

export const usePageFieldInView = (): boolean | null => useSyncExternalStore(subscribe, () => field, () => null)

export function sayPageField(inView: boolean | null) {
  if (field === inView) return
  field = inView
  listeners.forEach((listener) => listener())
}
