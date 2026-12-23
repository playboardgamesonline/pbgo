"use client"

import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { PlayIcon } from "@hugeicons/core-free-icons"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { ToggleGroup, ToggleGroupItem } from "@pbgo/ui/platform/toggle-group"
import { duration } from "../../lib/gamemaster-stats"
import type { RunState } from "../../lib/table-runs"

/** A game of the list, ready to draw: its replays are addresses of PostHog already. */
export type RunRow = {
  key: string
  at: number
  game: string
  players: number
  state: RunState
  lastedS: number | null
  seen: { session: string; name: string | null; replay: string | null }[]
}

const WHEN = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })

const STATE: Record<RunState, { label: string; variant: "success" | "destructive" | "secondary" }> = {
  finished: { label: "Finished", variant: "success" },
  abandoned: { label: "Left", variant: "destructive" },
  playing: { label: "Playing", variant: "secondary" },
}

/** How many games the list shows before "Show more". */
const PAGE = 15

/**
 * The games of the period, the latest first, those that were left before their end by default: when, the game, how long it went on, and a
 * button for the replay of each player seen at it (PostHog, opened at the second the game began). A player with no recording (they did
 * not accept the cookies, or the session was too short) is named without a button.
 */
export function TableRunsList({ runs, names }: { runs: RunRow[]; names: Record<string, string> }) {
  const [show, setShow] = useState<"left" | "all">("left")
  const [count, setCount] = useState(PAGE)
  const list = show === "left" ? runs.filter((r) => r.state === "abandoned") : runs
  const left = runs.filter((r) => r.state === "abandoned").length
  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        type="single"
        variant="segmented"
        value={show}
        onValueChange={(v: string) => {
          if (v === "left" || v === "all") {
            setShow(v)
            setCount(PAGE)
          }
        }}
        className="max-w-72"
        aria-label="Which games"
      >
        <ToggleGroupItem value="left">Left ({left})</ToggleGroupItem>
        <ToggleGroupItem value="all">All ({runs.length})</ToggleGroupItem>
      </ToggleGroup>
      {list.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{show === "left" ? "No game was left before its end." : "No game began."}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Game</TableHead>
              <TableHead className="text-right">Players</TableHead>
              <TableHead>End</TableHead>
              <TableHead className="text-right" title="From its start to its end, or to the last time a player was seen on its board">
                Lasted
              </TableHead>
              <TableHead>Replays</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.slice(0, count).map((r) => (
              <TableRow key={r.key}>
                <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">{WHEN.format(r.at * 1000)}</TableCell>
                <TableCell className="whitespace-nowrap">{names[r.game] ?? r.game}</TableCell>
                <TableCell className="text-right tabular-nums">{r.players}</TableCell>
                <TableCell>
                  <Badge variant={STATE[r.state].variant}>{STATE[r.state].label}</Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">{duration(r.lastedS)}</TableCell>
                <TableCell>
                  {r.seen.length === 0 ? (
                    <span className="text-xs text-muted-foreground">Nobody seen on the board</span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {r.seen.map((p) =>
                        p.replay ? (
                          <Button key={p.session} asChild size="xs" variant="secondary">
                            <a href={p.replay} target="_blank" rel="noreferrer" title="Watch the replay in PostHog, from the start of the game">
                              <HugeiconsIcon icon={PlayIcon} data-icon="inline-start" />
                              {p.name ?? "Guest"}
                            </a>
                          </Button>
                        ) : (
                          <span key={p.session} className="px-1 text-xs text-muted-foreground" title="Not recorded">
                            {p.name ?? "Guest"}
                          </span>
                        ),
                      )}
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {list.length > count && (
        <Button variant="ghost" size="sm" className="self-center" onClick={() => setCount((c) => c + PAGE)}>
          Show more ({list.length - count})
        </Button>
      )}
    </div>
  )
}
