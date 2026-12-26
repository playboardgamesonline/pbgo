"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { tablesProbe } from "@/lib/tables-probe"

// Asks the server to draw the page again when the public tables changed, while it is in view, and when the visitor comes back to it: they come and go as hosts open them and people sit down, and a page that was drawn a minute ago would offer a table that is
// full (PLT-21). It looks at the list of the tables, an answer that the edge keeps for everybody (`tablesProbe`), and only a list that changed has the page drawn (`router.refresh`), which is a whole render on the server; what is on the screen keeps its state
// (the table that is picked, a dialog that is open). A tab in the background asks for nothing. Nothing is drawn: it renders no element.

/** How often a page in view looks at the tables again, in milliseconds. */
const EVERY_MS = 20_000

export function LiveRefresh({ everyMs = EVERY_MS }: { everyMs?: number }) {
  const router = useRouter()
  useEffect(() => {
    let stopped = false
    const probe = tablesProbe()
    const look = async () => {
      if (document.visibilityState !== "visible") return
      if ((await probe()) && !stopped) router.refresh()
    }
    const back = () => {
      if (document.visibilityState === "visible") router.refresh()
    }
    void look()
    const timer = setInterval(() => void look(), everyMs)
    document.addEventListener("visibilitychange", back)
    return () => {
      stopped = true
      clearInterval(timer)
      document.removeEventListener("visibilitychange", back)
    }
  }, [router, everyMs])
  return null
}
