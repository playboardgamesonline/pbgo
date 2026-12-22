import { useSyncExternalStore } from "react"
import { AIDS_STORAGE_KEY, aidsFromStorage, isAidDrawn, isAidOn, withAid, type AidsOff } from "./aids"

/**
 * The aids that the player of this device switched off, as the pages read them now: a plain store kept in `localStorage` (`AIDS_STORAGE_KEY`), since a board draws in a canvas that the context of the page does not reach, like the
 * hints and the prompts. A guest's choices live here only; a member's are their account's (`pbgo_aids_off`), copied here when the game's screen reads the account (`useAidsSync`) and written to both when they change one (`setAid`).
 * Another tab of the same device follows a change at once (the `storage` event).
 */
let current: AidsOff | null = null
const listeners = new Set<() => void>()
const EMPTY: AidsOff = []

/** Where a change is kept besides the device: the account of the member who is signed in, set by `useAidsSync`; none for a guest. */
let keeper: ((off: AidsOff) => void) | null = null

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage
  } catch {
    return null
  }
}

function read(): AidsOff {
  if (current === null) current = aidsFromStorage(storage()?.getItem(AIDS_STORAGE_KEY) ?? null)
  return current
}

function notify() {
  for (const listener of listeners) listener()
}

function onStorage(event: StorageEvent) {
  if (event.key !== AIDS_STORAGE_KEY) return
  current = aidsFromStorage(event.newValue)
  notify()
}

const subscribe = (listener: () => void) => {
  if (listeners.size === 0 && typeof window !== "undefined") window.addEventListener("storage", onStorage)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && typeof window !== "undefined") window.removeEventListener("storage", onStorage)
  }
}

/** Every aid this device has switched off. The server renders with none switched off, so a board's first paint is the same everywhere. */
export function useAidsOff(): AidsOff {
  return useSyncExternalStore(subscribe, read, () => EMPTY)
}

/** Whether an aid is on for this player: on until they switch it off, in every game that has it, and never while the kit draws it nowhere (`PAUSED_AIDS`). A board asks it of its game's own aids (`useAid("clue-notes")`); the kit asks it of its own (`card-powers`). */
export function useAid(aid: string): boolean {
  const on = isAidOn(useAidsOff(), aid)
  return on && isAidDrawn(aid)
}

/** The aids this device keeps, now (outside React). */
export const aidsOffNow = (): AidsOff => read()

/** Puts a whole set of choices on this device (the account's, read by the sync or written by the settings), and tells the pages. */
export function writeDeviceAids(off: AidsOff): void {
  current = off
  try {
    storage()?.setItem(AIDS_STORAGE_KEY, JSON.stringify(off))
  } catch {
    // a storage that is full or refused: the choice holds for this page
  }
  notify()
}

/** Switches an aid on or off for this player, in every game that has it: on the device at once, and on their account when a member is signed in. */
export function setAid(aid: string, on: boolean): void {
  const next = withAid(read(), aid, on)
  writeDeviceAids(next)
  keeper?.(next)
}

/** Says where a change is kept besides the device: the account of a member (`useAidsSync`), or nowhere (`null`, a guest). */
export function keepAidsWith(save: ((off: AidsOff) => void) | null): void {
  keeper = save
}
