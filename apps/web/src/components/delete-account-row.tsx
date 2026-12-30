"use client"

import { useState } from "react"
import { HoverLink as Link } from "@/components/hover-link"
import { REOPEN_PATH, hasMailbox, maskEmail } from "@pbgo/accounts"
import { ACCOUNT_DELETION_GRACE_DAYS } from "@pbgo/core/lib/retention"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@pbgo/ui/platform/item"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { AddEmailDialog } from "@/components/add-email-dialog"
import { leaveTo, postDeletion } from "@/lib/account-deletion"
import { CONTACT } from "@/site"
import { ACCOUNT_SETTINGS_TEXTS } from "@/lib/i18n/account-settings"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/**
 * The Delete account row of the settings (PLT-36). A red button opens a window that says what deleting means, and its button deletes the account (`POST /api/hub/account/deletion`, intent `close`): the account is closed at once, the member is signed
 * out everywhere, and an e-mail holds the link that reopens it for `ACCOUNT_DELETION_GRACE_DAYS` days, then it is deleted for good (`docs/accounts.md`, "Deleting an account"). The window already says all of that before the button is pressed, so once it
 * worked nothing more is said: the page is left for the home at once (a whole page load: the member is signed out, and the page they were on is not theirs any more).
 * An account without an address that mail can reach (`hasMailbox`) cannot be closed from here, since it would have no way back. One that came from a provider with no e-mail address (Steam) is offered to add an address and a password
 * first (`AddEmailDialog`, the same window as the E-mail row's: docs/accounts.md, "Adding an address"), after which this row works as for anybody; any other is offered to write to us, and so is anybody on a site where no e-mail can
 * leave (`available` is false: production with no key for the mail provider). The demo account of development is in no database: nothing is closed and no e-mail leaves, and its button goes to the page its link would open.
 */
export function DeleteAccountRow({ email, demo, available }: { email: string | null; demo: boolean; available: boolean }) {
  const a = ACCOUNT_SETTINGS_TEXTS[useSiteLocale()]
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const reachable = hasMailbox(email)

  function toggle(next: boolean) {
    if (pending) return
    setOpen(next)
    if (next) setError(null)
  }

  async function close() {
    if (!reachable) return
    setPending(true)
    setError(null)
    if (demo) {
      leaveTo(`${REOPEN_PATH}?u=demo&t=demo`)
      return
    }
    const result = await postDeletion({ intent: "close" })
    if (!result.ok) {
      setPending(false)
      setError(result.message)
      return
    }
    // The account is closed and the route took the cookies of this browser off: the window stays as it is, busy, until the page is gone
    leaveTo("/")
  }

  const writeToUs = (
    <Button asChild variant="default">
      <a href={`mailto:${CONTACT}?subject=${encodeURIComponent(a.deletion.mailSubject)}`}>{a.deletion.writeToUs}</a>
    </Button>
  )

  return (
    <>
      <Item className="border-destructive/30">
        <ItemContent>
          <ItemTitle>{a.deletion.title}</ItemTitle>
          <ItemDescription className="line-clamp-none">{a.deletion.help(ACCOUNT_DELETION_GRACE_DAYS)}</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button variant="destructive" onClick={() => toggle(true)}>
            {a.deletion.button}
          </Button>
        </ItemActions>
      </Item>
      <Dialog open={open} onOpenChange={toggle}>
        <DialogContent>
          {!reachable || !available ? (
            <>
              <DialogHeader>
                <DialogTitle>{a.deletion.title}</DialogTitle>
                <DialogDescription>
                  {email === null
                    ? a.deletion.noEmail
                    : !reachable
                      ? a.deletion.noMail
                      : a.deletion.unavailable}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => toggle(false)}>
                  {a.cancel}
                </Button>
                {email === null && available ? (
                  <Button
                    type="button"
                    onClick={() => {
                      toggle(false)
                      setAdding(true)
                    }}
                  >
                    {a.deletion.addEmail}
                  </Button>
                ) : (
                  writeToUs
                )}
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{a.deletion.title}</DialogTitle>
                <DialogDescription>
                  {a.deletion.closed(ACCOUNT_DELETION_GRACE_DAYS)[0]}
                  <span className="text-foreground">{maskEmail(email)}</span>
                  {a.deletion.closed(ACCOUNT_DELETION_GRACE_DAYS)[1]}
                </DialogDescription>
              </DialogHeader>
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <ul className="grid list-disc gap-1.5 pl-5 text-sm text-muted-foreground">
                <li>{a.deletion.after(ACCOUNT_DELETION_GRACE_DAYS)}</li>
                <li>{a.deletion.gamesStay}</li>
                <li>{a.deletion.newAccount}</li>
              </ul>
              <p className="text-sm text-muted-foreground">
                {a.deletion.policy[0]}
                <Link href="/privacy" className="text-foreground underline underline-offset-4">
                  {a.deletion.policy[1]}
                </Link>
                {a.deletion.policy[2]}
              </p>
              <DialogFooter>
                <Button type="button" variant="ghost" disabled={pending} onClick={() => toggle(false)}>
                  {a.cancel}
                </Button>
                <Button type="button" variant="destructive" disabled={pending} onClick={close}>
                  {pending && <Spinner data-icon="inline-start" />}
                  {a.deletion.confirm}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      {email === null && <AddEmailDialog open={adding} onOpenChange={setAdding} demo={demo} />}
    </>
  )
}
