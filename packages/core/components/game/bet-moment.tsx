"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { AnimatePresence, motion } from "motion/react"
import type { ReactNode } from "react"
import { cn } from "@pbgo/ui/utils"
import { fade, travel, type Motion } from "../../lib/motion-preference"
import { usePlayHeld } from "../../lib/round-moment"
import { useMotion } from "../../lib/use-motion"

/** How the bet comes and goes: it slides down from the top edge of the screen and goes back up */
export const BET_MOMENT = { enter: 0.32, leave: 0.2, rise: 28, curve: [0.22, 1, 0.36, 1] as [number, number, number, number] }

/**
 * How a long row of numbers stays between the corners of the screen: how many of them make it smaller (at once, or in a window narrower than 80rem) and break it into two lines of the same length. Skull at six players bids up to twenty-four
 */
export const BET_LINE = { small: 9, smallNarrow: 6, line: 12, lineNarrow: 8 }

/** How many numbers a line of the row holds at the most: all of them, or half when they are too many for one line */
export const betColumns = (count: number): number => (count > BET_LINE.line ? Math.ceil(count / 2) : count)

/** The numbers of a bet from `min` to `max`, each one: what the row shows */
export const betValues = (min: number, max: number): number[] => (max < min ? [] : Array.from({ length: max - min + 1 }, (_, i) => min + i))

export type BetMomentProps = {
  /** Every number of the row, in order: from 0 to the cards dealt, the ones the rules forbid included (`allowed` turns them off) */
  values: readonly number[]
  /** The numbers the viewer may bet now; the others stay in their place, off. Absent: all of them */
  allowed?: readonly number[]
  /** A number pressed: the bet is sent at once, with no confirmation */
  onPick: (value: number) => void
  /** A move is on its way: nothing can be pressed until the answer comes */
  disabled?: boolean
  /** The sentence over the numbers that says what is asked, in the game's words ("Bet the tricks you will win"): short, on one line. The ticker reads it to a screen reader (`Ticker prompt`), so it is only drawn here */
  prompt: string
  /** The name of the row for a screen reader, in the game's words ("Bet"); each button reads it with its number */
  label: string
  /** A small figure beside the row, in the game's words or a figure alone (the total bet so far) */
  context?: ReactNode
  /** The viewer may pass in place of betting: a cross after the numbers, behind a thin line. `label` is the game's word ("Pass"), read to a screen reader and shown under a pointer that rests on it */
  pass?: { label: string; onPress: () => void }
  /** The sentence larger and lower, for a table that has the room for it at every number of players: its camera then keeps `betRoom(height, true)` */
  airy?: boolean
  className?: string
}

/** The sentence of a moment that asks the viewer something, over what they answer with. The ticker reads it to a screen reader (`Ticker prompt`), so it is only drawn */
const MomentSentence = ({ airy, children }: { airy: boolean; children: string }) => (
  <p aria-hidden className={cn("text-center font-display font-semibold text-balance text-foreground table-ink short:text-xl short:leading-tight", airy ? "text-4xl leading-tight" : "text-3xl leading-none")}>
    {children}
  </p>
)

/** Where a moment that asks something stands: the top middle of the board, whatever the column at its side */
const TOP = "pointer-events-none absolute right-(--rail,0px) left-(--rail-mirror,0px) top-0 z-20 flex justify-center px-4 pt-[max(1.5rem,env(safe-area-inset-top))] short:pt-[max(0.5rem,env(safe-area-inset-top))]"

/** Lower for an airy bet, but as high as it can be once its numbers take two lines: their foot stays over what `betRoom` keeps. In a tablet held upright, whose top is the corners' and whose table is far below, it comes under the turn */
const AIRY_TOP = (count: number) => cn("snug:pt-24!", count > BET_LINE.line ? "pt-[max(1rem,env(safe-area-inset-top))]" : cn("pt-[max(2.5rem,env(safe-area-inset-top))]", count > BET_LINE.lineNarrow && "max-[80rem]:pt-[max(1rem,env(safe-area-inset-top))] short:pt-[max(0.5rem,env(safe-area-inset-top))]!"))

/** How it comes and goes, for every one of them */
const slide = (mode: Motion) => ({
  initial: { opacity: 0, y: -travel(mode, BET_MOMENT.rise) },
  animate: { opacity: 1, y: 0, transition: { duration: fade(mode, BET_MOMENT.enter), ease: BET_MOMENT.curve } },
  exit: { opacity: 0, y: -travel(mode, BET_MOMENT.rise), transition: { duration: fade(mode, BET_MOMENT.leave), ease: BET_MOMENT.curve } },
})

/** A round button of the row: a soft disc of the table's ink that lights in the game's accent */
const ROUND = cn(
  "grid size-14 shrink-0 place-items-center rounded-full bg-foreground/12 font-display text-2xl leading-none font-semibold text-foreground tabular-nums backdrop-blur-sm outline-none short:size-11 short:text-xl",
  "transition-[background-color,color,scale,opacity] duration-150 ease-standard motion-reduce:transition-none",
  "enabled:hover:bg-primary enabled:hover:text-primary-foreground enabled:active:scale-90 focus-visible:ring-2 focus-visible:ring-ring",
)
/** The buttons of a long row, smaller */
const SMALL = "size-11 text-xl short:size-9 short:text-base"
const SMALL_NARROW = "max-[80rem]:size-11 max-[80rem]:text-xl"
const OFF = "cursor-default opacity-30"

/**
 * A bet, drawn: the sentence that says what is asked, then the row of its numbers, one round button with no border per number, in the game's display font, on a soft disc of the table's ink that lights in the game's accent under the pointer and when pressed. A number the rules forbid stays in its place, off, so
 * that the row reads the same at every turn. Pure: no position and no clock, so that the docs draw the same thing.
 */
export function BetMomentView({ values, allowed, onPick, disabled = false, airy = false, prompt, label, context, pass, motion: mode, className }: BetMomentProps & { motion: Motion }) {
  const open = allowed ? new Set(allowed) : null
  const small = values.length > BET_LINE.small
  const round = cn(ROUND, small ? SMALL : values.length > BET_LINE.smallNarrow && SMALL_NARROW)
  const gap = small ? "gap-1.5 short:gap-1" : cn("gap-2.5 short:gap-1.5", values.length > BET_LINE.smallNarrow && "max-[80rem]:gap-1.5")
  return (
    <motion.div
      data-hud="bet"
      {...slide(mode)}
      className={cn("flex flex-col items-center gap-3 short:gap-1.5", className)}
    >
      <MomentSentence airy={airy}>{prompt}</MomentSentence>
      {/* The row stays clear of what stands at its two sides: the logo with the line of a game in beta, or on a phone and a tablet held upright the turn and the list of the players */}
      <div role="group" aria-label={label} className={cn("pointer-events-auto flex items-center justify-center rail:max-w-[calc(100vw-var(--rail,0px)+var(--rail-mirror,0px)-32rem)]", airy && "snug:max-w-104", small && "short:max-w-114", gap)}>
        <div className={cn("flex flex-wrap items-center justify-center", gap)} style={values.length > BET_LINE.line ? { maxWidth: `${betColumns(values.length) * 3.25}rem` } : undefined}>
          {values.map((value) => {
            const off = disabled || (open !== null && !open.has(value))
            return (
              <button key={value} type="button" disabled={off} aria-label={`${label} ${value}`} onClick={() => onPick(value)} className={cn(round, off && OFF)}>
                {value}
              </button>
            )
          })}
        </div>
        {pass && (
          <div className="flex shrink-0 items-center gap-[inherit]">
            {values.length > 0 && <span aria-hidden className="mx-1.5 h-8 w-px bg-foreground/30 short:mx-1 short:h-6" />}
            <button type="button" disabled={disabled} aria-label={pass.label} title={pass.label} onClick={pass.onPress} className={cn(round, disabled && OFF)}>
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2.5} className="size-[45%]" />
            </button>
          </div>
        )}
        {context !== undefined && context !== null && <span className="ml-2 font-display text-lg font-semibold text-foreground/70 tabular-nums table-ink short:text-base">{context}</span>}
      </div>
    </motion.div>
  )
}

/**
 * The bet as a moment of the game, at the top of the screen: when it is the viewer's turn to bet a short sentence and the row of numbers under it slide down from the top edge, a press on one bets it at once, and they go back up. No button opens it. A board mounts it in the `overlay` of `GameHud` and opens it on the viewer's turn alone (nothing to press on someone else's turn, nor while nobody may play: `usePlayHeld`, the table opens, puts a round away or deals the next one); it stands over the top middle of the board, between the turn banner (or the logo) and the
 * players, and the cookie banner floats over it like over the rest. Opt-in: a game that asks a bet in its own look (Skull King's bid cards) does not mount it.
 *
 * ```tsx
 * <BetMoment open={step.kind === "bet"} values={betValues(0, step.tricks)} allowed={step.allowed} disabled={sending} prompt={words.promptBet} label={words.bet} onPick={(amount) => send({ type: "bet", amount })} />
 * ```
 */
export function BetMoment({ open, className, ...row }: BetMomentProps & { open: boolean }) {
  const mode = useMotion()
  const held = usePlayHeld()
  return (
    <div className={cn(TOP, row.airy && AIRY_TOP(row.values.length), className)}>
      <AnimatePresence>{open && !held && <BetMomentView key="bet" {...row} motion={mode} />}</AnimatePresence>
    </div>
  )
}

/**
 * The sentence alone, a little lower than a bet has it since no row of numbers comes under it, for a choice that is made on the table: a disc to give up, a card to pick. The table writes nothing itself: words that lie on it are flattened by the camera. For a choice that a player who knows the rules would not
 * see coming; what can be played on a usual turn lights up on the table, with no sentence.
 *
 * ```tsx
 * <PromptMoment open={!!moves?.discard} prompt={words.promptDiscard} />
 * ```
 */
export function PromptMoment({ open, prompt }: { open: boolean; prompt: string }) {
  const mode = useMotion()
  return (
    <div className={cn(TOP, "pt-[max(4rem,env(safe-area-inset-top))] short:pt-[max(1.25rem,env(safe-area-inset-top))]")}>
      <AnimatePresence>
        {open && (
          <motion.div key="prompt" {...slide(mode)}>
            <MomentSentence airy>{prompt}</MomentSentence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
