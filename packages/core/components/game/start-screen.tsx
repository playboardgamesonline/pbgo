"use client"

import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { motion, type Variants } from "motion/react"
import type { ReactNode } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@pbgo/ui/platform/avatar"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "@pbgo/ui/platform/item"
import { Logo as PlatformLogo } from "@pbgo/ui/platform/logo"
import { Progress } from "@pbgo/ui/platform/progress"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { cn } from "@pbgo/ui/utils"
import { useBinding } from "../../lib/binding-context"
import { type Opening, openingOf } from "../../lib/opening"
import type { LoadingRow } from "../../lib/ready-curtain"
import { useSiteSettings } from "../settings-provider"
import { useText } from "../skin-provider"

/**
 * The screen between the platform and a game (PLT-107): a table has been started and its boards load, or a player comes back to a game under way. It is the platform's, not the game's: the one screen of a game's page that the platform draws (the
 * cookie banner is the other), black and white in Geist, built from `@pbgo/ui/platform` and its tokens, in English until the language pass (PLT-32), with the game's logo, which is art and is shown as it is. A game page is not `.platform`, so the
 * screen carries the class itself, as the banner does. It holds the whole viewport above the board; the cookie banner floats over it and takes no room.
 */
export function StartScreen({
  title,
  subtitle,
  busy = false,
  progress = null,
  caption,
  seconds = null,
  rows,
  rowWords,
  onKick,
  children,
  backdrop = true,
}: {
  title: string
  subtitle?: ReactNode
  /** A spinner for what has no share yet (the table is being read) */
  busy?: boolean
  /** The collective bar, 0 to 1; null for no bar */
  progress?: number | null
  /** Under the bar, at its left ("3 of 4 players ready") */
  caption?: string
  /** Under the bar, at its right: the seconds left of the ready check */
  seconds?: number | null
  /** Seat by seat, how far each board is */
  rows?: readonly LoadingRow[]
  /** What the rows say of a player instead of how far their board is loaded: one who is `ready`, and one who is not */
  rowWords?: { ready: string; waiting: string }
  /** A cross on the row of each other player, which removes them: for the host of a table in its ready check */
  onKick?: (id: string) => void
  /** What goes under the title and its line: a button */
  children?: ReactNode
  /** The screen's own black (default true). The start screen of a table draws its black as a layer of its own, which opens onto the board (`OPENING`) */
  backdrop?: boolean
}) {
  const t = useText()
  // Read as the screen is drawn: what the debug panel moved applies to the next opening
  const { words: WORDS_OUT, mark: MARK_OUT } = outOf(openingOf())
  return (
    <div className={cn("platform flex h-dvh flex-col overflow-y-auto font-sans text-foreground", backdrop && "bg-background")}>
      <motion.header className="px-gutter pt-6 short:pt-3" variants={WORDS_OUT}>
        <PlatformLogo className="h-7" />
      </motion.header>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-8 px-gutter py-10 short:gap-3 short:py-2">
        <motion.div variants={MARK_OUT}>
          <GameMark />
        </motion.div>
        <motion.div role="status" aria-live="polite" className="flex flex-col items-center gap-2 text-center" variants={WORDS_OUT}>
          {busy && <Spinner className="size-6" />}
          <h1 className="text-2xl sm:text-3xl short:text-xl">{title}</h1>
          {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
        </motion.div>
        {children && <motion.div variants={WORDS_OUT}>{children}</motion.div>}
        {progress !== null && (
          <motion.section aria-label={t("loading")} className="flex w-full flex-col gap-3" variants={WORDS_OUT}>
            <Progress value={Math.round(progress * 100)} />
            <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground tabular-nums">
              <span>{caption}</span>
              {seconds !== null && <span>{seconds} s</span>}
            </div>
          </motion.section>
        )}
        {rows && rows.length > 0 && (
          <motion.ul className="flex w-full flex-col gap-2" variants={WORDS_OUT}>
            {rows.map((row) => (
              <li key={row.id}>
                <Item size="sm">
                  <ItemMedia>
                    <Avatar>
                      {row.avatarUrl && <AvatarImage src={row.avatarUrl} alt="" />}
                      <AvatarFallback className="ph-mask">{row.name.slice(0, 1).toUpperCase()}</AvatarFallback>
                    </Avatar>
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>
                      {/* a nickname is typed by its player: session recordings show it masked */}
                      <span className="ph-mask truncate">{row.name}</span>
                      {row.me && <span className="text-muted-foreground">{t("youName")}</span>}
                    </ItemTitle>
                  </ItemContent>
                  <ItemActions>
                    {row.ready ? (
                      <Badge variant="success">{rowWords?.ready ?? t("seatDone")}</Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground tabular-nums">{rowWords?.waiting ?? `${Math.round(row.progress * 100)}%`}</span>
                    )}
                    {onKick &&
                      (row.me ? (
                        // The room of the cross, so that the ends of the rows line up
                        <span aria-hidden className="size-8" />
                      ) : (
                        <Button type="button" variant="ghost" size="icon-sm" onClick={() => onKick(row.id)}>
                          <HugeiconsIcon icon={Cancel01Icon} />
                          <span className="ph-mask sr-only">{t("kickTitle", { name: row.name })}</span>
                        </Button>
                      ))}
                  </ItemActions>
                </Item>
              </li>
            ))}
          </motion.ul>
        )}
      </main>
    </div>
  )
}

/**
 * How the parts of the screen leave when it opens onto the board (the `gone` variant, which the start screen of a table sets as its exit): the words where they are, the logo up, both at once. Elsewhere the screen has no exit and these say
 * nothing.
 */
function outOf(o: Opening): { words: Variants; mark: Variants } {
  return {
    words: { gone: { opacity: 0, transition: { delay: o.words.delay, duration: o.words.duration, ease: "easeOut" } } },
    mark: { gone: { opacity: 0, y: `${-o.mark.rise * 100}vh`, transition: { delay: o.mark.delay, duration: o.mark.duration, ease: "easeIn" } } },
  }
}

/** The game's logo, as it is (art is the only colour of the platform), or its name when the Studio has no logo. */
function GameMark() {
  const { title, logo } = useSiteSettings()
  const { Logo } = useBinding()
  return logo ? <Logo src={logo} alt={title} className="h-20 w-auto short:h-12 max-w-full object-contain" /> : <p className="text-lg text-muted-foreground">{title}</p>
}
