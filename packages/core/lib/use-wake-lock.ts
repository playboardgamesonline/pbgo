"use client"

import { useEffect } from "react"

/**
 * Keeps the screen of a phone on while `on`: between two turns nobody touches it, and a phone that goes to sleep takes its player off the table. The browser lets the lock go when the page is hidden, so it is asked again when the page is back; one
 * that has no such lock, or refuses it (a battery that runs low), leaves the screen as it is.
 */
export function useWakeLock(on: boolean): void {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return
    let lock: WakeLockSentinel | null = null
    let stopped = false
    const ask = async () => {
      if (document.visibilityState !== "visible" || (lock && !lock.released)) return
      try {
        const got = await navigator.wakeLock.request("screen")
        if (stopped) await got.release()
        else lock = got
      } catch {
        // Refused: the screen goes on sleeping as it does
      }
    }
    const back = () => void ask()
    void ask()
    document.addEventListener("visibilitychange", back)
    return () => {
      stopped = true
      document.removeEventListener("visibilitychange", back)
      void lock?.release().catch(() => {})
    }
  }, [on])
}
