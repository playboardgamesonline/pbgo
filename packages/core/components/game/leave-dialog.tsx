"use client"

import { useState } from "react"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Spinner } from "@pbgo/ui/platform/spinner"
import type { UiTextKey } from "@pbgo/studio-kit/constants"
import { useText } from "../skin-provider"

/** What the window asks about. What the player leaves: a game in progress, or a table in its ready check (a table that has begun can be left from nowhere else; a lobby is left from the platform's page, and a game that is over has nothing to leave), a game that is paused, the game that they ask to start again, or the removal of another player from a table in its ready check, by its host. */
export type LeavePhase = "starting" | "playing" | "paused" | "removing" | "restarting"

const WORDS = {
  playing: { title: "leaveGameTitle", description: "leaveGameText", confirm: "leaveGameConfirm" },
  paused: { title: "giveUpTitle", description: "giveUpText", confirm: "giveUpConfirm" },
  starting: { title: "leaveTableTitle", description: "leaveTableText", confirm: "leaveTableConfirm" },
  restarting: { title: "restartTitle", description: "restartText", confirm: "restartConfirm" },
  removing: { title: "kickTitle", description: "kickText", confirm: "kickConfirm" },
} as const satisfies Record<LeavePhase, Record<"title" | "description" | "confirm", UiTextKey>>

/**
 * The window that asks a player to confirm that they leave their table, from the "Leave" row of the menu of the game (PLT-120) or the "Cancel" of the start screen, and the host that they remove a player (`name`) from the start screen. Leaving a game in progress cannot be undone, so it is asked; `onConfirm` does it (the leave route) and throws when
 * it fails, which the window says and stays open for. When it works the window stays as it is, busy, until the page is gone: the page that asked takes the player away.
 */
export function LeaveDialog({ open, phase, name = "", onOpenChange, onConfirm }: { open: boolean; phase: LeavePhase; name?: string; onOpenChange: (open: boolean) => void; onConfirm: () => Promise<void> }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const t = useText()
  const keys = WORDS[phase]
  const words = { title: t(keys.title, { name }), description: t(keys.description), confirm: t(keys.confirm) }

  function toggle(next: boolean) {
    if (pending) return
    setError(null)
    onOpenChange(next)
  }

  async function confirm() {
    setPending(true)
    setError(null)
    try {
      await onConfirm()
    } catch (failure) {
      setPending(false)
      setError(failure instanceof Error && failure.message ? failure.message : t("somethingWrong"))
    }
  }

  return (
    <Dialog open={open} onOpenChange={toggle}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className={name ? "ph-mask" : undefined}>{words.title}</DialogTitle>
          <DialogDescription>{words.description}</DialogDescription>
        </DialogHeader>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" disabled={pending} onClick={() => toggle(false)}>
            {t(phase === "removing" || phase === "restarting" ? "cancel" : "stay")}
          </Button>
          <Button type="button" variant={phase === "restarting" ? "default" : "destructive"} disabled={pending} onClick={confirm}>
            {pending && <Spinner data-icon="inline-start" />}
            {words.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
