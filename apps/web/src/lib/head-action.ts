"use client"

import { useEffect, useState } from "react"

/** The `id` of the main button of a game's head: Play, or "Notify me when it's live" for a game to come. */
export const HEAD_ACTION = "head-action"

/** How much of the top of the window the bar of the page covers, in px: a button under it is out of sight. */
const BAR = 72

/** Whether the main button of the head has gone up out of sight, under the bar of the page: the bar then has it (a small Play, `GamePhoneBar`). False on the server and until the browser has looked. */
export function useHeadActionGone(): boolean {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    const button = document.getElementById(HEAD_ACTION)
    if (!button) return
    const observer = new IntersectionObserver(([entry]) => entry && setGone(!entry.isIntersecting && entry.boundingClientRect.top < BAR), { rootMargin: `-${BAR}px 0px 0px 0px` })
    observer.observe(button)
    return () => observer.disconnect()
  }, [])
  return gone
}
