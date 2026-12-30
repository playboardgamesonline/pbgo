import { HoverLink as Link } from "@/components/hover-link"
import { ordinal, profilePath, tagText, type PlayedGame, type TimeFormat } from "@pbgo/accounts"
import { initials } from "@pbgo/ui/friends"
import { Avatar, AvatarFallback, AvatarImage } from "@pbgo/ui/platform/avatar"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@pbgo/ui/platform/hover-card"
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "@pbgo/ui/platform/item"
import { Separator } from "@pbgo/ui/platform/separator"
import { UserCard } from "@pbgo/ui/platform/user-card"
import { pointsLabel, pointsTone } from "@pbgo/ui/results"
import type { PlayerRecord, SeatedPlayer } from "@pbgo/ui/tables"
import { cn } from "@pbgo/ui/utils"
import { gameDate } from "@/lib/account-data"
import { Duration, PaceFact, PlayerCount, paceLabel } from "./played-game-bits"
import type { SiteLocale } from "@/lib/i18n/locales"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"
import { uiWordsOf } from "@/lib/i18n/ui-words"

/** How many of the others at a table are drawn as pictures: a table has ten seats at the most, and a row is not the place to list them. */
const PICTURES_MAX = 6

/** Where the visitor came, with the score after it in brackets: quiet, and on one line. */
const PLACE = "text-sm whitespace-nowrap text-muted-foreground"

/** The picture of a game, from the catalog's route (the game's icon): the first letters of its name when the game has none, with no outline round it (the owner, 2026-12-19: the picture is its own edge). A tile (`rounded-tile`), never a circle: only the picture of a person is round. 2.5rem unless `className` gives it another size. */
export function GameThumb({ slug, name, className }: { slug: string; name: string; className?: string }) {
  return (
    <Avatar className={cn("size-10 rounded-tile after:hidden", className)}>
      <AvatarImage src={`/api/catalog/${slug}/icon`} alt="" className="rounded-tile" />
      <AvatarFallback className="rounded-tile text-xs">{name.slice(0, 2).toUpperCase()}</AvatarFallback>
    </Avatar>
  )
}

/** How a finished game ended, as a badge: solid for a win, quiet for a loss, outlined for a draw. */
function ResultBadge({ result, locale }: { result: NonNullable<PlayedGame["result"]>; locale: SiteLocale }) {
  const words = PROFILE_TEXTS[locale].result
  return result === "won" ? <Badge>{words.won}</Badge> : result === "lost" ? <Badge variant="secondary">{words.lost}</Badge> : <Badge variant="outline">{words.draw}</Badge>
}

/** The others at a table, as pictures in a row that overlap: under the pointer each opens the card of the player (`UserCard`, the one of a table's seats, here with no tag), and a picture of an account leads to their profile (PLT-39), which is what a touch reaches. Their names are for screen readers. At most `PICTURES_MAX` are drawn and the rest are counted. */
function Opponents({ opponents, label }: { opponents: PlayedGame["opponents"]; label: string }) {
  const shown = opponents.slice(0, PICTURES_MAX)
  return (
    <ul aria-label={label} className="flex items-center -space-x-2">
      {shown.map((opponent, index) => {
        const href = opponent.handle ? profilePath(opponent.handle, "history") : null
        const picture = (
          <Avatar className="size-7 ring-2 ring-(color:--cutout)">
            {opponent.avatarUrl && <AvatarImage src={opponent.avatarUrl} alt="" referrerPolicy="no-referrer" />}
            <AvatarFallback className="text-xs">{initials(opponent.nickname)}</AvatarFallback>
          </Avatar>
        )
        const trigger = href ? (
          <Link href={href} className="ph-no-capture block rounded-full outline-none focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/30">
            {picture}
            <span className="ph-mask sr-only">{opponent.nickname}</span>
          </Link>
        ) : (
          <span className="block">
            {picture}
            <span className="ph-mask sr-only">{opponent.nickname}</span>
          </span>
        )
        const player: SeatedPlayer = {
          name: opponent.nickname,
          tag: opponent.handle ? tagText(opponent.handle.tag) : null,
          avatarUrl: opponent.avatarUrl ?? null,
          record: (opponent.record as PlayerRecord | null | undefined) ?? null,
          href,
        }
        return (
          <li key={index}>
            <HoverCard>
              <HoverCardTrigger asChild>{trigger}</HoverCardTrigger>
              <HoverCardContent>
                <UserCard player={player} showTag={false} />
              </HoverCardContent>
            </HoverCard>
          </li>
        )
      })}
      {opponents.length > shown.length && <li className="pl-3 text-xs text-muted-foreground">+{opponents.length - shown.length}</li>}
    </ul>
  )
}

/**
 * What everybody had when a game that nobody finished stopped, on a line of its own: the member first, the others by seat, with no order of merit, since the lowest score is the best in some games. A score that the whole table shares is said once. Nothing for a game whose
 * scores are secret until its end.
 */
function ScoresAtStop({ game, owner, locale }: { game: PlayedGame; owner: string; locale: SiteLocale }) {
  const t = PROFILE_TEXTS[locale]
  const scores = [{ name: owner, score: game.score }, ...game.opponents.map(({ nickname, score }) => ({ name: nickname, score }))].flatMap(({ name, score }) => (score === undefined ? [] : [{ name, score }]))
  if (scores.length === 0) return null
  const shared = scores.length > 1 && scores.every(({ score }) => score === scores[0]!.score)
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm text-muted-foreground tabular-nums">
      <span className="text-xs">{t.scoreAtStop}</span>
      {shared ? (
        <span className="text-foreground">{t.points(scores[0]!.score)}</span>
      ) : (
        <ul aria-label={t.scoreAtStop} className="contents">
          {scores.map(({ name, score }, index) => (
            <li key={index} className="flex max-w-full items-baseline gap-1.5">
              <span className="ph-mask truncate">{name}</span>
              <span className="shrink-0 text-foreground">{t.points(score)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * One game of a visitor, as a row, in the language of the recent games of a game's page (`GamePlayerBar`, which shares its small facts: `played-game-bits.tsx`): the game with how its table counted ("Ranked", gold, or "Normal"), under it when it was played (the time written
 * as the member chose, `timeFormat`), how long it lasted, the speed and the expansions it was played with, on one baseline; at the right how many sat at the table with their pictures (the others: no names here, their card is under the pointer), a line, then where
 * the visitor came with the score after it in brackets where the game counts points ("1st (32pts)"), and the rank points it gave or took. A game in progress (its table, and a button to go back to it) has none of that yet; a game with no place (played together) says how it ended instead.
 * A game that was given up before its end says "Unfinished" in place of how its table counted, and the scores of the moment it stopped under its facts (`ScoresAtStop`); `owner` is what the member is called there, for a list that somebody else reads ("You" without it).
 */
export function GameRecord({ game, timeFormat = "auto", locale = "en", owner }: { game: PlayedGame; timeFormat?: TimeFormat; locale?: SiteLocale; owner?: string }) {
  const t = PROFILE_TEXTS[locale]
  const words = uiWordsOf(locale)
  const placeOf = (rank: number) => (locale === "en" ? ordinal(rank) : words.ordinal(rank))
  const players = game.playerCount ?? game.opponents.length + 1
  // The score of a game that counts points, in brackets after where the visitor came: "1st (32pts)"
  const score = game.score !== undefined ? t.score(game.score) : null
  const unfinished = game.state === "unfinished"
  const hasResult = game.rank !== undefined || game.result !== undefined || score !== null || game.points !== undefined
  return (
    <Item size="sm">
      <ItemMedia>
        <GameThumb slug={game.slug} name={game.name} />
      </ItemMedia>
      {/* The text keeps at least this much room: where the card is narrower, the result goes under it, instead of squeezing the name of the game into three lines */}
      <ItemContent className="min-w-52">
        <ItemTitle className="line-clamp-none flex flex-wrap">
          <Link href={`/game/${game.slug}`} className="hover:underline">
            {game.name}
          </Link>
          {game.ranked !== undefined && <Badge variant={game.ranked ? "ranked" : "secondary"}>{words.modes[game.ranked ? "ranked" : "normal"]}</Badge>}
          {unfinished && <Badge variant="outline">{t.unfinished}</Badge>}
          {game.table && <span className="text-muted-foreground">· {t.table(game.table)}</span>}
        </ItemTitle>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
          <time dateTime={game.playedAt}>{gameDate(game.playedAt, timeFormat, locale)}</time>
          {game.durationSeconds !== undefined && <Duration seconds={game.durationSeconds} locale={locale} />}
          {game.pace !== undefined && <PaceFact value={game.pace} label={paceLabel(game.pace, locale)} className="text-xs" />}
          {game.expansions && game.expansions.length > 0 && (
            <span className="max-w-full truncate text-xs" title={game.expansions.join(", ")}>
              + {game.expansions.join(", ")}
            </span>
          )}
        </div>
        {unfinished && <ScoresAtStop game={game} owner={owner ?? t.you} locale={locale} />}
      </ItemContent>
      <ItemActions className="gap-3">
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <PlayerCount count={players} locale={locale} />
          {game.opponents.length > 0 && <Opponents opponents={game.opponents} label={t.players} />}
        </span>
        {game.state === "in-progress" ? (
          <>
            <Badge variant="secondary">{t.inProgress}</Badge>
            {game.table && (
              <Button size="sm" asChild>
                <Link href={`/${game.slug}/game/${game.table}`}>{t.rejoin}</Link>
              </Button>
            )}
          </>
        ) : (
          hasResult &&
          !unfinished && (
            <>
              <Separator orientation="vertical" className="data-vertical:h-6 data-vertical:self-center" />
              {game.rank !== undefined ? (
                <span className={PLACE}>{score === null ? placeOf(game.rank) : `${placeOf(game.rank)} ${score}`}</span>
              ) : (
                <>
                  {game.result && <ResultBadge result={game.result} locale={locale} />}
                  {score !== null && <span className={PLACE}>{score}</span>}
                </>
              )}
              {game.points !== undefined && (
                <Badge variant={pointsTone(game.points)} dir="ltr" className="tabular-nums">
                  {pointsLabel(game.points)}
                </Badge>
              )}
            </>
          )
        )}
      </ItemActions>
    </Item>
  )
}
