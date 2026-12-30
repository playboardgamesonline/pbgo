import Link from "next/link"
import { Badge } from "@pbgo/ui/platform/badge"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { cn } from "@pbgo/ui/utils"
import { Sparkline } from "../../components/admin/charts"
import { BarList, Delta } from "../../components/admin/figures"
import { GameMark } from "../../components/admin/game-switcher"
import { CountUp, PeriodContent, PeriodPicker, PeriodScope } from "../../components/admin/motion"
import { adminHref, GAMEMASTER_PATH } from "../../lib/admin-nav"
import type { GameEntry } from "../../lib/binding"
import { type GameCompare, compareGames } from "../../lib/game-compare"
import { change, type GameRow, gamesOf } from "../../lib/gamemaster-analytics"
import { duration, type Period, PERIODS, percent } from "../../lib/gamemaster-stats"
import { FEW_ANSWERS, gameScores, type Score } from "../../lib/survey-scores"
import { loadNow, type Now } from "../../server/dashboard"
import { loadRows } from "../../server/dashboard-rows"
import { loadGameSignals, loadPostHogPeriod, loadSurveys, posthogConfigured } from "../../server/posthog"
import { CompareSection, gameTitle } from "./platform-insights"
import { failed, NUM, PlatformFrame, POSTHOG_MISSING, Section, settle, Unavailable } from "./platform"

/*
 * `/gamemaster/games`: a card for each game that is live or was played, with what it did over the period, then the games side by side in
 * one table and the games to come that people ask for. The games played come from the database; the tables left before their end, the
 * searches, the views of the page and the marks from PostHog.
 */

const ONE = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
/** A share of fewer people than this is written in grey: one person moves it by more than ten points. */
const FEW = 10

export async function GamesPage({ games, period }: { games: readonly GameEntry[]; period: Period }) {
  const at = new Date()
  const connected = posthogConfigured()
  const [rows, now, signals, pages, surveys] = await Promise.all([
    settle(() => loadRows(at)),
    settle(() => loadNow(at)),
    connected ? settle(() => loadGameSignals(period.hours / 24)) : null,
    connected
      ? settle(() =>
          loadPostHogPeriod(
            period.hours,
            games.map((g) => g.slug),
            30,
          ),
        )
      : null,
    connected ? settle(loadSurveys) : null,
  ])
  const names = new Map(games.map((g) => [g.slug, g.name]))
  const base = `${GAMEMASTER_PATH}/games`
  return (
    <PlatformFrame games={games} page="games">
      <PeriodScope>
        <div className="flex flex-col gap-8">
          {!connected && <Unavailable title="PostHog is not connected" detail={POSTHOG_MISSING} />}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg">{period.long}</h2>
              <p className="text-sm text-muted-foreground">The most played first, each against the {period.label} before. A share of fewer than {FEW} people is in grey.</p>
            </div>
            <PeriodPicker current={period.key} options={PERIODS.map((p) => ({ key: p.key, label: p.label, href: p.key === "30d" ? base : `${base}?period=${p.key}` }))} />
          </div>
          <PeriodContent className="flex flex-col gap-8">
            {failed(rows) ? (
              <Unavailable title="The database could not be read" detail={rows.error} />
            ) : (
              <>
                <GameCards
                  games={games}
                  rows={gamesOf(rows, period, at.getTime())}
                  compared={compareGames(rows.results, signals && !failed(signals) ? signals : null, signals && !failed(signals) ? signals.search : null, at.getTime() - period.hours * 3600_000, at.getTime())}
                  scores={surveys && !failed(surveys) ? new Map(gameScores(surveys.answers, surveys.asked).map((s) => [s.game, s])) : new Map()}
                  views={new Map(pages && !failed(pages) ? pages.gamePages.map((g) => [g.game, g.views]) : [])}
                  now={failed(now) ? null : now}
                />
                <CompareSection rows={rows} signals={signals} at={at.getTime()} names={names} days={period.hours / 24} />
              </>
            )}
            {pages && failed(pages) && <Unavailable title="PostHog could not be read: no views of the pages and no games asked for" detail={pages.error} />}
            {pages && !failed(pages) && (
              <Section title="Games they want next" description="Asks for a game that is not playable yet, in the period">
                <Card>
                  <CardContent>
                    <BarList rows={pages.wanted.slice(0, 12).map((w) => ({ key: w.game, label: gameTitle(w.game, names), value: w.count }))} empty="Nobody asked for a game to come." />
                  </CardContent>
                </Card>
              </Section>
            )}
          </PeriodContent>
        </div>
      </PeriodScope>
    </PlatformFrame>
  )
}

function GameCards({ games, rows, compared, scores, views, now }: { games: readonly GameEntry[]; rows: GameRow[]; compared: GameCompare[]; scores: ReadonlyMap<string, Score>; views: ReadonlyMap<string, number>; now: Now | null }) {
  const row = new Map(rows.map((r) => [r.game, r]))
  const compare = new Map(compared.map((c) => [c.game, c]))
  const shown = games
    .filter((g) => g.live || row.has(g.slug))
    .map((g, i) => ({ game: g, row: row.get(g.slug) ?? null, i }))
    .sort((a, b) => (b.row?.finished ?? 0) - (a.row?.finished ?? 0) || a.i - b.i)
  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {shown.map(({ game, row }) => (
        <GameCard key={game.slug} game={game} row={row} compare={compare.get(game.slug) ?? null} score={scores.get(game.slug) ?? null} views={views.get(game.slug) ?? null} now={now?.games[game.slug] ?? null} />
      ))}
    </div>
  )
}

function GameCard({ game, row, compare, score, views, now }: { game: GameEntry; row: GameRow | null; compare: GameCompare | null; score: Score | null; views: number | null; now: { playing: number; lobbies: number } | null }) {
  const played = row?.finished ?? 0
  const players = compare?.players ?? 0
  const share = (value: number | null | undefined, of: number) => ({ value: value === null || value === undefined ? "—" : `${value}%`, grey: of < FEW })
  const figures: { label: string; value: string; grey?: boolean; hint: string }[] = [
    { label: "Players", value: NUM.format(players), hint: "Different people who finished a game: a member by their account, a guest by their nickname" },
    { label: "Hours", value: NUM.format(Math.round(row?.playerHours ?? 0)), hint: "Each game's length times its players" },
    { label: "Mean length", value: duration(row?.meanDurationS ?? null), hint: "From the first move to the end" },
    { label: "At a table", value: row?.meanPlayers ? ONE.format(row.meanPlayers) : "—", hint: "Players at a table, on average" },
    { label: "Play it again", ...share(compare?.replay, players), hint: "Players who finished it twice or more, the same evening or not" },
    { label: "Another day", ...share(compare?.comeBack, players), hint: "Players who finished it on two different days" },
    { label: "Left early", ...share(compare?.left, compare?.began ?? 0), hint: `Of the ${NUM.format(compare?.began ?? 0)} tables that began, those left before the end` },
    { label: "Mark", value: score?.mean ? `${ONE.format(score.mean)}/5` : "—", grey: (score?.answers ?? 0) < FEW_ANSWERS, hint: score ? `${NUM.format(score.answers)} answers for ${NUM.format(score.asked)} questions at the end of a game, since the beginning` : "Nobody was asked yet" },
  ]
  const foot = [
    views !== null && `${NUM.format(views)} views of its page`,
    compare && compare.searches > 0 && `${NUM.format(compare.searches)} searches, ${compare.found ?? 0}% found a table`,
    row && row.ranked > 0 && `${percent(row.ranked, played)}% ranked`,
  ].filter(Boolean)
  return (
    <Card className="gap-4 pb-0">
      <CardHeader>
        <CardTitle className="flex min-w-0 items-center gap-2.5">
          <GameMark game={game} />
          <Link href={adminHref(game.slug, "monitoring/games")} prefetch={false} className="truncate underline-offset-4 hover:underline">
            {game.name}
          </Link>
          {!game.live ? <Badge variant="outline">Not live</Badge> : game.beta ? <Badge variant="secondary">Beta</Badge> : null}
        </CardTitle>
        {now && (now.playing > 0 || now.lobbies > 0) && (
          <CardAction>
            <Badge variant="secondary" className="tabular-nums">
              {now.playing ? `${now.playing} playing now` : `${now.lobbies} waiting now`}
            </Badge>
          </CardAction>
        )}
        <CardDescription className="flex items-baseline gap-2 pt-2">
          <span className="font-heading text-3xl leading-none text-foreground tabular-nums">
            <CountUp value={played} />
          </span>
          <span>{played === 1 ? "game played" : "games played"}</span>
          <Delta value={change(played, row?.previous ?? 0)} previous={row?.previous ?? 0} />
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <dl className="grid grid-cols-4 gap-x-3 gap-y-4">
          {figures.map((f) => (
            <div key={f.label} className="flex min-w-0 flex-col gap-1" title={f.hint}>
              <dt className="truncate text-xs text-muted-foreground">{f.label}</dt>
              <dd className={cn("truncate tabular-nums", f.grey && "text-muted-foreground")}>{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-muted-foreground tabular-nums">{foot.length ? foot.join(" · ") : "\u00a0"}</p>
      </CardContent>
      {played > 0 ? <Sparkline data={row!.series} className="h-12" /> : <div className="h-12" />}
    </Card>
  )
}
