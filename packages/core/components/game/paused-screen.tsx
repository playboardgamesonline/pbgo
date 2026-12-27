"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@pbgo/ui/platform/button"
import { Spinner } from "@pbgo/ui/platform/spinner"
import type { PublicGame } from "../../lib/game-types"
import { resumeState } from "../../lib/pause"
import { useText } from "../skin-provider"
import { StartScreen } from "./start-screen"

/**
 * The screen of a game that is paused (`server/pause.ts`), in place of its board: who paused it, which of its players are back (the page of the table open is being back), and three buttons, to go on with the game, to go back to the platform and leave it
 * for later, and to give it up. The game goes on for everybody when one of them presses the first, which is off while too few are back (`resumeState`): in a game of two both have to be there.
 */
export function PausedScreen({ game, onResume, onLater, onGiveUp }: { game: PublicGame; onResume: () => Promise<void>; onLater: () => void; onGiveUp: () => void }) {
  const t = useText()
  const [pending, setPending] = useState(false)
  const seated = game.players.filter((player) => !player.left)
  const state = resumeState(seated.length, game.present.length)
  const by = game.pause?.by ? game.players.find((player) => player.id === game.pause?.by)?.nickname : undefined
  const why = by ? t("pausedBy", { name: by }) : t("pausedDeserted")

  async function resume() {
    setPending(true)
    try {
      await onResume()
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : t("somethingWrong"))
    } finally {
      setPending(false)
    }
  }

  return (
    <StartScreen
      title={t("pausedTitle")}
      subtitle={<span className="ph-mask">{state === "all" ? why : `${why} ${t("pausedWaiting")}`}</span>}
      rowWords={{ ready: t("atTable"), waiting: t("away") }}
      rows={seated.map((player) => ({ id: player.id, name: player.nickname, avatarUrl: player.avatarUrl ?? null, me: player.id === game.meId, ready: game.present.includes(player.id), progress: 0 }))}
    >
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button type="button" variant="destructive" disabled={pending} onClick={onGiveUp}>
          {t("giveUpConfirm")}
        </Button>
        <Button type="button" variant="secondary" disabled={pending} onClick={onLater}>
          {t("resumeLater")}
        </Button>
        <Button type="button" disabled={pending || state === "waiting"} onClick={resume}>
          {pending && <Spinner data-icon="inline-start" />}
          {t(state === "most" ? "resumeWithout" : "resumeGame")}
        </Button>
      </div>
    </StartScreen>
  )
}
