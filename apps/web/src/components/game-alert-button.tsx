"use client"

import { Notification01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@pbgo/ui/platform/button"
import { useGamePageTexts } from "@/lib/i18n/site-locale"
import { HEAD_ACTION } from "@/lib/head-action"
import { useGameAlert } from "@/lib/use-game-alert"
import { GameAlertFollowUp } from "./coming-soon-ask"

/**
 * The main button of the head of a game that is not live, in place of "Play" and "Create a table", which have nothing to lead to: "Notify me when it's live", with a bell. It is the
 * button at the foot of the space that opens a table (`ComingSoonAsk`) and shares its state (`useGameAlert`): a member asks for the e-mail of the launch, the button then says "We'll
 * e-mail you" with a tick, in outline, and a second press takes it back; a guest's press opens the field of their address under the row of buttons. `children` is the rest of the row (the rules).
 */
export function GameAlertButton({ slug, signedIn, children }: { slug: string; signedIn: boolean; children?: React.ReactNode }) {
  const alert = useGameAlert(slug, signedIn)
  const { on, pending } = alert
  const t = useGamePageTexts()
  const asked = signedIn && on === true

  return (
    <div id={HEAD_ACTION} className="flex flex-col items-start gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="xl"
          variant={asked ? "outline" : "default"}
          className="disabled:opacity-100"
          disabled={on === null || pending || (!signedIn && on === true)}
          aria-pressed={signedIn ? asked : undefined}
          title={asked ? t.soonStop : undefined}
          data-cta="game_alert"
          data-cta-game={slug}
          onClick={() => void alert.press()}
        >
          <HugeiconsIcon icon={asked ? Tick02Icon : Notification01Icon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
          <span aria-live="polite">{asked ? t.willEmail : t.notifyLive}</span>
        </Button>
        {children}
      </div>
      <GameAlertFollowUp alert={alert} signedIn={signedIn} className="text-left" />
    </div>
  )
}
