"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import type { TimeFormat } from "@pbgo/accounts"
import type { OpenGame } from "@pbgo/core/lib/open-games"
import { gameNameIn } from "@pbgo/core/lib/game-name"
import { findGame } from "@pbgo/games/registry"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "@pbgo/ui/platform/item"
import { CareerSection } from "@/components/career-parts"
import { GameThumb } from "@/components/game-record"
import { GiveUpDialog } from "@/components/give-up-dialog"
import { LocalTime } from "@/components/local-time"
import type { SiteLocale } from "@/lib/i18n/locales"
import { RESUME_TEXTS } from "@/lib/i18n/resume"
import { boardHref } from "@/lib/table-door"

/**
 * The games of a member that are not finished, above the history of their career: each with where it stands (paused, or being played), who else plays it and when it was last played, and the two ways it can end, going on with it or giving it up, which moves it
 * to the history as a game that was not finished. A game whose seat another browser holds says where it can be taken up again instead.
 */
export function OpenGames({ games, timeFormat, locale }: { games: readonly OpenGame[]; timeFormat: TimeFormat; locale: SiteLocale }) {
  const router = useRouter()
  const t = RESUME_TEXTS[locale]
  const [givingUp, setGivingUp] = useState<OpenGame | null>(null)
  if (games.length === 0) return null
  return (
    <CareerSection title={t.section}>
      <div className="flex flex-col gap-2">
        {games.map((open) => {
          const game = findGame(open.game)
          const name = game ? gameNameIn(game, locale) : open.game
          return (
            <Item key={`${open.game}/${open.code}`} size="sm">
              <ItemMedia>
                <GameThumb slug={open.game} name={name} />
              </ItemMedia>
              <ItemContent className="min-w-52">
                <ItemTitle>
                  {name}
                  <Badge variant={open.status === "paused" ? "outline" : "secondary"}>{open.status === "paused" ? t.pausedBadge : t.playingBadge}</Badge>
                </ItemTitle>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
                  <LocalTime iso={open.at} timeFormat={timeFormat} />
                  {open.players.length > 0 && <span className="ph-mask">{new Intl.ListFormat(locale, { type: "conjunction" }).format(open.players.map((player) => player.nickname))}</span>}
                </div>
              </ItemContent>
              <ItemActions>
                {open.here ? (
                  <>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setGivingUp(open)}>
                      {t.giveUp}
                    </Button>
                    <Button size="sm" asChild>
                      <a href={boardHref(open.game, open.code)}>{t.continue}</a>
                    </Button>
                  </>
                ) : (
                  <span className="text-sm text-muted-foreground">{t.elsewhere}</span>
                )}
              </ItemActions>
            </Item>
          )
        })}
      </div>
      {givingUp && (
        <GiveUpDialog
          game={givingUp.game}
          code={givingUp.code}
          locale={locale}
          onClose={() => setGivingUp(null)}
          onDone={() => {
            setGivingUp(null)
            router.refresh()
          }}
        />
      )}
    </CareerSection>
  )
}
