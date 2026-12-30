"use client"

import { useEffect, useRef, useState } from "react"
import { PlayIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { CoverTile } from "@pbgo/ui/platform/cover-tile"
import { prefersReducedMotion } from "@pbgo/ui/reduced-motion"
import { cn } from "@pbgo/ui/utils"
import { easedFade } from "@/lib/eased-fade"
import type { FeaturedGame } from "@/lib/games-page"
import { useGamePageTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { GAMES_PAGE_TEXTS } from "@/lib/i18n/games-page"

/** How long a game stays at the top before the next one comes, in milliseconds. */
const STAY = 8000

/** How far a finger must go sideways to change the game, in pixels. */
const SWIPE = 48

const FADE_FROM_LEFT = easedFade("to right", 0.6, 0.7)
const FADE_FROM_FOOT = easedFade("to top", 1, 0.7)

/** A game of the top: `badge` says that it is new and since when ("New · December 30"), none for one that is there for how much it is played; `beta` is the word of its other badge. */
export type HeroGame = FeaturedGame & { badge: string | null; beta: string | null }

/** The logo of a game in place of its name, or the name, written, for a game that has none. */
export function GameLogo({ game, className }: { game: Pick<FeaturedGame, "name" | "logo">; className?: string }) {
  if (!game.logo) return <span className="font-heading text-4xl md:text-6xl">{game.name}</span>
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={game.logo} alt={game.name} decoding="async" className={cn("h-auto w-auto object-contain object-left drop-shadow-lg rtl:object-right", className)} />
}

/**
 * The top of `/games`, as a streaming app opens on what just came out: one game at a time across the whole width, its background fading into the page, its logo, what it is and a button to its page, and, at the foot, the small covers of
 * all of them, which bring theirs. The next one comes by itself every `STAY`, the line under its cover filling meanwhile; it waits while the pointer or the keyboard is on the block, and stops for good once the visitor picks one (a cover, or a
 * swipe). A visitor who asks for less motion turns them alone. Every game is in the HTML; the ones that are not shown are `inert`.
 */
export function GamesHero({ games }: { games: readonly HeroGame[] }) {
  const locale = useSiteLocale()
  const t = GAMES_PAGE_TEXTS[locale]
  const play = useGamePageTexts().play
  const [current, setCurrent] = useState(0)
  const [picked, setPicked] = useState(false)
  const [held, setHeld] = useState(false)
  const bar = useRef<HTMLSpanElement>(null)
  const timer = useRef<Animation | null>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const count = games.length

  // The line under the cover is the clock: the next game comes when it is full
  useEffect(() => {
    if (picked || count < 2 || !bar.current || prefersReducedMotion()) return
    const animation = bar.current.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: STAY, fill: "forwards" })
    animation.onfinish = () => setCurrent((index) => (index + 1) % count)
    timer.current = animation
    return () => {
      animation.onfinish = null
      animation.cancel()
      timer.current = null
    }
  }, [current, picked, count])

  useEffect(() => {
    if (held) timer.current?.pause()
    else if (timer.current?.playState === "paused") timer.current.play()
  }, [held, current])

  const pick = (index: number) => {
    setPicked(true)
    setCurrent((index + count) % count)
  }

  return (
    <section
      aria-label={t.newGames}
      data-slot="games-hero"
      className="relative isolate overflow-hidden"
      // A move, not only an entry: the pointer may rest there while the page loads
      onPointerMove={(event) => event.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={(event) => event.target.matches(":focus-visible") && setHeld(true)}
      onBlur={() => setHeld(false)}
      onTouchStart={(event) => {
        const point = event.touches[0]
        touch.current = point ? { x: point.clientX, y: point.clientY } : null
      }}
      onTouchEnd={(event) => {
        const [from, to] = [touch.current, event.changedTouches[0]]
        if (!from || !to || count < 2) return
        const [x, y] = [to.clientX - from.x, to.clientY - from.y]
        if (Math.abs(x) < SWIPE || Math.abs(x) < Math.abs(y)) return
        const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? x > 0 : x < 0
        pick(current + (forward ? 1 : -1))
      }}
    >
      {games.map((game, index) => (
        // The art fades from one game to the next; the first one is the largest picture of the page and loads at once
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={game.slug}
          src={game.background}
          alt=""
          decoding="async"
          fetchPriority={index === 0 ? "high" : "low"}
          className={cn("absolute inset-x-0 top-0 -z-20 h-[calc(100%-1px)] w-full object-cover transition-opacity duration-700 ease-standard motion-reduce:transition-none", index !== current && "opacity-0")}
        />
      ))}
      <div aria-hidden="true" className="absolute inset-0 -z-10 max-sm:hidden rtl:-scale-x-100" style={{ backgroundImage: FADE_FROM_LEFT }} />
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: FADE_FROM_FOOT }} />

      <div className="flex min-h-[72svh] flex-col justify-end gap-8 px-gutter pt-navbar pb-4 max-sm:[--gutter:1.5rem] lg:flex-row lg:items-end lg:justify-between lg:pb-8">
        <div className="grid min-w-0 flex-1 items-end">
          {games.map((game, index) => {
            const shown = index === current
            return (
              <div
                key={game.slug}
                inert={!shown}
                className={cn("flex min-w-0 flex-col items-start gap-5 transition-opacity duration-700 ease-standard [grid-area:1/1] motion-reduce:transition-none", !shown && "opacity-0")}
              >
                {(game.badge || game.beta) && (
                  <p className="flex flex-wrap gap-2">
                    {game.badge && <Badge>{game.badge}</Badge>}
                    {game.beta && (
                      <Badge variant="outline" className="bg-background">
                        {game.beta}
                      </Badge>
                    )}
                  </p>
                )}
                <h2>
                  <GameLogo game={game} className="max-h-24 max-w-64 md:max-h-36 md:max-w-96" />
                </h2>
                {game.description && (
                  <p lang={game.description.language} dir="auto" className="line-clamp-3 max-w-xl text-pretty text-foreground/90 max-sm:text-sm">
                    {game.description.text}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Button asChild size="xl">
                    <a href={game.href} data-game={game.slug} aria-label={`${play}, ${game.name}`}>
                      <HugeiconsIcon icon={PlayIcon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
                      {play}
                    </a>
                  </Button>
                  <span className="text-sm text-foreground/90">{game.facts.join(" · ")}</span>
                </div>
              </div>
            )
          })}
        </div>

        {count > 1 && (
          <ul className="flex shrink-0 gap-3">
            {games.map((game, index) => {
              const shown = index === current
              return (
                <li key={game.slug}>
                  <button
                    type="button"
                    aria-label={t.show(game.name)}
                    aria-pressed={shown}
                    onClick={() => pick(index)}
                    className={cn("flex flex-col gap-2 rounded-tile transition-opacity duration-slow outline-none focus-visible:ring-3 focus-visible:ring-ring/30", !shown && "opacity-60 hover:opacity-100")}
                  >
                    <CoverTile className="aspect-4/3 h-12 w-auto md:h-16" {...game.thumb} />
                    <span className="h-0.5 w-full overflow-hidden rounded-full bg-foreground/20">
                      {shown && <span key={picked ? "picked" : "timed"} ref={bar} className="block h-full origin-left bg-foreground rtl:origin-right" />}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
