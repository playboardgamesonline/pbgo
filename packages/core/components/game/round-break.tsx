import { cn } from "@pbgo/ui/utils"
import { signed } from "../../lib/game-over"

// What a game shows in the break between two rounds, as plain markup with no game behind it (the docs draw these very components, `docs/design/04-in-game`): the ring that counts the break down, in the place of a player's picture at the head of the turn
// banner, and the points of the round beside a player's name. Nobody presses anything in a break: the engine's clock deals the next round (`docs/engine/02-components/20-timers.md`).

/** How long the break between two rounds lasts, in seconds, in every game: the time to read what the round gave. */
export const ROUND_BREAK_SECONDS = 6

const RADIUS = 15
const LENGTH = 2 * Math.PI * RADIUS

/**
 * The ring of a break: a circle the size of the picture of the banner's head that empties as the break runs, with the whole seconds that are left in its middle. `left` and `seconds` are in seconds; the ring is full at `left === seconds` and empty at 0.
 */
export function BreakRing({ seconds, left, className }: { seconds: number; left: number; className?: string }) {
  const fraction = seconds > 0 ? Math.min(1, Math.max(0, left / seconds)) : 0
  const whole = Math.max(0, Math.ceil(left))
  return (
    <span role="timer" aria-label={`Next round in ${whole} s`} className={cn("relative grid size-10 shrink-0 place-items-center", className)}>
      <svg aria-hidden viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90">
        <circle cx="18" cy="18" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="2.5" />
        <circle cx="18" cy="18" r={RADIUS} fill="none" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={LENGTH} strokeDashoffset={LENGTH * (1 - fraction)} stroke="currentColor" />
      </svg>
      <span aria-hidden className="font-display text-sm leading-none font-semibold tabular-nums">
        {whole}
      </span>
    </span>
  )
}

/** The points a round gave a player, after their name for the length of the break: "+12" big, then the total they have now, quiet. A round that gave nothing reads "0", dimmed. */
export function RoundPoints({ points, total, unit, className }: { points: number; total?: number; unit?: string; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-baseline gap-2 leading-none tabular-nums", className)}>
      <span className={cn("font-display text-base font-semibold", points === 0 && "opacity-50")}>{signed(points)}</span>
      {total !== undefined && (
        <span className="text-sm opacity-60">
          {total}
          {unit ? ` ${unit}` : ""}
        </span>
      )}
    </span>
  )
}
