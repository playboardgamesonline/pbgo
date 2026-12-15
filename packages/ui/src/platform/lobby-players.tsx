"use client"

import * as React from "react"
import { cn } from "../utils"
import { defaultSeats, fitSeats, seatCount, type TableSeat } from "../tables"
import { Label } from "./label"
import { LobbySeats } from "./lobby-seats"
import type { OpenSeatProps } from "./open-seat"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "./select"
import { useUiWords } from "./ui-words"

// The top of a table's panel and its seats. On the left of the top row, for the visitor who sets the lobby, "Number of players" and a select, from the game's least players to its most (`range`, `playerRange` of `@pbgo/ui/tables`) and never under the people who already
// sit, who are never dropped; for anybody else, a line of the same size that says who opened the table and how many sit at it of how many it has ("Table created by Marly (3/5)", `createdBy`). On its right, what the page puts there (`actions`: the button that says who may join, or
// the one that closes the details). Under the row, the seats, as many as the number says, five to a row (`LobbySeats`): a number that is more than the table has adds free seats and one that is less takes the free ones away (`fitSeats`). The space that opens a lobby has no table
// yet, so it has the row alone, the select, and no seats. The component keeps no number of its own beyond the select: `onCountChange` is how the page keeps it (a table's settings, PLT-21).

type LobbyPlayersProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The seats of the table, as the page has them. None: there is no table yet, and no seats are drawn. */
  seats?: readonly TableSeat[]
  /** How many players the lobby may be set for. None: the visitor does not set the number, and the seats are drawn as they are. */
  range?: { min: number; max: number }
  /** The number of players is the visitor's to set, but the game it depends on is not chosen yet, so there is no `range`: the select is drawn all the same, empty and disabled, and takes its numbers once a range comes. */
  pending?: boolean
  /** The number it starts at: the table's own seats, or the median of the game's players for a lobby that is about to be opened (`defaultSeats`). */
  defaultCount?: number
  /** Who opened the table, as the line says it ("you", "Marly"). Drawn when the visitor does not set the number of players. */
  createdBy?: string
  /** What stands at the right of the top row: the button that says who may join, the one that closes the details. */
  actions?: React.ReactNode
  /** What the plus of a free seat does for a visitor who is not at the table: it joins it (`OpenSeat`). */
  join?: OpenSeatProps["join"]
  /** What the plus of a free seat does for a visitor who is at it: it opens the menu that invites a friend or copies the link. */
  invite?: OpenSeatProps["invite"]
  onCountChange?: (count: number) => void
}

function LobbyPlayers({ seats, range, pending = false, defaultCount, createdBy, actions, join, invite, onCountChange, className, ...props }: LobbyPlayersProps) {
  const selectId = React.useId()
  const words = useUiWords()
  const { taken, total } = seatCount(seats ?? [])
  const [count, setCount] = React.useState(defaultCount ?? seats?.length ?? (range ? defaultSeats(range.min, range.max) : 0))
  // The people who sit are never dropped, so the number is never under them
  const least = Math.max(range?.min ?? 1, taken)
  const shown = Math.min(range?.max ?? Infinity, Math.max(count, least))
  const numbers = range ? Array.from({ length: Math.max(0, range.max - least + 1) }, (_, index) => least + index) : []
  const left = range || pending ? (
    <div className="flex items-center gap-3">
      <Label htmlFor={selectId} className="text-base text-muted-foreground">
        {words.settings.numberOfPlayers}
      </Label>
      <Select
        // Without a range the number is not known yet: the select is there, empty, and cannot be opened
        value={range ? String(shown) : ""}
        disabled={!range}
        onValueChange={(next) => {
          setCount(Number(next))
          onCountChange?.(Number(next))
        }}
      >
        {/* A trigger 36px high with 12px corners, as the button beside it has, a list of 16px corners round items of 10px that stand 6px in from its edge (the list's own padding): each corner is the one inside it plus the room between. A small list is no capsule */}
        <SelectTrigger id={selectId} className="rounded-lg">
          <SelectValue placeholder="–" />
        </SelectTrigger>
        <SelectContent align="end" className="min-w-0 rounded-xl">
          <SelectGroup>
            {numbers.map((number) => (
              <SelectItem key={number} value={String(number)} className="rounded-md">
                {number}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  ) : createdBy && seats ? (
    <p className="min-w-0 truncate text-base text-muted-foreground">
      {words.lobby.createdBy.split("{name}")[0]}
      <span className="ph-mask text-foreground">{createdBy}</span>
      {words.lobby.createdBy.split("{name}")[1]} ({taken}/{total})
    </p>
  ) : null
  return (
    <div data-slot="lobby-players" className={cn("flex flex-col gap-6", className)} {...props}>
      {(left || actions) && (
        <div className="flex min-h-9 items-center justify-between gap-3">
          {left ?? <span />}
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      {seats && <LobbySeats seats={range ? fitSeats(seats, shown) : seats} join={join} invite={invite} />}
    </div>
  )
}

export { LobbyPlayers }
export type { LobbyPlayersProps }
