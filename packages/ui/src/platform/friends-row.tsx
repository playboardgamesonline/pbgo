"use client"

import * as React from "react"
import { connectedOf, gamesOf, initials, type Friend } from "../friends"
import { cn } from "../utils"
import { Avatar, AvatarFallback, AvatarImage } from "./avatar"
import { GameIcon } from "./friends-panel"
import { useUiWords } from "./ui-words"

// What a member's friends are doing, on a phone, as one row at the top of the screen that scrolls sideways (the owner's mock-ups of 19-20 Dec 2026): a glass capsule for each game some of them
// are in, the most crowded first (the game's picture, its name and, under it, their pictures overlapping and "3 friends", or the name of the one friend), then one capsule for the friends who are connected and in no game
// ("Online", a green dot, their pictures). A press on a capsule does what the page decides (`onOpen`: the social panel). With nobody connected the row holds what the page gives it instead (`fallback`: the home's open tables, each a `TableCapsule`). Each capsule is its own glass island, the navbar's, so that the page shows between them as it does between the islands of the bar.

/** How many pictures a capsule shows at the most; the others are in the count under its name. */
const FACES = 3

/** A capsule: a glass pill, 3rem high, a little lower than the picture beside the row. */
const CAPSULE =
  "pointer-events-auto flex h-12 shrink-0 items-center gap-2 rounded-full border glass py-1.5 pr-3.5 pl-1.5 text-left shadow-surface outline-none focus-visible:ring-3 focus-visible:ring-ring/30"

/** The pictures of some friends, overlapping, each outlined in the colour of the capsule. */
function Faces({ friends }: { friends: readonly Friend[] }) {
  return (
    <span aria-hidden="true" className="flex -space-x-0.5 [--cutout:var(--background)]">
      {friends.slice(0, FACES).map((friend) => (
        <Avatar key={friend.id} size="sm" className="data-[size=sm]:size-4 ring-1 ring-(color:--cutout)">
          {friend.avatarUrl && <AvatarImage src={friend.avatarUrl} alt="" referrerPolicy="no-referrer" />}
          <AvatarFallback>{initials(friend.nickname)}</AvatarFallback>
        </Avatar>
      ))}
    </span>
  )
}

type FriendsRowProps = Omit<React.ComponentProps<"div">, "children"> & {
  friends: readonly Friend[]
  /** The picture of a game, from its slug. */
  gameIcon?: (slug: string) => string | undefined
  /** What a press on a capsule does: the slug of its game, or `null` for the friends who are online and in no game. */
  onOpen?: (game: string | null) => void
  /** What the row holds when no friend is connected (the home's open tables, `TableCapsule`); nothing by default. */
  fallback?: React.ReactNode
}

/** The row of what the friends are doing, for the top of a phone's screen: a capsule per game, then the friends online. Nothing with nobody connected. */
function FriendsRow({ friends, gameIcon, onOpen, fallback, className, ...props }: FriendsRowProps) {
  const s = useUiWords().social
  const games = React.useMemo(() => gamesOf(friends), [friends])
  const idle = React.useMemo(() => connectedOf(friends).filter((friend) => !friend.game), [friends])
  const empty = games.length === 0 && idle.length === 0
  if (empty && !fallback) return null
  return (
    <div
      data-slot="friends-row"
      role="group"
      aria-label={s.barLabel}
      className={cn("flex min-w-0 items-center gap-1.5 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)}
      {...props}
    >
      {empty && fallback}
      {games.map((entry) => {
        const all = [...entry.playing, ...entry.online]
        return (
          <button key={entry.game.slug} type="button" className={CAPSULE} aria-label={s.friendsCount(entry.game.name, entry.count)} onClick={() => onOpen?.(entry.game.slug)}>
            <GameIcon name={entry.game.name} src={gameIcon?.(entry.game.slug)} className="size-8.5" />
            <span className="flex min-w-0 flex-col gap-1">
              <span className="max-w-28 truncate text-sm leading-tight text-foreground">{entry.game.name}</span>
              <span className="flex items-center gap-1 text-xs leading-tight text-muted-foreground">
                <Faces friends={all} />
                <span className="ph-mask max-w-24 truncate">{all.length === 1 && all[0] ? all[0].nickname : s.friendsShort(entry.count)}</span>
              </span>
            </span>
          </button>
        )
      })}
      {idle.length > 0 && (
        <button type="button" className={cn(CAPSULE, "gap-2.5 pl-3.5")} aria-label={`${s.online}: ${s.friendsShort(idle.length)}`} onClick={() => onOpen?.(null)}>
          <span aria-hidden="true" className="size-2 rounded-full bg-presence-online" />
          <span className="flex flex-col">
            <span className="text-sm leading-tight text-foreground">{s.online}</span>
            <span className="text-xs leading-tight text-muted-foreground">{s.friendsShort(idle.length)}</span>
          </span>
          <Faces friends={idle} />
        </button>
      )}
    </div>
  )
}

/**
 * An open table as a capsule of the row, for a member none of whose friends is connected: the game's picture, its name and, under it, the pictures of who sits at it and the seats taken ("2/4"). A press does what the page
 * decides (the home sits the member down at it). `label` is what a screen reader says of it.
 */
function TableCapsule({
  name,
  icon,
  seated,
  seats,
  label,
  className,
  ...props
}: Omit<React.ComponentProps<"button">, "children"> & { name: string; icon?: string; seated: readonly { name: string; avatarUrl?: string | null }[]; seats: number; label: string }) {
  return (
    <button type="button" aria-label={label} className={cn(CAPSULE, className)} {...props}>
      <GameIcon name={name} src={icon} className="size-8.5" />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="max-w-28 truncate text-sm leading-tight text-foreground">{name}</span>
        <span className="flex items-center gap-1 text-xs leading-tight text-muted-foreground">
          <span aria-hidden="true" className="flex -space-x-0.5 [--cutout:var(--background)]">
            {seated.slice(0, FACES).map((person, index) => (
              <Avatar key={index} size="sm" className="data-[size=sm]:size-4 ring-1 ring-(color:--cutout)">
                {person.avatarUrl && <AvatarImage src={person.avatarUrl} alt="" referrerPolicy="no-referrer" />}
                <AvatarFallback>{initials(person.name)}</AvatarFallback>
              </Avatar>
            ))}
          </span>
          <span className="tabular-nums">{`${seated.length}/${seats}`}</span>
        </span>
      </span>
    </button>
  )
}

export { FriendsRow, TableCapsule }
