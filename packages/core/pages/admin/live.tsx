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

const NUM = new Intl.NumberFormat("en-GB")
const STATUS: Record<LiveTable["status"], { label: string; variant: "default" | "secondary" | "outline" }> = {
  playing: { label: "Playing", variant: "default" },
  starting: { label: "Starting", variant: "secondary" },
  lobby: { label: "Lobby", variant: "outline" },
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

const plural = (n: number, one: string, many = `${one}s`) => `${NUM.format(n)} ${n === 1 ? one : many}`

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card className="gap-1">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl tabular-nums">{value}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">{hint}</CardContent>
    </Card>
  )
}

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

function TablesCard({ live, names, now }: { live: LiveOverview; names: Map<string, string>; now: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tables</CardTitle>
        <CardDescription>Every table not over and touched in the last 6 hours. A green dot: the player was seen in the last 2 minutes. Faded rows have nobody at them now.</CardDescription>
      </CardHeader>
      <CardContent>
        {live.tables.length === 0 ? (
          <p className="text-sm text-muted-foreground">No table is open right now.</p>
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
              {live.tables.map((t) => {
                const seated = t.players.filter((p) => !p.left).length
                const href = t.status === "lobby" ? `/game/${t.game}/${t.code}` : `${GAMEMASTER_PATH}/${t.game}/watch/${t.code}`
                return (
                  <TableRow key={`${t.game}/${t.code}`} className={cn("align-top", !t.active && "opacity-50")}>
                    <TableCell>
                      <a href={href} className="flex items-center gap-2.5 underline-offset-4 hover:underline">
                        <GameMark game={{ name: names.get(t.game) ?? t.game }} />
                        <span className="flex flex-col">
                          <span>{names.get(t.game) ?? t.game}</span>
                          <span className="font-mono text-xs text-muted-foreground">{t.code}</span>
                        </span>
                      </a>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <Badge variant={STATUS[t.status].variant}>{STATUS[t.status].label}</Badge>
                        <Kind table={t} />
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
                      {t.status !== "lobby" && (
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
  return (
    <Card>
      <CardHeader>
        <CardTitle>By game</CardTitle>
        <CardDescription>Tables with someone at them now</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nobody is at a table.</p>
        ) : (
          <ul className="flex flex-col divide-y text-sm">
            {rows.map((r) => (
              <li key={r.game} className="flex items-baseline justify-between gap-3 py-2.5">
                <span className="truncate">{names.get(r.game) ?? r.game}</span>
                <span className="shrink-0 text-right text-muted-foreground tabular-nums">
                  {[r.playing && plural(r.playing, "game"), r.lobbies && plural(r.lobbies, "lobby", "lobbies"), plural(r.here, "player")].filter(Boolean).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

/** `/gamemaster/live`: what is happening on the whole site now, every game together, drawn again every 10 seconds. */
export async function LivePage({ games }: { games: readonly GameEntry[] }) {
  if (!(await isAdmin())) redirect(`${LOGIN_PATH}?next=${encodeURIComponent(LIVE_PATH)}`)
  const [live, feedback] = await Promise.all([loadLiveOverview().catch((e: Error) => ({ error: e.message })), newFeedbackCount().catch(() => null)])
  const names = new Map(games.map((g) => [g.slug, g.name]))
  return (
    <AdminShell games={switcherGames(games)} game={null} platformCounts={{ feedback }}>
      <PageHeader title="Live" description="Players online and tables, every game together." actions={"error" in live ? undefined : <LiveRefresh at={live.at} />} />
      {"error" in live ? (
        <Alert>
          <AlertTitle>Live figures unavailable</AlertTitle>
          <AlertDescription>{live.error}</AlertDescription>
        </Alert>
      ) : (
        <LiveBody live={live} names={names} />
      )}
    </AdminShell>
  )
}

function LiveBody({ live, names }: { live: LiveOverview; names: Map<string, string> }) {
  const now = Date.parse(live.at)
  const active = live.tables.filter((t) => t.active)
  const playing = active.filter((t) => t.status !== "lobby").length
  const lobbies = active.filter((t) => t.status === "lobby").length
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Players online"
          value={live.online === null ? "—" : NUM.format(live.online)}
          hint={`${plural(live.membersOnSite, "member")} on the site · ${plural(live.seatedNow, "seat")} taken at a table`}
        />
        <Stat label="Games in progress" value={NUM.format(playing)} hint={`${plural(lobbies, "lobby", "lobbies")} waiting for players`} />
        <Stat label="Games today" value={NUM.format(live.today.started)} hint={`${NUM.format(live.today.finished)} finished · ${plural(live.today.players, "player")} · ${NUM.format(live.today.created)} tables opened`} />
        <Stat label="Members" value={live.members === null ? "—" : NUM.format(live.members)} hint="Accounts in total" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
        <TablesCard live={live} names={names} now={now} />
        <div>
          <ByGameCard live={live} names={names} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Players online counts each member once, on the site or at a table, and each guest seated at a table, as the home does. Today starts at midnight, Paris time.
      </p>
    </div>
  )
}
