"use client"

import { useState } from "react"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Spinner } from "@pbgo/ui/platform/spinner"
import type { Departed } from "../../lib/departure"
import { nameList } from "../../lib/words"
import { useText, useWords } from "../skin-provider"

export type DepartureChoice = "continue" | "restart" | "find" | "leave"

/**
 * The window that asks the players who stay what they do when somebody goes from the game (`departedOf`): go on, start again without who went, or leave. A player who is alone is offered another table of the game in place of a new one, and
 * the game that nobody else plays any more stops: that window closes by one of its buttons only. `onChoose` does what was picked and throws when it fails, which the window says and stays open for.
 */
export function DepartureDialog({ departed, names, onChoose }: { departed: Departed; names: readonly string[]; onChoose: (choice: DepartureChoice) => Promise<void> }) {
  const [pending, setPending] = useState<DepartureChoice | null>(null)
  const [error, setError] = useState<string | null>(null)
  const t = useText()
  const words = useWords()
  const { kind, alone, restart } = departed
  const over = kind === "left" && alone
  const list = nameList([...names], words)
  const title = kind === "absent" ? t("absentTitle", { names: list }) : t(names.length === 1 ? "leftTableOne" : "leftTableMany", { names: list })
  const text = over ? t("departedOver") : alone ? t("departedAlone") : t("departedText")

  async function choose(choice: DepartureChoice) {
    if (pending) return
    setPending(choice)
    setError(null)
    try {
      await onChoose(choice)
    } catch (failure) {
      setPending(null)
      setError(failure instanceof Error && failure.message ? failure.message : t("somethingWrong"))
    }
  }

  const button = (choice: DepartureChoice, label: string, variant: "default" | "outline" | "ghost") => (
    <Button type="button" variant={variant} disabled={pending !== null} onClick={() => void choose(choice)}>
      {pending === choice && <Spinner data-icon="inline-start" />}
      {label}
    </Button>
  )

  return (
    <Dialog open onOpenChange={(open) => !open && !over && void choose("continue")}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!over}>
        <DialogHeader>
          <DialogTitle className="ph-mask">{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <DialogFooter className="flex-wrap">
          {button("leave", t("leaveGameConfirm"), "ghost")}
          {alone && button("find", t("findPlayer"), over ? "default" : "outline")}
          {restart && button("restart", t("restartWithout"), "outline")}
          {!over && button("continue", t(alone ? "waitPlayer" : "restartDecline"), "default")}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
