"use client"

import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon, ArrowUp01Icon } from "@hugeicons/core-free-icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { cn } from "@pbgo/ui/utils"
import type { GameCompare } from "../../lib/game-compare"
import { GameMark } from "./game-switcher"

type Column = { key: Exclude<keyof GameCompare, "game">; label: string; hint: string; share?: { of: (g: GameCompare) => number; unit: string } }

const COLUMNS: readonly Column[] = [
  { key: "games", label: "Games", hint: "Games played to the end" },
  { key: "players", label: "Players", hint: "Different people: a member by their account, a guest by their nickname" },
  { key: "replay", label: "Play again", hint: "Players who finished it twice or more, the same evening or not", share: { of: (g) => g.players, unit: "players" } },
  { key: "comeBack", label: "Come back", hint: "Players who finished it on two different days", share: { of: (g) => g.players, unit: "players" } },
  { key: "left", label: "Left early", hint: "Tables that began and were left before the end, rematches not counted", share: { of: (g) => g.began, unit: "tables that began" } },
  { key: "searches", label: "Searches", hint: "Times somebody pressed Play for it: a search for three games counts for each" },
  { key: "found", label: "Found", hint: "Searches for it that found a table of it", share: { of: (g) => g.searches, unit: "searches" } },
]

/** Under this many, a share says little: it is drawn quieter. */
const FEW = 10

/** The games side by side, sorted by the column that is pressed (again: the other way round); a game with nothing to say in it comes last. */
export function GameCompareTable({ games, names }: { games: GameCompare[]; names: Record<string, string> }) {
  const [sort, setSort] = useState<{ key: Column["key"]; down: boolean }>({ key: "games", down: true })
  const list = [...games].sort((a, b) => {
    const x = a[sort.key]
    const y = b[sort.key]
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1
    return sort.down ? y - x : x - y
  })
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Game</TableHead>
          {COLUMNS.map((c) => {
            const on = sort.key === c.key
            return (
              <TableHead key={c.key} className="text-right" aria-sort={on ? (sort.down ? "descending" : "ascending") : "none"}>
                <button
                  type="button"
                  title={c.hint}
                  onClick={() => setSort({ key: c.key, down: on ? !sort.down : true })}
                  className={cn("inline-flex cursor-pointer items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", on ? "text-foreground" : "text-muted-foreground")}
                >
                  {on && <HugeiconsIcon icon={sort.down ? ArrowDown01Icon : ArrowUp01Icon} strokeWidth={2} className="size-3.5" aria-hidden="true" />}
                  {c.label}
                </button>
              </TableHead>
            )
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {list.map((g) => {
          const name = names[g.game] ?? g.game
          return (
            <TableRow key={g.game}>
              <TableCell>
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <GameMark game={{ name, slug: g.game }} />
                  {name}
                </span>
              </TableCell>
              {COLUMNS.map((c) => {
                const value = g[c.key]
                const of = c.share?.of(g) ?? null
                return (
                  <TableCell key={c.key} className={cn("text-right tabular-nums", (value === null || value === 0 || (of !== null && of < FEW)) && "text-muted-foreground")} title={value !== null && c.share && of !== null ? `Of ${of} ${c.share.unit}` : undefined}>
                    {value === null ? "—" : c.share ? `${value}%` : value.toLocaleString("en-GB")}
                  </TableCell>
                )
              })}
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
