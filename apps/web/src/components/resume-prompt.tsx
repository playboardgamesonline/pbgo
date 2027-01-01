"use client"

import { useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import type { TimeFormat } from "@pbgo/accounts"
import { takenToGame } from "@pbgo/accounts/presence"
import { useConsentSettled } from "@pbgo/analytics/client"
import { ANALYTICS_ENABLED } from "@pbgo/analytics/config"
import { gameToOffer, putOff, type OpenGame } from "@pbgo/core/lib/open-games"
import { gameNameIn } from "@pbgo/core/lib/game-name"
import { findGame } from "@pbgo/games/registry"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { GameThumb } from "@/components/game-record"
import { GiveUpDialog } from "@/components/give-up-dialog"
import { LocalTime } from "@/components/local-time"
import { directionOf, localeOfPath } from "@/lib/i18n/locales"
import { RESUME_TEXTS } from "@/lib/i18n/resume"
import { SiteLocaleProvider, useCookieLocale } from "@/lib/i18n/site-locale"
import { useQueue } from "@/lib/matchmaking"
import { quietPage } from "@/lib/quiet-pages"
import { enterBoard } from "@/lib/table-door"

const keyOf = ({ game, code }: OpenGame) => `${game}/${code}`

/**
 * What tells a player who comes back that a game of theirs is not finished, on the pages of the hub: a small window with the game, who else plays it, who of them is at its table now and when it was last played, and three answers, to go on with it, to give it up
 * (asked again: it cannot be undone) and Later, which is what closing it means too and lasts half a day on this device, or until somebody comes back to the table (`gameToOffer`). One game at a time, the last one played first. A member's games come with the beat of
 * their presence (`PresenceBeat`), a guest's, who is known by the cookie of one game, with the page of that game. Never on a page that is read or that a member who plays may look at (`takenToGame`), while a search runs, or before the cookie banner is answered.
 */
export function ResumePrompt({ games, timeFormat }: { games: readonly OpenGame[]; timeFormat?: TimeFormat }) {
  const router = useRouter()
  const pathname = usePathname()
  const settled = useConsentSettled() || !ANALYTICS_ENABLED
  const searching = useQueue() !== null
  const locale = useCookieLocale()
  // The games answered on this page: the device keeps the ones that were put off, and the list may still hold one that was given up
  const [answered, setAnswered] = useState<readonly string[]>([])
  const [givingUp, setGivingUp] = useState(false)
  const goOn = useRef<HTMLButtonElement>(null)

  const quiet = !settled || searching || quietPage(localeOfPath(pathname).path) || !takenToGame(pathname, "playing")
  const open = quiet || games.length === 0 ? null : gameToOffer(games.filter((game) => !answered.includes(`${keyOf(game)}/${game.players.some((player) => player.present)}`) && !answered.includes(keyOf(game))))
  if (!open) return null

  const t = RESUME_TEXTS[locale]
  const game = findGame(open.game)
  const name = game ? gameNameIn(game, locale) : open.game
  const list = (names: readonly string[]) => new Intl.ListFormat(locale, { type: "conjunction" }).format(names)
  const present = open.players.filter((player) => player.present).map((player) => player.nickname)

  function later() {
    if (!open) return
    putOff(open)
    setAnswered([...answered, `${keyOf(open)}/${present.length > 0}`])
  }

  if (givingUp)
    return (
      <GiveUpDialog
        game={open.game}
        code={open.code}
        locale={locale}
        onClose={() => setGivingUp(false)}
        onDone={() => {
          setGivingUp(false)
          setAnswered([...answered, keyOf(open)])
          router.refresh()
        }}
      />
    )

  return (
    <SiteLocaleProvider locale={locale}>
      <Dialog open onOpenChange={(next) => !next && later()}>
        <DialogContent
          lang={locale}
          dir={directionOf(locale)}
          className="sm:max-w-md"
          onOpenAutoFocus={(event) => {
            // Going on is what the window is for: Enter never gives a game up
            event.preventDefault()
            goOn.current?.focus()
          }}
        >
          <DialogHeader>
            <GameThumb slug={open.game} name={name} className="mb-2 size-14" />
            <DialogTitle className="text-balance">{open.status === "paused" ? t.paused(name) : t.playing(name)}</DialogTitle>
            <DialogDescription asChild>
              <div className="flex flex-col gap-1">
                {present.length < open.players.length && <p className="ph-mask">{list(open.players.map((player) => player.nickname))}</p>}
                {present.length > 0 ? (
                  <p className="ph-mask text-foreground">{t.atTable(list(present), present.length)}</p>
                ) : (
                  <p>
                    {t.lastPlayed} · <LocalTime iso={open.at} timeFormat={timeFormat} />
                  </p>
                )}
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="ghost" className="sm:mr-auto" onClick={() => setGivingUp(true)}>
              {t.giveUp}
            </Button>
            <Button type="button" variant="secondary" onClick={later}>
              {t.later}
            </Button>
            <Button ref={goOn} type="button" onClick={() => enterBoard(router, open.game, open.code)}>
              {t.continue}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SiteLocaleProvider>
  )
}
