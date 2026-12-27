"use client"

import { useState } from "react"
import { createApi } from "@pbgo/core/lib/api"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { directionOf, type SiteLocale } from "@/lib/i18n/locales"
import { RESUME_TEXTS } from "@/lib/i18n/resume"
import { messageOf } from "@/lib/table-door"

/** Asks a player to confirm that they give up a game that is not finished, from the hub, then leaves it (the game's own leave route: the others may go on, and the game is written down as not finished when nobody is left). It says what went wrong and stays open when it could not. */
export function GiveUpDialog({ game, code, locale, onClose, onDone }: { game: string; code: string; locale: SiteLocale; onClose: () => void; onDone: () => void }) {
  const t = RESUME_TEXTS[locale]
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function giveUp() {
    setPending(true)
    setError(null)
    try {
      await createApi(game).leave(code)
      onDone()
    } catch (failure) {
      setError(messageOf(failure))
      setPending(false)
    }
  }

  return (
    <Dialog open onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent lang={locale} dir={directionOf(locale)} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.confirmTitle}</DialogTitle>
          <DialogDescription>{t.confirmText}</DialogDescription>
        </DialogHeader>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" disabled={pending} onClick={onClose}>
            {t.keep}
          </Button>
          <Button type="button" variant="destructive" disabled={pending} onClick={giveUp}>
            {pending && <Spinner data-icon="inline-start" />}
            {t.giveUp}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
