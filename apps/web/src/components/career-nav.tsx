import type { ReactNode } from "react"
import { HoverLink as Link } from "@/components/hover-link"
import { figuresOf, type GameTotals } from "@pbgo/accounts"
import { lengthOf } from "@pbgo/ui/results"
import { cn } from "@pbgo/ui/utils"
import type { SiteLocale } from "@/lib/i18n/locales"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"
import { uiWordsOf } from "@/lib/i18n/ui-words"

// The games of a career, as its navigation: "All games" first, with how many games were finished and how long they lasted in all, then each game the member has finished one of, the one they spent the most time at first, as its logo (its name where the catalog has no logo of it) with the time spent at it. From `md` it is a column at the left of the page, a row each, which
// stays in view while the page scrolls and scrolls inside when it is taller than the window. On a phone it is one line of cards that scrolls sideways, the time under the logo, with the game that is picked right after "All games", so that it is never out of sight.
// The address is the state (`?game=<slug>`, left off for all of them), so that a link, such as the one of a game's page, lands on one game; a press is a link that keeps the page where it is (`scroll={false}`). A server component.

const PATH = "/career"

/** The games with the one the member spent the most time at first, then the one they played the most: a game whose time is not known comes after the others. */
export function byTime<Row extends Pick<GameTotals, "played" | "seconds" | "name">>(games: readonly Row[]): Row[] {
  return [...games].sort((a, b) => (b.seconds ?? 0) - (a.seconds ?? 0) || b.played - a.played || a.name.localeCompare(b.name))
}

function Entry({ href, current, className, children }: { href: string; current: boolean; className?: string; children: ReactNode }) {
  return (
    // In the column a hairline stands between one row and the next, as long as what they say
    <li className={cn("max-md:shrink-0 md:relative md:py-1 md:not-first:before:absolute md:not-first:before:inset-x-4 md:not-first:before:top-0 md:not-first:before:h-px md:not-first:before:bg-border", className)}>
      <Link
        href={href}
        scroll={false}
        aria-current={current ? "true" : undefined}
        className={cn(
          "flex rounded-2xl px-4 outline-none transition-colors duration-fast focus-visible:ring-3 focus-visible:ring-ring/30 max-md:h-20 max-md:flex-col max-md:justify-center max-md:gap-1 md:h-14 md:items-center md:justify-between md:gap-3",
          current ? "bg-muted" : "hover:bg-muted/50 max-md:bg-card",
        )}
      >
        {children}
      </Link>
    </li>
  )
}

/** The room of a logo, in rem: logos of every shape take the same area, so that a square one is not larger to the eye than a wide one, and none is higher or wider than its row allows. */
const LOGO_AREA = 6.5
const LOGO_MAX_HEIGHT = 2.25
const LOGO_MAX_WIDTH = 5.5

/** The size of a logo with this ratio, width over height; one whose shape is not known is taken for a wide one. */
export function logoSize(ratio: number | null): { width: number; height: number } {
  const shape = ratio ?? 3
  const height = Math.min(Math.sqrt(LOGO_AREA / shape), LOGO_MAX_HEIGHT, LOGO_MAX_WIDTH / shape)
  return { width: height * shape, height }
}

export type GameLogo = { url: string; ratio: number | null }

/** `logos` holds the logo of each game that has one, by slug. */
export function CareerNav({ games, logos, selected, locale }: { games: readonly GameTotals[]; logos: Readonly<Record<string, GameLogo>>; selected: string | null; locale: SiteLocale }) {
  const t = PROFILE_TEXTS[locale]
  const words = uiWordsOf(locale)
  const all = figuresOf(games)
  const time = (seconds: number | undefined) => (seconds ? lengthOf(seconds, words) : "—")
  return (
    <nav aria-label={t.gamesNav} className="min-w-0 max-md:-mx-gutter max-md:overflow-x-auto max-md:px-gutter max-md:[scrollbar-width:none] md:sticky md:top-(--head) md:max-h-[calc(100svh-var(--head)-3.5rem)] md:self-start md:overflow-y-auto md:[scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <ul className="flex gap-2 max-md:w-max md:flex-col md:gap-0">
        <Entry href={PATH} current={selected === null} className="max-md:-order-2">
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-heading text-lg leading-6">{t.allGames}</span>
            <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
              {t.games(all.played)} · {time(all.seconds)}
            </span>
          </span>
        </Entry>
        {byTime(games).map((game) => {
          const current = game.slug === selected
          const logo = logos[game.slug]
          const size = logo && logoSize(logo.ratio)
          return (
            <Entry key={game.slug} href={`${PATH}?game=${encodeURIComponent(game.slug)}`} current={current} className={cn(current && "max-md:-order-1")}>
              {/* On a phone the names have one height, so that the times are on one line */}
              <span className="flex min-w-0 items-center max-md:h-9">
                {logo && size ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo.url} alt={game.name} title={game.name} decoding="async" style={{ width: `${size.width}rem`, height: `${size.height}rem` }} className="shrink-0 object-contain object-left" />
                ) : (
                  <span className="min-w-0 truncate font-heading text-lg">{game.name}</span>
                )}
              </span>
              <span className="shrink-0 text-sm whitespace-nowrap text-muted-foreground tabular-nums">{time(game.seconds)}</span>
            </Entry>
          )
        })}
      </ul>
    </nav>
  )
}
