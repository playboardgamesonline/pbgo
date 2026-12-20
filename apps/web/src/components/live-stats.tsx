"use client"

import { useEffect, useState } from "react"
import { FIGURES_PATH, FIGURES_REFRESH_MS, figure, type HubFigures, parseFigures, statsItems } from "@pbgo/core/lib/hub-figures"
import { LiveCount, Stats } from "@pbgo/ui/platform/stats"
import { useHubTexts, useSiteLocale } from "@/lib/i18n/site-locale"

/**
 * The figures of the hub, kept alive: a page brings the figures it was built with, and the browser asks for fresh ones when the page opens and every half minute while it is in view
 * (`GET /api/hub/figures`). A figure that cannot be refreshed stays as it was, and one that the server could not count keeps its last value; the page never makes one up.
 */
function useLiveFigures(initial: HubFigures): HubFigures {
  const [figures, setFigures] = useState(initial)

  useEffect(() => {
    let stopped = false
    const refresh = async () => {
      if (document.visibilityState !== "visible") return
      try {
        const response = await fetch(FIGURES_PATH, { cache: "no-store" })
        if (!response.ok) return
        const next = parseFigures(await response.json())
        if (next && !stopped) setFigures((current) => ({ online: next.online ?? current.online, members: next.members ?? current.members }))
      } catch {
        // Offline, or the server is down: the figures stay as they are
      }
    }
    void refresh()
    const timer = setInterval(refresh, FIGURES_REFRESH_MS)
    const onVisible = () => void refresh()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      stopped = true
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [])

  return figures
}

/**
 * The figures under the title of the home (`Stats`), kept alive (`useLiveFigures`): the players online and the members follow the database, not the last time the page was built.
 */
export function LiveStats({ initial, games, className }: { initial: HubFigures; games: number; className?: string }) {
  const figures = useLiveFigures(initial)
  const t = useHubTexts()
  const locale = useSiteLocale()
  return <Stats className={className} items={statsItems(figures, games, t.figures, locale)} />
}

/**
 * The players online with the green dot, and the members after them (`LiveCount`), kept alive like the figures of the public home: the foot of the play zone of a signed-in member, while no search runs.
 * Nothing while the server cannot count the players online.
 */
export function OnlineCount({ initial, members: withMembers = true, className }: { initial: HubFigures; /** Whether the members follow the players online (the home of a phone has the room for the players alone) */ members?: boolean; className?: string }) {
  const { online, members } = useLiveFigures(initial)
  const words = useHubTexts().figures
  const locale = useSiteLocale()
  if (online === null) return null
  return (
    <LiveCount
      className={className}
      value={figure(online, locale)}
      label={words.online(online)}
      more={members === null || !withMembers ? undefined : { value: figure(members, locale), label: words.members(members) }}
    />
  )
}
