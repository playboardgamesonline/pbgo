import { HoverLink as Link } from "@/components/hover-link"
import { figuresOf, type ProfileDetails, type TimeFormat } from "@pbgo/accounts"
import { getCatalog } from "@pbgo/catalog/server"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@pbgo/ui/platform/empty"
import type { MemberCareer } from "@pbgo/core/server/standings"
import { CareerActivity, CareerPartners, CareerSection } from "@/components/career-parts"
import { GameRecord } from "@/components/game-record"
import { FavoriteGames, type FavoriteGame } from "@/components/profile-favorites"
import { hasAbout, ProfileAbout } from "@/components/profile-about"
import { Zones, type PodiumPlace } from "@/components/profile-zones"
import { gameThumb } from "@/lib/game-thumb"
import type { MemberGames } from "@/lib/member-games"
import type { ProfileFriend } from "@/lib/profile-friends"
import { playtimePodium, winRatePodium } from "@/lib/profile-podiums"
import type { SiteLocale } from "@/lib/i18n/locales"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"
import { uiWordsOf } from "@/lib/i18n/ui-words"

type ProfileSectionsProps = {
  /** What the member says of themselves: the bio and the languages stand at the left of the favourite games they picked. */
  details: ProfileDetails
  /** Their games, records and ranks; null when the member keeps them private and the visitor is somebody else. */
  games: MemberGames | null
  /** What they played over the last weeks and the people they play with, null when the games are. */
  career: MemberCareer | null
  /** The profile is private and the visitor is no friend of theirs: the page says so, and nothing else. */
  closed?: boolean
  /** The visitor is the member: an empty profile leads to the games, and a member who hides their games is told so. */
  own: boolean
  /** What the member goes by, for the games that name everybody at the table when somebody else reads them. */
  nickname?: string
  /** The member chose to show no games to the others: said to them on their own page, where they see everything. */
  hideHistory: boolean
  /** The member chose that only their friends see the page: said to them on their own page. */
  privateProfile: boolean
  /** The member's friends, for their own page only: another visitor never sees a list of friends. Null or absent: no zone (null where they could not be read). */
  friends?: readonly ProfileFriend[] | null
  /** How many of the latest games are listed. */
  recent: number
  /** Where the whole history is, for the member's own page. */
  allGamesHref?: string
  timeFormat?: TimeFormat
  /** The language of the visitor's settings (`memberLocale`). */
  locale?: SiteLocale
}

/**
 * What a profile says under its head, the same on their own page and on anybody's: the bio in a card of its own with the languages they speak under it, and a card of the favourite games they picked just at its right, whose rank and record are one hover away; the figures in zones (the playtime with a podium of the games
 * they spent the most time at, the win rate with a podium of the games they win the most often and, on their own page, their friends); then, side by side from `lg`, the calendar of what they played with the people they play with, and the latest games with their opponents (each with an account links to their profile). The games are the recorded ones (PLT-13). When the member
 * hides their games, another visitor sees the bio, the favourites with no card on them and a line that says so. The member sees everything, with a note that the others do not. A member who has played nothing has an empty state in place of the games.
 */
export async function ProfileSections({ details, games, career, closed = false, own, nickname, hideHistory, privateProfile, friends, recent, allGamesHref, timeFormat, locale = "en" }: ProfileSectionsProps) {
  const t = PROFILE_TEXTS[locale]
  if (closed) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{t.closedTitle}</EmptyTitle>
          <EmptyDescription>{t.closedText}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  const { entries } = await getCatalog(locale)
  const catalog = new Map(entries.map((entry) => [entry.slug, entry]))
  const recordOf = new Map((games?.perGame ?? []).map((row) => [row.slug, row]))
  const rankIn = new Map((games?.ranks ?? []).map((entry) => [entry.slug, entry.rank]))
  // The games the member picked, in the order they put them. A game that is not in the catalog any more has no picture to draw: it is left out of the row (and of the podiums), and its slug stays in the profile until the member changes the list
  const favorites = details.favoriteGames.flatMap((slug): FavoriteGame[] => {
    const entry = catalog.get(slug)
    if (!entry) return []
    const row = recordOf.get(slug)
    // What they did at a game is their games': left out where the visitor may not see them
    return [{ slug, name: entry.game.name, picture: gameThumb(entry.game), record: games === null ? null : { played: row?.played ?? 0, wins: row?.wins ?? 0, rank: rankIn.get(slug) ?? null } }]
  })
  // What the member says of themselves: the bio in a card of its own with the languages they speak under it (each a chip with its own fill) and, just at its right (under it below `lg`, where five tiles do not leave the bio its room), a card of the favourite games they picked. Each card is as wide and as tall as
  // what it holds and the whole is aligned to the left, never stretched to the width of the page or to the height of its neighbour: the bio has a least width (a bio of a word is no sliver) and a most that keeps the favourites next to it, and it gives way a little before they leave it
  const about = (hasAbout(details) || favorites.length > 0) && (
    <div className="flex flex-col items-start gap-4 lg:flex-row">
      <ProfileAbout details={details} className="w-full min-w-64 lg:w-auto lg:max-w-md" locale={locale} />
      {favorites.length > 0 && <FavoriteGames games={favorites} className="w-full lg:w-auto lg:shrink-0" locale={locale} />}
    </div>
  )
  if (games === null) {
    return (
      <div className="flex flex-col gap-10">
        {about}
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{t.privateTitle}</EmptyTitle>
            <EmptyDescription>{t.privateText}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }
  const { perGame } = games
  const figures = figuresOf(perGame)
  const placesOf = (podium: ReturnType<typeof playtimePodium>): PodiumPlace[] =>
    podium.flatMap((place) => {
      const entry = catalog.get(place.slug)
      return entry ? [{ ...place, name: entry.game.name, picture: gameThumb(entry.game) }] : []
    })
  const latest = games.games.filter((game) => game.state !== "in-progress").slice(0, recent)

  return (
    <div className="flex flex-col gap-10">
      {own && (privateProfile || hideHistory) && (
        <Alert>
          <AlertDescription>
            {[privateProfile && t.closedNote, hideHistory && t.hiddenNote].filter(Boolean).join(" ")}{" "}
            <Link href="/me/settings/privacy" className="text-foreground underline underline-offset-4">
              {t.hiddenLink}
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {about}

      <Zones figures={figures} playtime={placesOf(playtimePodium(perGame, uiWordsOf(locale)))} winRate={placesOf(winRatePodium(perGame))} friends={friends} locale={locale} />

      {perGame.length === 0 && latest.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{t.noGameTitle}</EmptyTitle>
            <EmptyDescription>{own ? t.noGameOwn : t.noGameOther}</EmptyDescription>
          </EmptyHeader>
          {own && (
            <EmptyContent>
              <Button asChild>
                <Link href="/games">{t.pickGame}</Link>
              </Button>
            </EmptyContent>
          )}
        </Empty>
      )}

      {((career && perGame.length > 0) || latest.length > 0) && (
        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-10 lg:grid-cols-[20rem_minmax(0,1fr)]">
          {career && perGame.length > 0 && (
            <div className="grid min-w-0 grid-cols-1 items-start gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-1 lg:gap-y-8">
              <CareerActivity activity={career.activity} locale={locale} />
              <CareerPartners partners={career.partners} locale={locale} />
            </div>
          )}
          {latest.length > 0 && (
            <CareerSection
              title={t.recentGames}
              note={
                allGamesHref && (
                  <Link href={allGamesHref} className="text-sm underline-offset-4 hover:text-foreground hover:underline">
                    {t.seeAll}
                  </Link>
                )
              }
            >
              <div className="flex flex-col gap-2">
                {latest.map((game) => (
                  <GameRecord key={game.id} game={game} timeFormat={timeFormat} locale={locale} owner={own ? undefined : nickname} />
                ))}
              </div>
            </CareerSection>
          )}
        </div>
      )}
    </div>
  )
}
