"use client"

import { useEffect } from "react"
import { Button } from "@pbgo/ui/platform/button"
import { useText } from "../skin-provider"
import { StartScreen } from "./start-screen"

/**
 * In place of the board when the browser gives it no 3D (`useGraphics`): what the player can do about it, a button that opens the page again, and one to leave the table. It is reported once each time it comes up, so that the gamemaster's health
 * page counts the players it stops.
 */
export function NoGraphics({ onLeave }: { onLeave: () => void }) {
  const t = useText()
  useEffect(() => {
    window.reportError?.(new Error("No 3D: the browser gives the board no WebGL context"))
  }, [])
  return (
    <div className="fixed inset-0 z-[45]">
      <StartScreen title={t("noGraphicsTitle")} subtitle={t("noGraphicsText")}>
        <div className="flex flex-col items-center gap-2 short:flex-row">
          <Button size="xl" className="min-w-64" onClick={() => window.location.reload()}>
            {t("noGraphicsRetry")}
          </Button>
          <Button size="lg" variant="ghost" onClick={onLeave}>
            {t("leave")}
          </Button>
        </div>
      </StartScreen>
    </div>
  )
}
