"use client"

import { useEffect, useState } from "react"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@pbgo/ui/platform/item"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { trackClient } from "@pbgo/analytics/client"
import { readGameAlerts, setGameAlert, type GameAlertRow } from "@/lib/game-alerts"
import { SETTINGS_TEXTS } from "@/lib/i18n/settings"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/**
 * The games the member asked to be e-mailed about when they go live (the "Notify me when it's live" button of a game to come), in the Notifications section of the settings: one row each, with the day it was asked and a button that takes it
 * back. With none, a line says where to ask for one. Read in the browser (`GET /api/hub/game-alerts`), so that the page stays as fast as the other sections; the demo account has none.
 */
export function GameAlertsList() {
  const [alerts, setAlerts] = useState<GameAlertRow[] | null>(null)
  const t = SETTINGS_TEXTS[useSiteLocale()]
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)

  useEffect(() => {
    readGameAlerts().then(setAlerts, (failure: Error) => {
      setAlerts([])
      setError(failure.message)
    })
  }, [])

  async function remove(game: string) {
    setRemoving(game)
    setError(null)
    try {
      await setGameAlert(game, false, "settings")
      trackClient("game_alert_set", { game, on: false })
      setAlerts((current) => (current ?? []).filter((alert) => alert.game !== game))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t.changeFailed)
    } finally {
      setRemoving(null)
    }
  }

  if (alerts === null)
    return (
      <Item>
        <ItemContent>
          <ItemTitle>{t.gamesAsked}</ItemTitle>
        </ItemContent>
        <ItemActions>
          <Spinner />
        </ItemActions>
      </Item>
    )

  return (
    <>
      {alerts.length === 0 ? (
        <Item>
          <ItemContent>
            <ItemTitle>{t.gamesAsked}</ItemTitle>
            <ItemDescription>{t.gamesAskedHelp}</ItemDescription>
          </ItemContent>
        </Item>
      ) : (
        alerts.map((alert) => (
          <Item key={alert.game}>
            <ItemContent>
              <ItemTitle>{alert.name}</ItemTitle>
              <ItemDescription>One e-mail when it is live. Asked on {dayOf(alert.since)}.</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button variant="outline" size="sm" disabled={removing === alert.game} onClick={() => void remove(alert.game)}>
                {removing === alert.game && <Spinner data-icon="inline-start" />}
                {t.remove}
              </Button>
            </ItemActions>
          </Item>
        ))
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </>
  )
}

/** The day of a request, as the platform writes a date (in English, like the rest of the hub), without the time. */
const dayOf = (iso: string) => new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso))
