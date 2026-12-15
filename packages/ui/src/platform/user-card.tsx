"use client"

import * as React from "react"
import { cn } from "../utils"
import { initials } from "../friends"
import { recordOf } from "../results"
import type { SeatedPlayer } from "../tables"
import { Avatar, AvatarFallback, AvatarImage } from "./avatar"
import { Button } from "./button"
import { RankBadge } from "./rank-badge"
import { useUiWords } from "./ui-words"

// What the card of a player says, which opens under the pointer on their picture (`HoverCard`): the picture, big, their name and tag, and what they have done in the game: their rank, and how many of their games they won, then, for an account, a button
// that leads to their profile (`href`). A guest has no tag, no rank and no profile, and says so; so does an account that has not played the game ranked yet. It draws what it is given.

/** The card of a player: draw it in a `HoverCardContent`, or by itself where a player is introduced. `showTag` is false where a page does not write the tags of its players (a profile): the card still knows an account from a guest. */
function UserCard({ player, showTag = true, className, ...props }: Omit<React.ComponentProps<"div">, "children"> & { player: SeatedPlayer; showTag?: boolean }) {
  const { name, tag, avatarUrl, host, record, href } = player
  const all = useUiWords()
  const words = all.card
  const note = !tag ? words.guest : host ? words.host : null
  return (
    <div data-slot="user-card" className={cn("flex flex-col gap-4", className)} {...props}>
      <div className="flex items-center gap-4">
        <Avatar size="xl">
          {avatarUrl && <AvatarImage src={avatarUrl} alt="" referrerPolicy="no-referrer" />}
          <AvatarFallback>{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="ph-mask truncate text-lg leading-tight font-strong text-foreground">
            {name}
            {tag && showTag && <span className="text-muted-foreground">#{tag}</span>}
          </p>
          {note && <p className="truncate text-sm text-muted-foreground">{note}</p>}
        </div>
      </div>
      <dl className="flex flex-col gap-2 border-t pt-4">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-sm text-muted-foreground">{words.rank}</dt>
          <dd>{record ? <RankBadge rank={record.rank} labelled /> : <span className="text-sm">—</span>}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-sm text-muted-foreground">{words.record}</dt>
          <dd className="truncate text-sm">{record ? recordOf(record.wins, record.gamesPlayed, all) : words.notRanked}</dd>
        </div>
      </dl>
      {href && (
        <Button asChild variant="outline" size="sm" className="w-full">
          <a href={href}>{words.viewProfile}</a>
        </Button>
      )}
    </div>
  )
}

export { UserCard }
