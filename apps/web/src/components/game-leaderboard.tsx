import { useId } from "react"
import { Leaderboard } from "@pbgo/ui/platform/leaderboard"
import { LEADERBOARD_SIZE, type GameStandings } from "@/lib/game-activity"
import { leaderboardRow } from "@/lib/game-activity-props"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import type { SiteLocale } from "@/lib/i18n/locales"
import { uiWordsOf } from "@/lib/i18n/ui-words"

// The best players of a game, on its page, on the right of its tournaments: its leaderboard, which scrolls through the first hundred (`LEADERBOARD_SIZE`) in a card of 44rem at the most, the signed-in visitor's own row marked on it or after it and always in view, and an empty
// state while nobody is on the board (`getStandings`: a player is on it from their first ranked game, `board_min_games()` of migration 0019).

export function GameLeaderboard({ standings, className, locale = "en" }: { standings: GameStandings; className?: string; locale?: SiteLocale }) {
  const headingId = useId()
  const t = GAME_PAGE_TEXTS[locale]
  const words = uiWordsOf(locale).leaderboard
  return (
    <section aria-labelledby={headingId} className={className}>
      <h2 id={headingId} className="mb-6 font-heading text-2xl">
        {t.leaderboard}
      </h2>
      <Leaderboard
        rows={standings.top.map(leaderboardRow)}
        you={standings.viewer && leaderboardRow(standings.viewer)}
        size={LEADERBOARD_SIZE}
        className="max-h-176"
        label={words.label}
        emptyTitle={t.boardEmptyTitle}
        emptyDescription={t.boardEmptyDescription}
      />
    </section>
  )
}
