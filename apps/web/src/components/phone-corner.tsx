"use client"

import { useEffect, useSyncExternalStore } from "react"

/*
 * What a page puts at the top right of a member's phone (the flag `web-app-install`), in the row of their picture (`SiteSocial`), in place of what their friends are doing and of the offer to install the web app: the member's level on the career. The row is the
 * hub layout's and the words are the page's, so the page offers them while it is mounted, as a page offers its search (`PhoneSearch`).
 */

let corner: string | null = null
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const setCorner = (next: string | null) => {
  corner = next
  listeners.forEach((listener) => listener())
}

/** The words the page offers for the top right of the row, or none. */
export function usePhoneCorner(): string | null {
  return useSyncExternalStore(subscribe, () => corner, () => null)
}

/** Offers `text` for the top right of the row while the page is mounted. It draws nothing itself. */
export function PhoneCorner({ text }: { text: string }) {
  useEffect(() => {
    setCorner(text)
    return () => setCorner(null)
  }, [text])
  return null
}
