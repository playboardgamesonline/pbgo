"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Notification01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { trackClient } from "@pbgo/analytics/client"
import { GAME_ALERT_CONSENT } from "@pbgo/core/lib/game-alerts"
import { Button } from "@pbgo/ui/platform/button"
import { readGameAlerts, setGameAlert } from "@/lib/game-alerts"

/**
 * The button of a game that is not live, at the foot of the space that opens a table: it asks for the game. Every press counts the game as wanted (`game_wanted`: which games to add first). A signed-in member asks to be e-mailed the day it is
 * live ("Notify me when it's live", `POST /api/hub/game-alerts`), with the words they agree to under it (`GAME_ALERT_CONSENT`, kept with the request), and a second press takes it back; the button reads first whether they asked already. A guest has
 * no address to write to: the press says it was heard, and a link offers to sign in to be e-mailed. "Coming soon" stays under the label.
 */
export function ComingSoonAsk({ slug, signedIn }: { slug: string; signedIn: boolean }) {
  const pathname = usePathname()
  // A member: whether they asked for this game (null while it is read). A guest: whether they pressed it on this page
  const [on, setOn] = useState<boolean | null>(signedIn ? null : false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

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

  const label = signedIn ? (on ? "We'll e-mail you" : "Notify me when it's live") : on ? "Thanks, noted" : "I want to play this"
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
        <span className="text-xs leading-4 opacity-70">{signedIn && on ? "Coming soon · press again to stop" : "Coming soon"}</span>
      </Button>
      {signedIn && !on && on !== null && <p className="text-center text-xs text-muted-foreground">{GAME_ALERT_CONSENT}</p>}
      {!signedIn && on && (
        <p className="text-center text-xs text-muted-foreground">
          <Link className="underline underline-offset-3 hover:text-foreground" href={`/login?next=${encodeURIComponent(pathname)}`}>
            Sign in
          </Link>{" "}
          to get an e-mail the day it&apos;s live.
        </p>
      )}
      {error && <p role="alert" className="text-center text-xs text-destructive">{error}</p>}
    </div>
  )
}
