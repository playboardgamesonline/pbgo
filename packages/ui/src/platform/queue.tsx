"use client"

import * as React from "react"
import { Cancel01Icon, Link01Icon, Loading03Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { queueTime } from "../queue"
import { cn } from "../utils"
import { Button } from "./button"
import { useUiWords } from "./ui-words"
import type { UiWords } from "../words"

// What a visitor sees while they look for a table, the same wait in three places: the button that starts the search (the main one of a game's page and of the signed-in home), which becomes a counter with a cross that stops the search (`QueueButton`), the card at the top of the social panel
// (`QueueCard`, which also says how full the nearest table is) and, while the panel is closed, a small pill in the bar of the dock (`QueuePill`). The wait of a group's leader for the people of the group, once the table is opened for them, is drawn the same way as the button's counter (`PartyWait`). Each is drawn from what it is given, the time waited in whole seconds, and decides nothing: where the queue is kept and what
// stopping it does are the page's (`apps/web/src/lib/matchmaking.ts`). The counter is a `timer`, which a screen reader reads when asked and never announces each second; what is announced is that a search began or stopped.

/** The time waited as a counter, in figures of one width so that the digits do not shift as they change. */
function QueueTimer({ seconds, className }: { seconds: number; className?: string }) {
  return (
    <span role="timer" className={cn("tabular-nums", className)}>
      {queueTime(seconds)}
    </span>
  )
}

/** What a screen reader hears of a search: "Searching for a table of Courtisans and Flip 7 (ranked)". */
function searchingFor(game: string, mode: string | undefined, words: UiWords["queue"]): string {
  return words.searchingFor(game, mode ?? null)
}

/** The turning ring that says a search is on. It says nothing to a screen reader: the group around it does. */
function Searching({ className }: { className?: string }) {
  return <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} aria-hidden="true" className={cn("size-4 shrink-0 animate-spin", className)} />
}

/** What the two sizes of the button change while it counts: the box (the width is the idle button's least, so that nothing moves) and the cross inside it. */
const SEARCH_SIZES = {
  "2xl": { idle: "min-w-56", box: "h-16 w-56 rounded-2xl text-xl", stop: "mr-2 size-12" },
  xl: { idle: "min-w-40", box: "h-12 w-40 text-base", stop: "mr-1.5 size-9" },
  lg: { idle: "min-w-36", box: "h-10 w-36 text-sm", stop: "mr-1 size-8" },
}

type QueueButtonProps = Omit<React.ComponentProps<typeof Button>, "variant" | "size" | "asChild" | "onClick"> & {
  /** `xl` (the default) is the main button of a game's page; `2xl` is the one of the signed-in home's play zone; `lg` is a smaller one. */
  size?: keyof typeof SEARCH_SIZES
  /** For a button that opens a menu of what to look for: the page puts the idle button in the trigger of its menu (`DropdownMenuTrigger asChild`), and the menu's items start the search. The counter that the button becomes is not put in it. */
  around?: (button: React.ReactElement) => React.ReactElement
  /** Whether the visitor looks for a table through this button's search. */
  searching: boolean
  /** How long they have, in whole seconds. */
  seconds: number
  /** What the button does while it is "Play ranked": starts the search. */
  onSearch: () => void
  /** What the cross does: stops it. */
  onCancel: () => void
  /** Where the cross is while it counts: inside the counter, at its right (the default), or `aside`, a square button of its own that comes in at the counter's left (the signed-in home, whose button is at the bottom right of its card, so the counter keeps its place and the cross is added before it). */
  stop?: "inside" | "aside"
}

/** The square cross of a counter whose cross is `aside`: a filled button (`secondary`) of the counter's height, at its left, its cross a size larger than a button's icon. Its fill runs under its border (`bg-clip-border`), so that it is as tall as the counter, whose fill has no border. */
function AsideStop({ size, label, onClick, ref }: { size: keyof typeof SEARCH_SIZES; label: string; onClick: () => void; ref?: React.Ref<HTMLButtonElement> }) {
  return (
    <Button ref={ref} type="button" variant="secondary" size={ASIDE_STOPS[size]} className="bg-clip-border" aria-label={label} title={label} onClick={onClick}>
      <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" className={ASIDE_ICONS[size]} />
    </Button>
  )
}

/** The size of the square cross of each size of counter: the counter's height. */
const ASIDE_STOPS = { "2xl": "icon-2xl", xl: "icon-xl", lg: "icon-lg" } as const
/** The size of its cross. */
const ASIDE_ICONS = { "2xl": "size-6", xl: "size-5", lg: "size-4" } as const

/**
 * The button that starts a search, "Play ranked", "Play normal" or "Play" (its children: a play icon and its name). A press starts the search and the button becomes, in the same place and at the same width so that nothing next to it moves,
 * a counter of the time waited with a cross that stops it, on the same fill; the cross takes the focus when it was the keyboard that pressed, and the button takes it back when the cross was pressed. A disabled button is
 * the one of a game that cannot be played yet, or of a search with no game picked, and has no counter. A button that has to ask what to look for first is the trigger of a menu (`around`): its items start the search.
 */
function QueueButton({ size = "xl", around, searching, seconds, onSearch, onCancel, stop: where = "inside", className, children, disabled, ...props }: QueueButtonProps) {
  const words = useUiWords().queue
  const find = React.useRef<HTMLButtonElement>(null)
  const stop = React.useRef<HTMLButtonElement>(null)
  // Which way the focus goes when the button changes: only when it is this button that was pressed, not when the search was stopped from elsewhere (the social panel)
  const pressed = React.useRef(false)

  React.useEffect(() => {
    if (!pressed.current) return
    pressed.current = false
    ;(searching ? stop.current : find.current)?.focus()
  }, [searching])

  if (searching && where === "aside") {
    const stopSearch = () => {
      pressed.current = true
      onCancel()
    }
    return (
      <div data-slot="queue-button" role="group" aria-label={words.searching} className="inline-flex items-center gap-3">
        <AsideStop ref={stop} size={size} label={words.stop} onClick={stopSearch} />
        <span className={cn("inline-flex items-center justify-center gap-2.5 rounded-xl bg-primary text-primary-foreground", SEARCH_SIZES[size].box, className)}>
          <Searching />
          <QueueTimer seconds={seconds} />
        </span>
      </div>
    )
  }

  if (searching) {
    return (
      <div data-slot="queue-button" role="group" aria-label={words.searching} className={cn("inline-flex items-center rounded-xl bg-primary text-primary-foreground", SEARCH_SIZES[size].box, className)}>
        <span className="flex flex-1 items-center justify-center gap-2.5 pl-3">
          <Searching />
          <QueueTimer seconds={seconds} />
        </span>
        <button
          ref={stop}
          type="button"
          aria-label={words.stop}
          title={words.stop}
          onClick={() => {
            pressed.current = true
            onCancel()
          }}
          className={cn("flex shrink-0 items-center justify-center rounded-lg outline-none hover:bg-primary-foreground/10 focus-visible:ring-3 focus-visible:ring-primary-foreground/40", SEARCH_SIZES[size].stop)}
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" className="size-4" />
        </button>
      </div>
    )
  }

  const idle = (
    <Button
      ref={find}
      type="button"
      size={size}
      disabled={disabled}
      className={cn("justify-center", SEARCH_SIZES[size].idle, className)}
      onClick={() => {
        pressed.current = true
        onSearch()
      }}
      {...props}
    >
      {children}
    </Button>
  )
  return around ? around(idle) : idle
}

/** What the wait of a group's leader changes of the box: its height and corner (the width is the text's), the cross inside it being the counter's. */
const PARTY_BOXES = { "2xl": "h-16 rounded-2xl text-xl", xl: "h-12 text-base", lg: "h-10 text-sm" }

type PartyWaitProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** `xl` (the default) or `2xl`, the one of the signed-in home's play zone: the size of the button it takes the place of. */
  size?: keyof typeof PARTY_BOXES
  /** Who is awaited, in a few words ("Waiting for the group"). */
  label: string
  /** How many of the seats are taken, as it is said ("2/3"). */
  count: string
  /** What the cross does: gives the table up. */
  onCancel: () => void
  /** Where the cross is: inside the box, at its right (the default), or `aside`, a square button of its own at the box's left, as `QueueButton` has it. */
  stop?: "inside" | "aside"
}

/**
 * What the button that opens a table for a group becomes once the table is open (PLT-141): in the same place and on the same fill as the counter of a search, a ring, who is awaited and how many of the seats are taken, with a cross that gives the table up. It decides nothing: the page
 * keeps the table, and says what the cross does. The count is announced when it changes.
 */
function PartyWait({ size = "xl", label, count, onCancel, stop = "inside", className, ...props }: PartyWaitProps) {
  const words = useUiWords().queue
  if (stop === "aside") {
    return (
      <div data-slot="party-wait" role="group" aria-label={`${label}, ${count} seated`} className={cn("inline-flex items-center gap-3", className)} {...props}>
        <AsideStop size={size} label={words.cancelGame} onClick={onCancel} />
        <span className={cn("inline-flex items-center justify-center gap-2.5 rounded-xl bg-primary px-6 whitespace-nowrap text-primary-foreground", PARTY_BOXES[size])}>
          <Searching />
          <span>{label}</span>
          <span aria-live="polite" className="tabular-nums text-primary-foreground/70">
            {count}
          </span>
        </span>
      </div>
    )
  }
  return (
    <div data-slot="party-wait" role="group" aria-label={`${label}, ${count} seated`} className={cn("inline-flex items-center rounded-xl bg-primary text-primary-foreground", PARTY_BOXES[size], className)} {...props}>
      <span className="flex flex-1 items-center justify-center gap-2.5 pr-3 pl-6 whitespace-nowrap">
        <Searching />
        <span>{label}</span>
        <span aria-live="polite" className="tabular-nums text-primary-foreground/70">
          {count}
        </span>
      </span>
      <button
        type="button"
        aria-label={words.cancelGame}
        title={words.cancelGame}
        onClick={onCancel}
        className={cn("flex shrink-0 items-center justify-center rounded-lg outline-none hover:bg-primary-foreground/10 focus-visible:ring-3 focus-visible:ring-primary-foreground/40", SEARCH_SIZES[size].stop)}
      >
        <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" className="size-4" />
      </button>
    </div>
  )
}

/**
 * What a search offers when its wait is long (`isLongWait` of `queue.ts`): few people look for the game now, and a friend who opens the link of the visitor's table sits down at it, which begins it when it fills. `game` is the name of the game of that table, `onCopy` copies its link
 * (the page knows it and counts the copy).
 */
type QueueInvite = { game: string; onCopy: () => void | Promise<void> }

/**
 * The line that tells a long wait, and the button that copies the link of the table to send a friend: "Link copied" for a moment once it is done. With a `heading` (the home: "Estimated wait: more than a
 * day"), it is a block of its own: the heading in the colour of the text, the line under it, then the button, a step further down; without, the line in small type and the button (the card of the social panel).
 */
function QueueInviteHint({ invite, heading, className }: { invite: QueueInvite; heading?: string; className?: string }) {
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2_000)
    return () => clearTimeout(timer)
  }, [copied])
  const words = useUiWords().play
  const message = words.longWait(invite.game)
  return (
    <div data-slot="queue-invite" className={cn("flex flex-col items-start", heading ? "gap-4" : "gap-2", className)}>
      {heading ? (
        <div className="flex flex-col gap-1">
          <p className="text-sm text-foreground">{heading}</p>
          <p className="text-sm text-pretty text-muted-foreground">{message}</p>
        </div>
      ) : (
        <p className="text-xs text-pretty text-muted-foreground">{message}</p>
      )}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={async () => {
          await invite.onCopy()
          setCopied(true)
        }}
      >
        <HugeiconsIcon icon={copied ? Tick02Icon : Link01Icon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
        <span aria-live="polite">{copied ? words.linkCopied : words.copyInvite}</span>
      </Button>
    </div>
  )
}

type QueueCardProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The games they look for, in a few words ("Courtisans", "Courtisans and Flip 7"). */
  game: string
  /** What kind of table they look for, as the screens call it ("Ranked", "Normal"): said before the games. None: the search has no kind to tell. */
  mode?: string
  /** How many sit at the table of the search that is the nearest to beginning, of those it is set for: said after the games. None: the search has sat them nowhere yet. */
  progress?: { players: number; seats: number } | null
  /** About how long the search may still take, as a few words (`waitLabel` of `queue.ts`: "about 5 min"). None: not known yet. */
  estimate?: string | null
  /** When the wait is long: the offer to send a friend the link of the table. */
  invite?: QueueInvite | null
  seconds: number
  onCancel: () => void
}

/** The search as the social panel has it, at the top, over the tabs: what it is, which games and what kind of table, how full the nearest table is, about how long it may take, the time waited and the cross that stops it, and, when the wait is long, the link of the table to send a friend. */
function QueueCard({ game, mode, progress, estimate, invite, seconds, onCancel, className, ...props }: QueueCardProps) {
  const words = useUiWords()
  return (
    <div data-slot="queue-card" role="group" aria-label={searchingFor(game, mode, words.queue)} className={cn("flex flex-col gap-3 rounded-2xl bg-input/50 py-2 pr-2 pl-4", className)} {...props}>
      <div className="flex items-center gap-3">
        <Searching className="size-5 text-muted-foreground" />
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-sm text-foreground">{words.play.lookingTitle}</p>
          <p className="truncate text-xs text-muted-foreground">{[mode, game, progress ? `${progress.players}/${progress.seats}` : null].filter((part) => part).join(" · ")}</p>
          {estimate && <p className="truncate text-xs text-muted-foreground">{words.play.estimated(estimate)}</p>}
        </div>
        <QueueTimer seconds={seconds} className="text-sm text-muted-foreground" />
        <Button type="button" variant="ghost" size="icon-sm" aria-label={words.queue.stop} title={words.queue.stop} onClick={onCancel}>
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
        </Button>
      </div>
      {invite && <QueueInviteHint invite={invite} className="pr-2 pb-1" />}
    </div>
  )
}

type QueuePillProps = Omit<React.ComponentProps<"div">, "children"> & {
  game: string
  mode?: string
  /** How many sit at the table of the search that is the nearest to beginning, of those it is set for: said on hover. */
  progress?: { players: number; seats: number } | null
  seconds: number
  onCancel: () => void
}

/** The search as the bar of the dock has it while the panel is closed: a small pill with the ring, the time and the cross, which says which games and what kind of table, and how full the nearest table is, on hover. */
function QueuePill({ game, mode, progress, seconds, onCancel, className, ...props }: QueuePillProps) {
  const words = useUiWords()
  return (
    <div
      data-slot="queue-pill"
      role="group"
      aria-label={searchingFor(game, mode, words.queue)}
      title={words.play.lookingFor(game, mode ?? null, progress ? `${progress.players}/${progress.seats}` : null)}
      className={cn("flex h-10 items-center gap-2 rounded-xl bg-input/50 pr-1 pl-3 text-sm", className)}
      {...props}
    >
      <Searching />
      <QueueTimer seconds={seconds} />
      <Button type="button" variant="ghost" size="icon-sm" aria-label={words.queue.stop} title={words.queue.stop} onClick={onCancel}>
        <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
      </Button>
    </div>
  )
}

export { PartyWait, QueueButton, QueueCard, QueueInviteHint, QueuePill, QueueTimer }
export type { PartyWaitProps, QueueButtonProps, QueueCardProps, QueueInvite, QueuePillProps }
