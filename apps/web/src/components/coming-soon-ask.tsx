"use client"

import { useState } from "react"
import { HoverLink as Link } from "@/components/hover-link"
import { usePathname } from "next/navigation"
import { Notification01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { consentIn, GAME_ALERT_CONSENTS, GUEST_GAME_ALERT_CONSENTS } from "@pbgo/core/lib/consents"
import { Button } from "@pbgo/ui/platform/button"
import { Input } from "@pbgo/ui/platform/input"
import { useGamePageTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { useGameAlert } from "@/lib/use-game-alert"

/**
 * The button of a game that is not live, at the foot of the space that opens a table: it asks for the game, as the head's button does (`GameAlertButton`), and shares its state (`useGameAlert`). Every press counts the game as wanted (`game_wanted`: which games to add first). A signed-in member asks to be e-mailed the day it is
 * live ("Notify me when it's live", `POST /api/hub/game-alerts`), with the words they agree to under it (`GAME_ALERT_CONSENTS`, kept with the request), and a second press takes it back; the button reads first whether they asked already. A guest has
 * no address yet: the press says it was heard, then a field takes an address for the e-mail (`POST /api/hub/game-alerts/guest`: Loops e-mails it a link to confirm it first, `GUEST_GAME_ALERT_CONSENTS`), or a link offers to sign in.
 * "Coming soon" stays under the label.
 */
export function ComingSoonAsk({ slug, signedIn }: { slug: string; signedIn: boolean }) {
  const alert = useGameAlert(slug, signedIn)
  const { on, pending } = alert
  const t = useGamePageTexts()

  const label = signedIn ? (on ? t.willEmail : t.notifyLive) : on ? t.thanks : t.wantToPlay
  return (
    <div className="flex w-full flex-col gap-3">
      <Button
        size="xl"
        variant={signedIn && on ? "outline" : "default"}
        className="w-full flex-col gap-0 disabled:opacity-100"
        disabled={on === null || pending || (!signedIn && on)}
        aria-pressed={signedIn ? Boolean(on) : undefined}
        onClick={() => void alert.press()}
      >
        <span aria-live="polite" className="flex items-center gap-2 leading-5">
          {signedIn && <HugeiconsIcon icon={on ? Tick02Icon : Notification01Icon} strokeWidth={2} aria-hidden="true" />}
          {label}
        </span>
        <span className="text-xs leading-4 opacity-70">{signedIn && on ? t.soonStop : t.comingSoon}</span>
      </Button>
      <GameAlertFollowUp alert={alert} signedIn={signedIn} />
    </div>
  )
}

/** What comes under a button that asks for a game to come: the words a member agrees to before they press it; for a guest who pressed it, the field of their address, then the line that says to look at their inbox; and an error. */
export function GameAlertFollowUp({ alert, signedIn, words = true, className }: { alert: ReturnType<typeof useGameAlert>; signedIn: boolean; /** The words a member agrees to are written before the press. Without them, the button says them in its answer */ words?: boolean; className?: string }) {
  const { on, sent, pending, error } = alert
  const pathname = usePathname()
  const [email, setEmail] = useState("")
  const locale = useSiteLocale()
  const t = useGamePageTexts()

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending || !email.trim()) return
    void alert.sendGuest(email.trim())
  }

  return (
    <>
      {words && signedIn && !on && on !== null && <p className={`text-xs text-muted-foreground ${className ?? "text-center"}`}>{consentIn(GAME_ALERT_CONSENTS, locale)}</p>}
      {!signedIn && on && !sent && (
        <form onSubmit={submit} className="flex w-full max-w-md flex-col gap-2">
          <div className="flex gap-2">
            <Input type="email" inputMode="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t.yourEmail} aria-label={t.yourEmail} />
            <Button type="submit" disabled={pending || !email.trim()}>
              <HugeiconsIcon icon={Notification01Icon} strokeWidth={2} data-icon="inline-start" />
              {t.notifyMe}
            </Button>
          </div>
          <p className={`text-xs text-muted-foreground ${className ?? "text-center"}`}>
            {consentIn(GUEST_GAME_ALERT_CONSENTS, locale)} {t.orSignIn[0]}
            <Link className="underline underline-offset-3 hover:text-foreground" href={`/login?next=${encodeURIComponent(pathname)}`}>
              {t.orSignIn[1]}
            </Link>
            {t.orSignIn[2]}
          </p>
        </form>
      )}
      {!signedIn && sent && (
        <p aria-live="polite" className={`text-xs text-muted-foreground ${className ?? "text-center"}`}>
          {t.checkInbox}
        </p>
      )}
      {error && <p role="alert" className={`text-xs text-destructive ${className ?? "text-center"}`}>{error}</p>}
    </>
  )
}
