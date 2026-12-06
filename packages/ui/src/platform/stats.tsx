import * as React from "react"
import { Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "../utils"

// What the home says about the platform under its title, in two lines. `Stats` is the figures: how many players are connected, how many accounts are registered, how many games there are, each in a pill
// (a small container, `rounded-xl` like the other small containers of the platform, filled with the colour of the text at 10%: a faint white that lets the backdrop through, with no outline and no shadow, so that
// the number can roll up and down in it one day) that has a number followed by what it counts ("128 players online"); the one that counts what is happening now, the players connected, has a green dot before its number, the green of a friend who is online
// (`text-presence-online`, a circle drawn in SVG: the class of a capsule is for the few files whose shape is a circle by nature, and this one is not). `Perks` is what costs the visitor nothing, the way
// a shop says "free delivery": a few words each with a tick, in a row that wraps. Both are quiet (the number and what it counts both `text-sm`, the number in the colour of the text, what it counts in the colour of the text at 80% and the perks at 70%, white a little faded and not a grey) and say their figures as text, so a screen
// reader reads "128 players online" and not a picture of it. They draw what they are given and know where it comes from: the page gives the figures and the words.

type StatsProps = Omit<React.ComponentProps<"dl">, "children"> & {
  /** The figures, each as it is written (`12,480`) and what it counts (`players`), in the order they are read. A `live` one counts what is happening now (the players connected): a green dot comes before its number. */
  items: readonly { value: string; label: string; live?: boolean }[]
}

/** A row of figures, each in its own pill: the number, as small as the words (it was a size above) but brighter, and what it counts after it on the same line. The row goes on another line when the room runs out. */
function Stats({ items, className, ...props }: StatsProps) {
  return (
    <dl data-slot="stats" className={cn("flex flex-wrap items-center justify-center gap-2", className)} {...props}>
      {items.map((item) => (
        <div key={item.label} className="flex flex-row-reverse items-baseline gap-2 rounded-xl bg-foreground/10 px-4 py-2">
          <dt className="text-sm text-foreground/80">{item.label}</dt>
          <dd className="flex items-baseline gap-2 text-sm text-foreground tabular-nums">
            {item.live && <LiveDot />}
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** The green dot of what is happening now: the green of a friend who is online (`text-presence-online`). */
function LiveDot() {
  return (
    <svg aria-hidden="true" viewBox="0 0 8 8" className="size-2 shrink-0 self-center fill-current text-presence-online">
      <circle cx="4" cy="4" r="4" />
    </svg>
  )
}

type LiveCountProps = Omit<React.ComponentProps<"p">, "children"> & {
  /** The number as it is written (`128`) and what it counts (`players online`). */
  value: string
  label: string
  /** Another figure after it, quieter, after a dot: the members (`34`, `members`). */
  more?: { value: string; label: string }
}

/**
 * One figure of what is happening now, alone and quiet, with no pill: the green dot, the number in the colour of the text and what it counts at 70%, `text-sm`, on one line ("● 12 players online"), and another
 * figure after a dot when there is `more` ("· 34 members"). The play zone of the home of a signed-in member has it at the left of its button, where the figures of the public home would be too loud.
 */
function LiveCount({ value, label, more, className, ...props }: LiveCountProps) {
  return (
    <p data-slot="live-count" className={cn("flex items-center gap-2 text-sm text-foreground/70", className)} {...props}>
      <LiveDot />
      <span>
        <span className="text-foreground tabular-nums">{value}</span> {label}
        {more && (
          <>
            <span aria-hidden="true"> · </span>
            <span className="text-foreground tabular-nums">{more.value}</span> {more.label}
          </>
        )}
      </span>
    </p>
  )
}

type PerksProps = Omit<React.ComponentProps<"ul">, "children"> & {
  /** What costs nothing, in a few words each: `Free to play`, `No sign-up needed`. */
  items: readonly string[]
}

/** What costs the visitor nothing, a tick before each: in one row that wraps on a narrow screen. */
function Perks({ items, className, ...props }: PerksProps) {
  return (
    <ul data-slot="perks" className={cn("flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-foreground/70", className)} {...props}>
      {items.map((item) => (
        <li key={item} className="flex items-center gap-1.5">
          <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} aria-hidden="true" className="size-4 text-foreground" />
          {item}
        </li>
      ))}
    </ul>
  )
}

export { Perks, Stats, LiveCount }
