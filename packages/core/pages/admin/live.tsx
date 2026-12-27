import { ViewIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { profilePath } from "@pbgo/accounts"
import { redirect } from "next/navigation"
import { Alert, AlertDescription, AlertTitle } from "@pbgo/ui/platform/alert"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { PACES } from "@pbgo/ui/tables"
import { cn } from "@pbgo/ui/utils"
import { AdminShell, PageHeader } from "../../components/admin/admin-shell"
import { GameMark } from "../../components/admin/game-switcher"
import { LiveRefresh } from "../../components/admin/live-refresh"
import { GAMEMASTER_PATH, LIVE_PATH, LOGIN_PATH } from "../../lib/admin-nav"
import type { GameEntry } from "../../lib/binding"
import { isAdmin } from "../../server/admin"
import { newFeedbackCount } from "../../server/dashboard"
import { type LiveOverview, type LiveSeat, type LiveTable, loadLiveOverview } from "../../server/live"
import { switcherGames } from "./games"
import { type LiveCountry, loadLiveCountries, loadSeatPlaces, posthogConfigured } from "../../server/posthog"
import { countryName, type PlayingNow, playingNowOf } from "../../lib/local-hours"
import { Fill, Rise } from "../../components/admin/motion"
import { StatTile } from "../../components/admin/stat-tile"

const NUM = new Intl.NumberFormat("en-GB")
const STATUS: Record<LiveTable["status"], { label: string; variant: "default" | "secondary" | "outline" }> = {
  playing: { label: "Playing", variant: "default" },
  starting: { label: "Starting", variant: "secondary" },
  paused: { label: "Paused", variant: "outline" },
  lobby: { label: "Lobby", variant: "outline" },
  over: { label: "Finished", variant: "outline" },
}

/** "4 min", "1 h 12", "2 d": how long ago, short enough for a cell. */
export function since(iso: string | null, now: number): string {
  if (!iso) return "—"
  const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000))
  if (minutes < 1) return "now"
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ${String(minutes % 60).padStart(2, "0")}`
  return `${Math.floor(hours / 24)} d`
}

export const plural = (n: number, one: string, many = `${one}s`) => `${NUM.format(n)} ${n === 1 ? one : many}`

function Seat({ seat }: { seat: LiveSeat }) {
  const name = seat.tag === null ? seat.nickname : `${seat.nickname}#${String(seat.tag).padStart(4, "0")}`
  return (
    <li className={cn("flex items-center gap-1.5 whitespace-nowrap", seat.left && "text-muted-foreground line-through")}>
      <span
        className={cn("size-1.5 shrink-0 rounded-full", seat.present ? "bg-presence-online" : "bg-muted-foreground/40")}
        title={seat.present ? "Here now" : seat.left ? "Left: the server plays this seat" : "Not seen in the last 2 minutes"}
        aria-hidden
      />
      {seat.tag === null ? (
        <span>{name}</span>
      ) : (
        <a href={profilePath({ nickname: seat.nickname, tag: seat.tag })} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
          {name}
        </a>
      )}
      {!seat.member && <span className="text-xs text-muted-foreground">guest</span>}
      {seat.host && <span className="text-xs text-muted-foreground">host</span>}
    </li>
  )
}

function Kind({ table }: { table: LiveTable }) {
  const pace = PACES.find((p) => p.value === table.pace)?.label
  const parts = [table.ranked ? "Ranked" : "Normal", table.party ? "Group" : table.visibility === "public" ? "Public" : "Private", pace].filter(Boolean)
  return <span className="text-muted-foreground">{parts.join(" · ")}</span>
}

function TablesCard({
  tables,
  names,
  now,
  title,
  description,
  empty,
  dimIdle = false,
}: {
  tables: LiveTable[]
  names: Map<string, string>
  now: number
  title: string
  description: string
  empty: string
  /** Fade the tables nobody sits at now (the live list) */
  dimIdle?: boolean
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {tables.length === 0 ? (
          <p className="text-sm text-muted-foreground">{empty}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Game</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Players</TableHead>
                <TableHead className="text-right">Running</TableHead>
                <TableHead className="text-right">Last move</TableHead>
                <TableHead>
                  <span className="sr-only">Watch</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tables.map((t) => {
                const seated = t.players.filter((p) => !p.left).length
                const watchable = t.status === "starting" || t.status === "playing"
                const href = t.status === "lobby" ? `/game/${t.game}/${t.code}` : watchable ? `${GAMEMASTER_PATH}/${t.game}/watch/${t.code}` : null
                const mark = (
                  <>
                    <GameMark game={{ name: names.get(t.game) ?? t.game, slug: t.game }} />
                    <span className="flex flex-col">
                      <span>{names.get(t.game) ?? t.game}</span>
                      <span className="font-mono text-xs text-muted-foreground">{t.code}</span>
                    </span>
                  </>
                )
                return (
                  <TableRow key={`${t.game}/${t.code}`} className={cn("align-top", dimIdle && !t.active && "opacity-50")}>
                    <TableCell>
                      {href ? (
                        <a href={href} className="flex items-center gap-2.5 underline-offset-4 hover:underline">
                          {mark}
                        </a>
                      ) : (
                        <span className="flex items-center gap-2.5">{mark}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <Badge variant={STATUS[t.status].variant}>{STATUS[t.status].label}</Badge>
                        <Kind table={t} />
                        {t.finished > 0 && <span className="text-xs text-muted-foreground">{plural(t.finished, "game")} finished</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="mb-1 text-xs text-muted-foreground tabular-nums">
                        {t.status === "lobby" && t.seats ? `${seated}/${t.seats} seated` : plural(seated, "player")}
                      </p>
                      <ul className="flex flex-col gap-0.5 text-sm">
                        {t.players.map((p) => (
                          <Seat key={p.id} seat={p} />
                        ))}
                      </ul>
                    </TableCell>
                    <TableCell className="text-right tabular-nums" title={t.startedAt ? "Since it started" : "Since it was opened"}>
                      {since(t.startedAt ?? t.createdAt, now)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">{since(t.updatedAt, now)}</TableCell>
                    <TableCell className="text-right">
                      {watchable && (
                        <Button asChild size="sm" variant="outline">
                          <a href={`${GAMEMASTER_PATH}/${t.game}/watch/${t.code}`}>
                            <HugeiconsIcon icon={ViewIcon} strokeWidth={2} data-icon="inline-start" />
                            Watch
                          </a>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

/** The people on the site in the last five minutes, members and guests, by the country they connect from. */
function CountriesCard({ countries }: { countries: LiveCountry[] }) {
  const total = countries.reduce((n, c) => n + c.people, 0)
  const atBoard = countries.reduce((n, c) => n + c.atBoard, 0)
  const max = Math.max(1, ...countries.map((c) => c.people))
  return (
    <Card>
      <CardHeader>
        <CardTitle>Visitors now</CardTitle>
        <CardDescription>
          {total === 0 ? "Last 5 minutes, by country" : `${plural(total, "visitor")} in the last 5 minutes · ${NUM.format(atBoard)} on a board`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {countries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nobody in the last 5 minutes.</p>
        ) : (
          <ul className="flex flex-col gap-3 text-sm">
            {countries.map((c) => (
              <li key={c.country ?? ""} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">{countryName(c.country)}</span>
                  <span className="shrink-0 tabular-nums">
                    {c.atBoard > 0 && <span className="mr-3 text-muted-foreground">{NUM.format(c.atBoard)} on a board</span>}
                    {NUM.format(c.people)}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <Fill className="h-full rounded-full bg-primary" percent={(c.people / max) * 100} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function ByGameCard({ live, names }: { live: LiveOverview; names: Map<string, string> }) {
  const byGame = new Map<string, LiveTable[]>()
  for (const t of live.tables) byGame.set(t.game, [...(byGame.get(t.game) ?? []), t])
  const rows = [...byGame]
    .map(([game, tables]) => ({
      game,
      playing: tables.filter((t) => t.active && t.status !== "lobby").length,
      lobbies: tables.filter((t) => t.active && t.status === "lobby").length,
      here: tables.reduce((n, t) => n + t.players.filter((p) => p.present).length, 0),
    }))
    .filter((r) => r.playing + r.lobbies > 0)
    .sort((a, b) => b.here - a.here || b.playing - a.playing)
  const maxHere = Math.max(1, ...rows.map((r) => r.here))
  return (
    <Card>
      <CardHeader>
        <CardTitle>By game</CardTitle>
        <CardDescription>Players at a table now</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nobody is at a table.</p>
        ) : (
          <ul className="flex flex-col gap-3 text-sm">
            {rows.map((r) => (
              <li key={r.game} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <GameMark game={{ name: names.get(r.game) ?? r.game, slug: r.game }} />
                    <span className="truncate">{names.get(r.game) ?? r.game}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">{plural(r.here, "player")}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <Fill className="h-full rounded-full bg-primary" percent={(r.here / maxHere) * 100} />
                </div>
                <span className="text-xs text-muted-foreground">{[r.playing && plural(r.playing, "game"), r.lobbies && plural(r.lobbies, "lobby", "lobbies")].filter(Boolean).join(" · ")}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

/** The seats at a table now, counted by the time zone and the country they connect from. */
function localRowsOf(seats: readonly string[], places: Map<string, { tz: string | null; country: string | null }>) {
  const counts = new Map<string, { tz: string | null; country: string | null; people: number }>()
  for (const id of new Set(seats)) {
    const place = places.get(id)
    if (!place?.tz) continue
    const key = `${place.tz}\u0000${place.country ?? ""}`
    const row = counts.get(key) ?? { ...place, people: 0 }
    row.people++
    counts.set(key, row)
  }
  return [...counts.values()]
}

/** The players at a table now by where they are, with the time it is there. */
function LocalTimeCard({ local }: { local: PlayingNow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Their local time</CardTitle>
        <CardDescription>Players at a table now, by where they connect from</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2 text-sm">
          {local.map((p) => (
            <li key={`${p.tz}-${p.country}`} className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate" title={p.tz}>
                {p.name}
              </span>
              <span className="flex shrink-0 items-center gap-3 tabular-nums">
                <span className="text-muted-foreground">{plural(p.people, "player")}</span>
                <span>{p.clock}</span>
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

/** `/gamemaster/live`: what is happening on the whole site now, every game together, drawn again every 10 seconds. */
export async function LivePage({ games }: { games: readonly GameEntry[] }) {
  if (!(await isAdmin())) redirect(`${LOGIN_PATH}?next=${encodeURIComponent(LIVE_PATH)}`)
  const [live, feedback] = await Promise.all([loadLiveOverview().catch((e: Error) => ({ error: e.message })), newFeedbackCount().catch(() => null)])
  // Where the players at a table now connect from, for the time it is for them (PostHog; nothing when it is not connected or fails)
  const seated = "error" in live ? [] : live.tables.filter((t) => t.active).flatMap((t) => t.players.filter((p) => p.present && !p.left).map((p) => p.id))
  const [places, countries] = await Promise.all([
    posthogConfigured() && seated.length ? loadSeatPlaces(seated).catch(() => null) : null,
    posthogConfigured() ? loadLiveCountries().catch(() => null) : null,
  ])
  const local = places && !("error" in live) ? playingNowOf(localRowsOf(seated, places), Date.parse(live.at)) : null
  const names = new Map(games.map((g) => [g.slug, g.name]))
  return (
    <AdminShell games={switcherGames(games)} game={null} platformCounts={{ feedback }}>
      <PageHeader title="Live" actions={"error" in live ? undefined : <LiveRefresh at={live.at} />} />
      {"error" in live ? (
        <Alert>
          <AlertTitle>Live figures unavailable</AlertTitle>
          <AlertDescription>{live.error}</AlertDescription>
        </Alert>
      ) : (
        <LiveBody live={live} names={names} local={local} countries={countries} />
      )}
    </AdminShell>
  )
}

function LiveBody({ live, names, local, countries }: { live: LiveOverview; names: Map<string, string>; local: PlayingNow[] | null; countries: LiveCountry[] | null }) {
  const now = Date.parse(live.at)
  const active = live.tables.filter((t) => t.active)
  const playing = active.filter((t) => t.status !== "lobby").length
  const lobbies = active.filter((t) => t.status === "lobby").length
  return (
    <div className="flex flex-col gap-4">
      <Rise className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile live label="Players online" value={live.online} hint={`${plural(live.membersOnSite, "member")} on the site · ${plural(live.seatedNow, "seat")} at a table`} />
        <StatTile label="Games in progress" value={playing} hint={plural(lobbies, "lobby", "lobbies") + " waiting"} />
        <StatTile label="Games today" value={live.today.played} hint={`${NUM.format(live.today.finished)} finished · ${NUM.format(live.today.inProgress)} in progress · ${plural(live.today.players, "player")}`} />
        <StatTile label="Members" value={live.members} hint="Accounts in total" />
      </Rise>
      <Rise order={1} className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <TablesCard
            tables={live.tables}
            names={names}
            now={now}
            dimIdle
            title="Tables"
            description="Open in the last 6 hours · a green dot is a player here now"
            empty="No table is open right now."
          />
          <TablesCard
            tables={live.recent}
            names={names}
            now={now}
            title="Recent tables"
            description="Finished, given up or left open in the last 24 hours, the latest first"
            empty="No other table in the last 24 hours."
          />
        </div>
        <div className="flex flex-col gap-4">
          {countries && <CountriesCard countries={countries} />}
          <ByGameCard live={live} names={names} />
          {local && local.length > 0 && <LocalTimeCard local={local} />}
        </div>
      </Rise>
    </div>
  )
}
