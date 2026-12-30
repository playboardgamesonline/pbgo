"use client"

import { useState } from "react"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { cn } from "@pbgo/ui/utils"
import type { RecapGame } from "../../lib/game-compare"
import { duration } from "../../lib/gamemaster-stats"
import { GameMark } from "./game-switcher"

const WHEN = new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })
/** How many games the list shows before "Show more". */
const PAGE = 8

/** The games that ended in the last day, the latest first: when (Paris), the game, how long, how it ended and every player with their score, the winners in full white. */
export function RecapList({ games, names }: { games: RecapGame[]; names: Record<string, string> }) {
  const [count, setCount] = useState(PAGE)
  if (!games.length) return <p className="py-6 text-center text-sm text-muted-foreground">No game ended in the last 24 hours.</p>
  return (
    <div className="flex flex-col gap-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ended</TableHead>
            <TableHead>Game</TableHead>
            <TableHead className="text-right">Lasted</TableHead>
            <TableHead>End</TableHead>
            <TableHead>Players and scores</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {games.slice(0, count).map((g) => {
            const name = names[g.game] ?? g.game
            return (
              <TableRow key={g.id}>
                <TableCell className="whitespace-nowrap text-muted-foreground tabular-nums">{WHEN.format(new Date(g.endedAt))}</TableCell>
                <TableCell>
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <GameMark game={{ name, slug: g.game }} />
                    {name}
                    {g.ranked && <Badge variant="outline">Ranked</Badge>}
                  </span>
                </TableCell>
                <TableCell className="text-right whitespace-nowrap tabular-nums">{duration(g.durationS)}</TableCell>
                <TableCell>
                  {!g.finished ? <Badge variant="destructive">Left</Badge> : g.together ? <Badge variant={g.together === "won" ? "success" : "secondary"}>{g.together === "won" ? "Won together" : "Lost together"}</Badge> : <Badge variant="success">Finished</Badge>}
                </TableCell>
                <TableCell className="whitespace-normal">
                  <ul className="flex flex-wrap gap-x-4 gap-y-1">
                    {g.players.map((p, i) => (
                      <li key={i} className={cn("flex items-baseline gap-1.5", !(g.finished && p.won) && "text-muted-foreground")} title={`${p.member ? "Member" : "Guest"}${g.finished && p.won ? ", won" : ""}`}>
                        <span className="max-w-40 truncate">{p.name}</span>
                        {p.score !== null && <span className="tabular-nums">{p.score.toLocaleString("en-GB")}</span>}
                      </li>
                    ))}
                  </ul>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      {games.length > count && (
        <Button variant="ghost" size="sm" className="self-center" onClick={() => setCount(games.length)}>
          Show all ({games.length - count} more)
        </Button>
      )}
    </div>
  )
}
