import { PlayIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@pbgo/ui/platform/button"
import { GameLogo } from "@/components/games-hero"
import { easedFade } from "@/lib/eased-fade"
import type { FeaturedGame } from "@/lib/games-page"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import { GAMES_PAGE_TEXTS } from "@/lib/i18n/games-page"
import type { SiteLocale } from "@/lib/i18n/locales"

const FADE_FROM_LEFT = easedFade("to right", 0.95, 0.8)
const FADE_FROM_FOOT = easedFade("to top", 0.95, 1)

/** One game put forward between two rows of `/games` (`spotlightGame`: another one each week), as a wide banner: its background, its logo, a few lines of what it is and the button to its page. */
export function GameSpotlight({ game, locale }: { game: FeaturedGame; locale: SiteLocale }) {
  const play = GAME_PAGE_TEXTS[locale].play
  return (
    <section aria-label={GAMES_PAGE_TEXTS[locale].spotlight} className="px-gutter pb-section max-sm:[--gutter:1.5rem]">
      <div className="relative isolate flex min-h-96 flex-col items-start justify-end gap-5 overflow-hidden rounded-4xl p-6 ring-1 ring-foreground/10 md:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={game.background} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-20 size-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 max-sm:hidden rtl:-scale-x-100" style={{ backgroundImage: FADE_FROM_LEFT }} />
        <div aria-hidden="true" className="absolute inset-0 -z-10 sm:hidden" style={{ backgroundImage: FADE_FROM_FOOT }} />
        <p className="text-sm font-medium">{GAMES_PAGE_TEXTS[locale].spotlight}</p>
        <h2>
          <GameLogo game={game} className="max-h-20 max-w-56 md:max-h-28 md:max-w-80" />
        </h2>
        {game.description && (
          <p lang={game.description.language} dir="auto" className="line-clamp-3 max-w-lg text-pretty text-foreground/90 max-sm:text-sm">
            {game.description.text}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button asChild size="lg">
            <a href={game.href} data-game={game.slug} aria-label={`${play}, ${game.name}`}>
              <HugeiconsIcon icon={PlayIcon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
              {play}
            </a>
          </Button>
          <span className="text-sm text-foreground/90">{game.facts.join(" · ")}</span>
        </div>
      </div>
    </section>
  )
}
