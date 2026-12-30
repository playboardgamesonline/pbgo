import Link from "next/link"
import { Badge } from "@pbgo/ui/platform/badge"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { cn } from "@pbgo/ui/utils"
import { Donut } from "../../components/admin/donut"
import { BarList, Delta, MiniBars } from "../../components/admin/figures"
import { GameMark } from "../../components/admin/game-switcher"
import { ToneSign, ToneTile } from "../../components/admin/health"
import { CountUp, Fill, PeriodContent, PeriodPicker, PeriodScope } from "../../components/admin/motion"
import { adminHref, GAMEMASTER_PATH } from "../../lib/admin-nav"
import type { GameEntry } from "../../lib/binding"
import { type GameCompare, compareGames } from "../../lib/game-compare"
import { DONUT_PARTS, topOf } from "../../lib/audience"
import { change, type GameRow, gamesOf } from "../../lib/gamemaster-analytics"
import { FEW_TABLES, issuesOf, LEFT_BAD, LEFT_WATCH, leftOverall, leftTone, MARK_BAD, MARK_GOOD, markTone } from "../../lib/game-health"
import { duration, type Period, PERIODS, percent } from "../../lib/gamemaster-stats"
import { FEW_ANSWERS, gameScores, type Score } from "../../lib/survey-scores"
import { loadNow, type Now } from "../../server/dashboard"
import { loadRows } from "../../server/dashboard-rows"
import { loadGameSignals, loadPostHogPeriod, loadSurveys, posthogConfigured } from "../../server/posthog"
import { CompareSection, gameTitle } from "./platform-insights"
import { failed, NUM, PlatformFrame, POSTHOG_MISSING, Section, settle, Unavailable } from "./platform"

/*
 * `/gamemaster/games`: a card for each game that is live or was played, with what it did over the period, under what they are together
 * (their share of the games, the tables left early, the marks, what needs a look), then the games side by side in one table and the games to come that people ask for. The games played come from the database; the tables left before their end, the
 * searches, the views of the page and the marks from PostHog.
 */

const ONE = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
type Scores = ReadonlyMap<string, Score>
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
  const read = signals && !failed(signals) ? signals : null
  const played = failed(rows) ? [] : gamesOf(rows, period, at.getTime())
  const compared = failed(rows) ? [] : compareGames(rows.results, read, read?.search ?? null, at.getTime() - period.hours * 3600_000, at.getTime())
  const scores: Scores = new Map(surveys && !failed(surveys) ? gameScores(surveys.answers, surveys.asked).map((s) => [s.game, s]) : [])
  return (
    <PlatformFrame games={games} page="games">
      <PeriodScope>
        <div className="flex flex-col gap-8">
          {!connected && <Unavailable title="PostHog is not connected" detail={POSTHOG_MISSING} />}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg">{period.long}</h2>
              <p className="text-sm text-muted-foreground">The most played first, each against the {period.label} before. A colour that rests on few tables or answers is faint.</p>
            </div>
            <PeriodPicker current={period.key} options={PERIODS.map((p) => ({ key: p.key, label: p.label, href: p.key === "30d" ? base : `${base}?period=${p.key}` }))} />
          </div>
          <PeriodContent className="flex flex-col gap-8">
            {failed(rows) ? (
              <Unavailable title="The database could not be read" detail={rows.error} />
            ) : (
              <>
                <Overview rows={played} compared={compared} scores={scores} names={names} />
                <GameCards games={games} rows={played} compared={compared} scores={scores} views={new Map(pages && !failed(pages) ? pages.gamePages.map((g) => [g.game, g.views]) : [])} now={failed(now) ? null : now} />
                <CompareSection rows={rows} signals={signals} at={at.getTime()} names={names} days={period.hours / 24} scores={scores} />
              </>
            )}
            {pages && failed(pages) && <Unavailable title="PostHog could not be read: no views of the pages and no games asked for" detail={pages.error} />}
            {pages && !failed(pages) && (
              <Section title="Games they want next" description="Asks for a game that is not playable yet, in the period">
                <Card>
                  <CardContent>
                    <BarList rows={pages.wanted.slice(0, 12).map((w) => ({ key: w.game, label: <Game slug={w.game} names={names} />, value: w.count }))} fill="bg-series-1/25" empty="Nobody asked for a game to come." />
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

/** A game by its icon and its name; one to come is in the catalog and not in the registry. */
const Game = ({ slug, names }: { slug: string; names: ReadonlyMap<string, string> }) => (
  <span className="flex min-w-0 items-center gap-2.5">
    <GameMark game={{ name: gameTitle(slug, names), slug }} />
    <span className="truncate">{gameTitle(slug, names)}</span>
  </span>
)

/** How many of the figures that are not good are listed. */
const ISSUES = 5

/** Every game together: which ones are played, how many tables are left and how they are liked, then what is wrong. */
function Overview({ rows, compared, scores, names }: { rows: GameRow[]; compared: GameCompare[]; scores: Scores; names: ReadonlyMap<string, string> }) {
  const left = leftOverall(compared)
  const all = [...scores.values()]
  const answers = all.reduce((n, s) => n + s.answers, 0)
  const mean = answers ? all.reduce((n, s) => n + (s.mean ?? 0) * s.answers, 0) / answers : null
  const issues = issuesOf(compared, scores)
  const parts = topOf(
    rows.filter((r) => r.finished > 0).map((r) => ({ key: r.game, people: r.finished })),
    DONUT_PARTS + 1,
  )
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle>What is played</CardTitle>
          <CardDescription>{NUM.format(rows.reduce((n, r) => n + r.finished, 0))} games played to their end</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-1 items-center">
          <Donut
            className="w-full"
            parts={parts.map((p) => ({ key: p.key, label: p.key === "other" ? "Others" : gameTitle(p.key, names), value: p.people, rest: p.key === "other", icon: p.key === "other" ? undefined : <GameMark game={{ name: gameTitle(p.key, names), slug: p.key }} className="size-5" /> }))}
            empty="No game was played."
          />
        </CardContent>
      </Card>
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>How it goes</CardTitle>
          <CardDescription>Every game together</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col justify-between gap-3 nest-4xl/6 pt-0 pb-0">
          <ToneTile label="Left early" value={left.share === null ? "—" : `${left.share}%`} tone={leftTone(left.share)} faint={left.ended < FEW_TABLES} share={left.share ?? 0} note={`${NUM.format(left.left)} of ${NUM.format(left.ended)} tables`} title={LEFT_HINT} />
          <ToneTile label="Mark" value={mean === null ? "—" : `${ONE.format(mean)}/5`} tone={markTone(mean)} faint={answers < FEW_ANSWERS} share={((mean ?? 0) / 5) * 100} note={`${NUM.format(answers)} answers since the beginning`} title={MARK_HINT} />
        </CardContent>
      </Card>
      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle>Needs a look</CardTitle>
          <CardDescription>
            The worst first, from {FEW_TABLES} tables or {FEW_ANSWERS} answers
          </CardDescription>
        </CardHeader>
        <CardContent>
          {issues.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Nothing is wrong.</p>
          ) : (
            <ul className="flex flex-col divide-y text-sm">
              {issues.slice(0, ISSUES).map((i) => (
                <li key={`${i.game}-${i.kind}`} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                  <span className="min-w-0 flex-1">
                    <Game slug={i.game} names={names} />
                  </span>
                  <span className="shrink-0 tabular-nums" title={i.kind === "left" ? `Of ${i.of} tables` : `${i.of} answers`}>
                    {i.kind === "left" ? `${i.value}% left early` : `Mark of ${ONE.format(i.value)}`}
                  </span>
                  <ToneSign tone={i.tone} />
                </li>
              ))}
              {issues.length > ISSUES && <li className="pt-2 text-xs text-muted-foreground">And {issues.length - ISSUES} more, in colour below</li>}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

const LEFT_HINT = `Tables that began and were left before the end. Green up to ${LEFT_WATCH}%, gold up to ${LEFT_BAD}%, red over it.`
const MARK_HINT = `What players give at the end of a game. Green from ${MARK_GOOD}, gold from ${MARK_BAD}, red under it.`

function GameCards({ games, rows, compared, scores, views, now }: { games: readonly GameEntry[]; rows: GameRow[]; compared: GameCompare[]; scores: Scores; views: ReadonlyMap<string, number>; now: Now | null }) {
  const row = new Map(rows.map((r) => [r.game, r]))
  const compare = new Map(compared.map((c) => [c.game, c]))
  const shown = games
    .filter((g) => g.live || row.has(g.slug))
    .map((g, i) => ({ game: g, row: row.get(g.slug) ?? null, i }))
    .sort((a, b) => (b.row?.finished ?? 0) - (a.row?.finished ?? 0) || a.i - b.i)
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {shown.map(({ game, row }) => (
        <GameCard key={game.slug} game={game} row={row} compare={compare.get(game.slug) ?? null} score={scores.get(game.slug) ?? null} views={views.get(game.slug) ?? null} now={now?.games[game.slug] ?? null} />
      ))}
    </div>
  )
}

function GameCard({ game, row, compare, score, views, now }: { game: GameEntry; row: GameRow | null; compare: GameCompare | null; score: Score | null; views: number | null; now: { playing: number; lobbies: number } | null }) {
  const played = row?.finished ?? 0
  const players = compare?.players ?? 0
  const figures = [
    { label: "Players", value: NUM.format(players), hint: "Different people who finished a game: a member by their account, a guest by their nickname" },
    { label: "Hours", value: NUM.format(Math.round(row?.playerHours ?? 0)), hint: "Each game's length times its players" },
    { label: "Length", value: duration(row?.meanDurationS ?? null), hint: "From the first move to the end, on average" },
    { label: "At a table", value: row?.meanPlayers ? ONE.format(row.meanPlayers) : "—", hint: "Players at a table, on average" },
  ]
  const shares = [
    { label: "Play it again", value: compare?.replay ?? null, hint: "Players who finished it twice or more, the same evening or not" },
    { label: "Another day", value: compare?.comeBack ?? null, hint: "Players who finished it on two different days" },
  ]
  const foot = [
    views !== null && `${NUM.format(views)} views`,
    compare && compare.searches > 0 && `${NUM.format(compare.searches)} ${compare.searches === 1 ? "search" : "searches"}, ${compare.found ?? 0}% found`,
    row && row.ranked > 0 && `${percent(row.ranked, played)}% ranked`,
  ].filter(Boolean)
  return (
    <Card className="gap-4">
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
            <Badge variant="success" className="tabular-nums">
              {now.playing ? `${now.playing} playing` : `${now.lobbies} waiting`}
            </Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <div className="flex shrink-0 flex-col gap-1.5">
            <span className="flex items-baseline gap-2">
              <span className="font-heading text-4xl leading-none">
                <CountUp value={played} />
              </span>
              <Delta value={change(played, row?.previous ?? 0)} previous={row?.previous ?? 0} />
            </span>
            <span className="text-xs text-muted-foreground">{played === 1 ? "game played" : "games played"}</span>
          </div>
          {played > 0 && <MiniBars data={row!.series} unit="game" className="h-12 max-w-44 flex-1" />}
        </div>
        <div className="grid grid-cols-2 gap-3 nest-4xl/6 p-0">
          <ToneTile label="Left early" value={compare?.left == null ? "—" : `${compare.left}%`} tone={leftTone(compare?.left ?? null)} faint={(compare?.endedTables ?? 0) < FEW_TABLES} share={compare?.left ?? 0} note={compare?.endedTables ? `${NUM.format(compare.leftTables)} of ${NUM.format(compare.endedTables)} tables` : "No table yet"} title={LEFT_HINT} />
          <ToneTile label="Mark" value={score?.mean ? `${ONE.format(score.mean)}/5` : "—"} tone={markTone(score?.mean ?? null)} faint={(score?.answers ?? 0) < FEW_ANSWERS} share={((score?.mean ?? 0) / 5) * 100} note={score?.asked ? `${NUM.format(score.answers)} of ${NUM.format(score.asked)} answered` : "Nobody asked yet"} title={MARK_HINT} />
        </div>
        <ul className="flex flex-col gap-2 text-xs">
          {shares.map((s) => (
            <li key={s.label} className="flex items-center gap-3" title={s.hint}>
              <span className="w-20 shrink-0 text-muted-foreground">{s.label}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <Fill className={cn("h-full rounded-full bg-series-1", players < FEW && "opacity-50")} percent={s.value ?? 0} />
              </span>
              <span className={cn("w-9 text-right text-sm tabular-nums", players < FEW && "text-muted-foreground")}>{s.value === null ? "—" : `${s.value}%`}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-auto grid grid-cols-4 gap-3 border-t pt-4">
          {figures.map((f) => (
            <div key={f.label} className="flex min-w-0 flex-col gap-1" title={f.hint}>
              <dt className="truncate text-xs text-muted-foreground">{f.label}</dt>
              <dd className="truncate text-sm tabular-nums">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="truncate text-xs text-muted-foreground tabular-nums">{foot.length ? foot.join(" · ") : "\u00a0"}</p>
      </CardContent>
    </Card>
  )
}
