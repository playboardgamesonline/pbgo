"use client"

import { useState, useSyncExternalStore } from "react"
import { describeDevice, deviceLabel } from "@pbgo/accounts"
import { signOutOtherDevices } from "@pbgo/accounts/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@pbgo/ui/platform/item"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { toast } from "@pbgo/ui/platform/sonner"
import { changing, failureOf } from "@/lib/settings-change"
import { ACCOUNT_SETTINGS_TEXTS } from "@/lib/i18n/account-settings"
import { useSiteLocale } from "@/lib/i18n/site-locale"

// The user agent is the browser's: the server does not know it, and nothing here asks it to render the same on both sides, so the first paint (the server's and the browser's first) says "this browser" and the name comes right after
const subscribeToNothing = () => () => {}
const readUserAgent = () => navigator.userAgent
const readNoUserAgent = () => ""

/**
 * The Logged-in devices row of the settings: the device the member is on, named as far as its browser says (`describeDevice`: "Chrome on macOS"), and a button that signs them out of all the others (`signOutOtherDevices`: Supabase Auth ends their
 * other sessions, which stop at their next renewal, an hour at most). A list of every session, with where and when, needs the sessions of the project's Auth, which the browser cannot read: it waits for a function of the database (`docs/accounts.md`).
 */
export function DevicesRow({ demo }: { demo: boolean }) {
  const a = ACCOUNT_SETTINGS_TEXTS[useSiteLocale()]
  const userAgent = useSyncExternalStore(subscribeToNothing, readUserAgent, readNoUserAgent)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function signOutOthers() {
    setPending(true)
    setError(null)
    const outcome = await changing(demo, signOutOtherDevices, { account: "other_devices_signed_out" })
    setPending(false)
    const failure = failureOf(outcome)
    if (failure) setError(failure)
    else toast.success(a.devices.done)
  }

  return (
    <>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Item>
        <ItemContent>
          <ItemTitle>{a.devices.title}</ItemTitle>
          <ItemDescription>{a.devices.thisDevice(userAgent ? deviceLabel(describeDevice(userAgent)) : a.devices.thisBrowser)}</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button variant="outline" disabled={pending} onClick={signOutOthers}>
            {pending && <Spinner />}
            {a.devices.signOutOthers}
          </Button>
        </ItemActions>
      </Item>
    </>
  )
}
