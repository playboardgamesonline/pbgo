import * as React from "react"
import { cn } from "../utils"
import { Badge } from "./badge"

import { HugeiconsIcon } from "@hugeicons/react"
import { ChartUpIcon, HourglassIcon, UserMultipleIcon } from "@hugeicons/core-free-icons"

type GameCardVisualProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** URL of a picture that fills the frame, cropped to it (the game's cover, or its background): nothing is laid over it, so a `logo` given with it is not drawn. */
  picture?: string
  /** URL of the game's logo (or icon), contained and centered on the plain frame: for a game with no `picture`. */
  logo?: string
  /** `lazy` (default): a picture further down the page. `eager`: the one a page opens on. */
  loading?: "lazy" | "eager"
  /** Draws the `picture` as a CSS background instead of an `<img>`, the same to the eye: a search engine then never takes it for the picture of the page it is on (the similar games of a game's page, whose covers Google showed beside that game's result). */
  backdrop?: boolean
}

type GameCardProps = Omit<React.ComponentProps<"a">, "children"> & {
  /** The game's page: the card is a link to it. */
  href: string
  name: string
  /** URL of a picture that fills the frame, cropped to it (the game's cover, or its background): nothing is laid over it, so a `logo` given with it is not drawn. */
  picture?: string
  /** URL of the game's logo (or icon), contained and centered on the plain frame: for a game with no `picture`. */
  logo?: string
  /** `play` (default): a game to play. `soon`: a game to come, under a "Coming soon" badge. */
  variant?: "play" | "soon"
  /** A game that is playable but still being polished: a small "Beta" badge at the top right, where a game to come has its "Coming soon". Ignored for `soon`. */
  beta?: boolean
  /** The words of the two badges in the page's language ("Coming soon" and "Beta" by default). */
  badges?: { soon: string; beta: string }
  /** Already formatted, e.g. "2–5 players": the card does not know the visitor's language. */
  players?: string
  /** Already formatted, e.g. "30 min". */
  duration?: string
  /** The short forms that a phone shows in their place, the icons saying what they are: "2–5" and "20'". The long forms when not given. */
  short?: { players?: string; duration?: string }
  /** See `GameCardVisual`'s `backdrop`. */
  backdrop?: boolean
  /** How much the game is played, already worded ("12 players in 30 days"), on a line of its own under the facts: the cards of a ranking. */
  activity?: string
  /**
   * The mark of a favourite (`FavoriteMark`), just right of the name. With it the card is a surface that holds two controls, its link (the name, stretched over the whole card) and the mark, rather than one link: a
   * button cannot be inside a link. A game that is not a favourite shows no mark: its outline comes under the card's hover, and a screen that cannot hover draws none.
   */
  mark?: React.ReactNode
}

/** A fact of the card: its long form ("2–5 players"), and on a phone its short form ("2–5") when there is one. */
function Fact({ long, short }: { long: string; short?: string }) {
  if (!short) return long
  return (
    <>
      <span className="max-sm:hidden">{long}</span>
      <span className="tabular-nums sm:hidden">{short}</span>
    </>
  )
}

// What the frame's one picture, whichever it is, does when the card it is in is hovered: it zooms (outside a card it stays still)
const PICTURE = "size-full transition-transform duration-slow ease-standard group-hover/game-card:scale-103"

/**
 * The picture of a game on a grey 4:3 frame: either a `picture` that fills it (a cover, or a background) or, for a game that has none, its
 * `logo`, contained and centered on the plain frame. Never both: a picture has nothing laid over it, no logo, scrim or tint, and a `picture`
 * wins over a `logo`. A game with neither leaves the frame plain, no placeholder. The card draws what it is given and chooses nothing: the hub
 * does (`gamePicture`, `apps/web/src/lib/game-card-props.ts`). It is the top of a `GameCard`; `className` shapes the frame (rounding, ring,
 * place in a grid).
 */
function GameCardVisual({ className, picture, logo, loading = "lazy", backdrop = false, ...props }: GameCardVisualProps) {
  return (
    <div data-slot="game-card-visual" className={cn("relative aspect-4/3 overflow-hidden bg-muted", className)} {...props}>
      {/* Plain <img>s: the package is framework-free and the art is a URL, which the hub takes from the image CDN of the platform's Sanity project (`@pbgo/catalog`).
          The picture fills the frame and is cropped to it; the logo is contained, not cropped */}
      {picture && backdrop && (
        <div aria-hidden className={cn("absolute inset-0 bg-cover bg-center", PICTURE)} style={{ backgroundImage: `url("${picture}")` }} />
      )}
      {picture && !backdrop && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={picture} alt="" loading={loading} decoding="async" className={cn("absolute inset-0 object-cover", PICTURE)} />
      )}
      {!picture && logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" loading={loading} decoding="async" className={cn("relative object-contain p-12 max-sm:p-6", PICTURE)} />
      )}
    </div>
  )
}

/**
 * The hub's game tile: the game's picture (`GameCardVisual`: a picture that fills the frame, or a logo on the plain frame), then the name, on
 * one line and cut with an ellipsis when it does not fit, and the practical facts (players, duration), nothing else. Game art is the only colour of the
 * platform, so the card adds none: no accent. Its corners are a surface's (`rounded-4xl`): only the picture of a person is round.
 * It is a plain link: the package is framework-free, and the card's target is a page the visitor loads whole.
 * `variant="soon"` is the tile of a game that is not playable yet, listed with the others: the same frame and the same facts, and a
 * small "Coming soon" badge at the top right. `beta` puts a "Beta" badge in the same place on a game to play.
 */
function GameCard({
  className,
  name,
  picture,
  logo,
  variant = "play",
  beta = false,
  badges,
  players,
  duration,
  short,
  backdrop,
  activity,
  mark,
  href,
  ...props
}: GameCardProps) {
  const soon = variant === "soon"
  const badge = soon ? (badges?.soon ?? "Coming soon") : beta ? (badges?.beta ?? "Beta") : null
  const surface = cn(
    "group/game-card relative flex flex-col overflow-hidden rounded-4xl bg-card text-card-foreground shadow-surface ring-1 ring-foreground/10 transition-[box-shadow,background-color] outline-none hover:bg-secondary hover:shadow-float hover:ring-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/30",
    className
  )
  // After the name in the document, so that the link reads "<name>, Coming soon" (or "<name>, Beta"); the badge is placed over the corner of the frame,
  // on a `background` fill since a `secondary` one is the frame's own grey
  const badgeNode = badge && (
    <Badge variant="outline" data-slot="game-card-badge" className="absolute end-3 top-3 bg-background">
      {badge}
    </Badge>
  )
  const body = (title: React.ReactNode) => (
    <>
      <GameCardVisual picture={picture} logo={logo} backdrop={backdrop} />
      <div data-slot="game-card-body" className="flex flex-1 flex-col gap-2 p-5 max-sm:gap-1.5 max-sm:px-4 max-sm:pt-3 max-sm:pb-4">
        {title}
        <GameCardFacts players={players} duration={duration} short={short} />
        {activity && (
          <p data-slot="game-card-activity" className="flex min-w-0 items-center gap-1.5 text-sm">
            <HugeiconsIcon icon={ChartUpIcon} strokeWidth={2} className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{activity}</span>
          </p>
        )}
      </div>
    </>
  )
  if (mark) {
    return (
      <div data-slot="game-card" data-variant={variant} className={cn(surface, "has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/30")}>
        {body(
          <div className="flex min-w-0 items-center gap-1">
            <h3 data-slot="game-card-title" className="min-w-0 truncate font-heading text-lg">
              {/* The link is stretched over the whole card (its `after`), the mark above it */}
              <a href={href} className="outline-none after:absolute after:inset-0" {...props}>
                {name}
                {badgeNode}
              </a>
            </h3>
            <span
              data-slot="game-card-mark"
              className="relative z-10 flex shrink-0 [&>:not([data-on])]:opacity-0 pointer-coarse:[&>:not([data-on])]:hidden pointer-fine:group-hover/game-card:[&>:not([data-on])]:opacity-100 [&>:not([data-on]):focus-visible]:opacity-100"
            >
              {mark}
            </span>
          </div>
        )}
      </div>
    )
  }
  return (
    <a data-slot="game-card" data-variant={variant} href={href} className={surface} {...props}>
      {body(
        <h3 data-slot="game-card-title" className="truncate font-heading text-lg">
          {name}
        </h3>
      )}
      {badgeNode}
    </a>
  )
}

/**
 * A card with its place in a ranking (`rank`, from 1): the figure, tall, stands at its left and runs under its edge. It is an item of a row (`ScrollRow` with `ranked`) where every card has the same width, the figure taking the same room beside it, "10" included, and the figure is said to a
 * screen reader before the name of the game.
 */
function RankedGameCard({ rank, className, ...props }: GameCardProps & { rank: number }) {
  return (
    <div data-slot="ranked-game-card" className="flex items-end">
      {/* The box is one figure wide whatever the rank, so that every gap of the row is the same: "10" is set smaller and tighter to stand in it, on the same baseline */}
      <span className="-me-3 flex w-[1ch] shrink-0 translate-y-2 items-baseline justify-end font-heading text-9xl leading-none font-semibold text-foreground/25 tabular-nums select-none">
        {rank > 9 ? (
          <>
            <span aria-hidden="true" className="w-0 overflow-hidden">
              0
            </span>
            <span className="text-8xl leading-none tracking-tighter proportional-nums">{rank}</span>
          </>
        ) : (
          rank
        )}
      </span>
      <GameCard className={cn("w-56 shrink-0 sm:w-72", className)} {...props} />
    </div>
  )
}

/** The practical facts of a card, players and duration, each with its icon. */
function GameCardFacts({ players, duration, short }: Pick<GameCardProps, "players" | "duration" | "short">) {
  if (!players && !duration) return null
  return (
    <div data-slot="game-card-facts" className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground max-sm:gap-x-3">
      {players && (
        <span className="inline-flex items-center gap-1.5">
          <HugeiconsIcon icon={UserMultipleIcon} strokeWidth={2} className="size-4" />
          <Fact long={players} short={short?.players} />
        </span>
      )}
      {duration && (
        <span className="inline-flex items-center gap-1.5">
          <HugeiconsIcon icon={HourglassIcon} strokeWidth={2} className="size-4" />
          <Fact long={duration} short={short?.duration} />
        </span>
      )}
    </div>
  )
}

export { GameCard, GameCardVisual, RankedGameCard }
export type { GameCardProps, GameCardVisualProps }
