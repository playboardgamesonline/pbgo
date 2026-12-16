"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Notification01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { trackClient } from "@pbgo/analytics/client"
import { GAME_ALERT_CONSENT, GUEST_GAME_ALERT_CONSENT } from "@pbgo/core/lib/game-alerts"
import { Button } from "@pbgo/ui/platform/button"
import { Input } from "@pbgo/ui/platform/input"
import { readGameAlerts, setGameAlert, setGuestGameAlert } from "@/lib/game-alerts"
import { useGamePageTexts } from "@/lib/i18n/site-locale"

/**
 * The button of a game that is not live, at the foot of the space that opens a table: it asks for the game. Every press counts the game as wanted (`game_wanted`: which games to add first). A signed-in member asks to be e-mailed the day it is
 * live ("Notify me when it's live", `POST /api/hub/game-alerts`), with the words they agree to under it (`GAME_ALERT_CONSENT`, kept with the request), and a second press takes it back; the button reads first whether they asked already. A guest has
 * no address yet: the press says it was heard, then a field takes an address for the e-mail (`POST /api/hub/game-alerts/guest`: Loops e-mails it a link to confirm it first, `GUEST_GAME_ALERT_CONSENT`), or a link offers to sign in.
 * "Coming soon" stays under the label.
 */
export function ComingSoonAsk({ slug, signedIn }: { slug: string; signedIn: boolean }) {
  const pathname = usePathname()
  // A member: whether they asked for this game (null while it is read). A guest: whether they pressed it on this page
  const [on, setOn] = useState<boolean | null>(signedIn ? null : false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // A guest's address, and whether Loops took it
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)
  const t = useGamePageTexts()

  useEffect(() => {
    if (!signedIn) return
    readGameAlerts().then(
      (alerts) => setOn(alerts.some((alert) => alert.game === slug)),
      () => setOn(false),
    )
  }, [signedIn, slug])

  async function press() {
    if (!signedIn) {
      trackClient("game_wanted", { game: slug })
      setOn(true)
      return
    }
    const next = !on
    setPending(true)
    setError(null)
    try {
      await setGameAlert(slug, next, "game-page")
      if (next) trackClient("game_wanted", { game: slug })
      trackClient("game_alert_set", { game: slug, on: next })
      setOn(next)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "This could not be changed. Try again.")
    } finally {
      setPending(false)
    }
  }

  async function sendGuest(event: React.FormEvent) {
    event.preventDefault()
    if (pending || !email.trim()) return
    setPending(true)
    setError(null)
    try {
      await setGuestGameAlert(slug, email.trim())
      trackClient("game_alert_set", { game: slug, on: true })
      setSent(true)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "This could not be sent. Try again.")
    } finally {
      setPending(false)
    }
  }

  const label = signedIn ? (on ? t.willEmail : t.notifyLive) : on ? t.thanks : t.wantToPlay
  return (
    <div className="flex w-full flex-col gap-3">
      <Button
        size="xl"
        variant={signedIn && on ? "outline" : "default"}
        className="w-full flex-col gap-0 disabled:opacity-100"
        disabled={on === null || pending || (!signedIn && on)}
        aria-pressed={signedIn ? Boolean(on) : undefined}
        onClick={() => void press()}
      >
        <span aria-live="polite" className="flex items-center gap-2 leading-5">
          {signedIn && <HugeiconsIcon icon={on ? Tick02Icon : Notification01Icon} strokeWidth={2} aria-hidden="true" />}
          {label}
        </span>
        <span className="text-xs leading-4 opacity-70">{signedIn && on ? t.soonStop : t.comingSoon}</span>
      </Button>
      {signedIn && !on && on !== null && <p className="text-center text-xs text-muted-foreground">{GAME_ALERT_CONSENT}</p>}
      {!signedIn && on && !sent && (
        <form onSubmit={(event) => void sendGuest(event)} className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Input type="email" inputMode="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t.yourEmail} aria-label={t.yourEmail} />
            <Button type="submit" disabled={pending || !email.trim()}>
              <HugeiconsIcon icon={Notification01Icon} strokeWidth={2} data-icon="inline-start" />
              {t.notifyMe}
            </Button>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            {GUEST_GAME_ALERT_CONSENT} {t.orSignIn[0]}
            <Link className="underline underline-offset-3 hover:text-foreground" href={`/login?next=${encodeURIComponent(pathname)}`}>
              {t.orSignIn[1]}
            </Link>
            {t.orSignIn[2]}
          </p>
        </form>
      )}
      {!signedIn && sent && (
        <p aria-live="polite" className="text-center text-xs text-muted-foreground">
          {t.checkInbox}
        </p>
      )}
      {error && <p role="alert" className="text-center text-xs text-destructive">{error}</p>}
    </div>
  )
}
