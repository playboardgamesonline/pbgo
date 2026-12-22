"use client"

import { useEffect, useId, useState } from "react"
import { consentIn, NEWSLETTER_CONSENTS } from "@pbgo/core/lib/consents"
import { trackClient } from "@pbgo/analytics/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@pbgo/ui/platform/item"
import { Label } from "@pbgo/ui/platform/label"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { Switch } from "@pbgo/ui/platform/switch"
import { readNewsletter, setNewsletter } from "@/lib/newsletter"
import { SETTINGS_TEXTS } from "@/lib/i18n/settings"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/**
 * The newsletter's row of the Notifications settings, in the group "By e-mail": the words the member agrees to (`NEWSLETTER_CONSENTS`) and a switch, off unless they turned it on (here, or with the box of the sign-up). Read and written in the
 * browser (`/api/hub/newsletter`); the new choice shows at once and goes back, with a sentence, if it could not be kept. The demo account's choice is kept nowhere.
 */
export function NewsletterRow({ demo }: { demo: boolean }) {
  const id = useId()
  const [on, setOn] = useState<boolean | null>(demo ? false : null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const locale = useSiteLocale()
  const t = SETTINGS_TEXTS[locale]

  useEffect(() => {
    if (demo) return
    readNewsletter().then(
      (state) => setOn(state.on),
      (failure: Error) => {
        setOn(false)
        setError(failure.message)
      },
    )
  }, [demo])

  async function choose(next: boolean) {
    const previous = Boolean(on)
    setOn(next)
    setError(null)
    if (demo) return
    setPending(true)
    try {
      await setNewsletter(next, locale)
      trackClient("newsletter_set", { on: next })
    } catch (failure) {
      setOn(previous)
      setError(failure instanceof Error ? failure.message : t.changeFailed)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <Item>
        <ItemContent>
          <ItemTitle>
            <Label htmlFor={id}>{t.newsletter}</Label>
          </ItemTitle>
          <ItemDescription>{consentIn(NEWSLETTER_CONSENTS, locale)}</ItemDescription>
        </ItemContent>
        <ItemActions>
          {(pending || on === null) && <Spinner />}
          <Switch id={id} checked={Boolean(on)} onCheckedChange={choose} disabled={pending || on === null} />
        </ItemActions>
      </Item>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </>
  )
}
