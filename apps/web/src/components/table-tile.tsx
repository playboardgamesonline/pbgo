"use client"

import type { AnyProvider } from "@pbgo/accounts"
import { Button } from "@pbgo/ui/platform/button"
import { Badge } from "@pbgo/ui/platform/badge"
import { CoverTile } from "@pbgo/ui/platform/cover-tile"
import { OverLink } from "@pbgo/ui/platform/over-link"
import { SeatAvatar } from "@pbgo/ui/platform/table-card"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { cn } from "@pbgo/ui/utils"
import type { PublicTableRow } from "@/lib/public-table-rows"
import { useJoinTable } from "./join-table"

/** The most pictures of players a tile shows: the figure beside them says how many sit at the table. */
const MOST_PICTURES = 4

/**
 * An open table in the list of `/tables`, which spans every game: the game leads, by its cover and its name, with how the table counts in a badge, then who opened it and what it asks and is played with (its facts), and at the foot the pictures of who sits at it, how many seats are taken, how old it is (where the tile has the room) and the Join
 * button, always there, which sits the visitor down at it and takes them there (`useJoinTable`). The whole tile leads to the table's page (the link is stretched over it, `OverLink` raises what is above it). A table with no seat for the visitor has no button and says it is full.
 */
export function TableTile({ row, signedIn, providers = null }: { row: PublicTableRow; signedIn: boolean; /** What the offer of an account to a guest who joins has (`accountOffer`) */ providers?: readonly AnyProvider[] | null }) {
  const words = useUiWords()
  const { entry } = row
  const { join, joining, dialogs } = useJoinTable(row.game, signedIn, { providers })
  const seated = entry.seats.filter((seat) => seat !== null)
  const host = row.host || words.entry.leftPlayer
  // The first fact is the name of the game, which the tile says already
  const facts = (entry.facts ?? []).filter((fact) => fact !== row.gameName)
  return (
    <li data-slot="table-entry" className="@container relative isolate flex flex-col gap-4 rounded-2xl border p-4 transition-colors duration-fast hover:bg-muted/50">
      <div className="flex items-center gap-4">
        <CoverTile className="aspect-4/3 h-18 w-auto" picture={row.picture} logo={row.logo} />
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
          <p className="flex min-w-0 items-center gap-2">
            <a
              href={entry.to}
              data-slot="table-entry-link"
              aria-label={`${row.gameName}. ${words.entry.summary(host, seated.length, entry.seats.length)}. ${entry.age}.`}
              className="truncate text-base outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/30 focus-visible:after:ring-inset"
            >
              {row.gameName}
            </a>
            {entry.mode && <Badge variant={entry.mode === "ranked" ? "ranked" : "secondary"}>{words.modes[entry.mode]}</Badge>}
          </p>
          <p className="truncate text-muted-foreground">
            {words.entry.hostedBy}
            <span className="ph-mask text-foreground">{host}</span>
          </p>
          {facts.length > 0 && <p className="truncate text-muted-foreground">{facts.join(" · ")}</p>}
        </div>
      </div>
      <div className="mt-auto flex h-8 items-center gap-2.5 text-sm text-muted-foreground">
        <span className="flex shrink-0 -space-x-3">
          {seated.slice(0, MOST_PICTURES).map((seat, index) => (
            <OverLink key={index} className="relative z-10">
              <SeatAvatar seat={seat} className="size-8 ring-2 ring-background" />
            </OverLink>
          ))}
        </span>
        <span aria-hidden="true" className="shrink-0 tabular-nums">{`${seated.length}/${entry.seats.length}`}</span>
        <span aria-hidden="true" className={cn("min-w-0 truncate", entry.action === "full" ? "ml-auto" : "@max-[22rem]:hidden")}>
          {entry.action === "full" ? words.entry.full : entry.age}
        </span>
        {!entry.mine && entry.action === "join" && (
          <Button size="sm" className="relative z-10 ml-auto shrink-0" disabled={joining} aria-label={words.entry.joinHostedBy(host)} onClick={() => void join(row.code)}>
            {words.lobby.join}
          </Button>
        )}
      </div>
      {dialogs}
    </li>
  )
}
