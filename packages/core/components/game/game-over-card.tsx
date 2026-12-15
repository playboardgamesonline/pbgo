"use client"

import { ArrowDown01Icon, ArrowRight01Icon, ArrowUp01Icon, Cancel01Icon, Award01Icon, RepeatIcon, Share08Icon, SparklesIcon, Tick02Icon, UserAdd01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { AnimatePresence, motion as animated } from "motion/react"
import { useId, useState, type CSSProperties, type ReactNode } from "react"
import { rankLabel, type Rank } from "@pbgo/ui/ranks"
import { pointsLabel, pointsTone } from "@pbgo/ui/results"
import { cn } from "@pbgo/ui/utils"
import { resultLine, rewardsMotion, scoreText, sectionMotion, type Summary } from "../../lib/game-over"
import { EASE_STANDARD, fade, type Motion } from "../../lib/motion-preference"
import type { RankChange } from "../../lib/rank-change"
import { rematchLine, type Rematch } from "../../lib/rematch"
import { gameOverStyle, type GameOverTheme, type SeatTheme } from "../../lib/ui-theme"
import { PrimaryButton } from "../home/screen"
import { HistoryPanel, ScoresPanel, ViewPanel, ViewSwitch, type GameOverView } from "./game-over-panels"
import { ACCENT, Crowned, GAME_OVER_FONTS, PODIUM_COLOURS, Faces, inSeatColour, namesOf, type CrownMark, type PodiumPlace, type ResultDetailRenderer } from "./game-over-parts"
import type { HistoryTurn } from "./ticker"

export type { GameOverView } from "./game-over-panels"
export type { PodiumPlace, ResultDetailRenderer } from "./game-over-parts"

// The end screen, in the game's look: a card centered on the screen, over a veil that dims the board (`GameOverVeil`), which the visitor closes to look at the table and opens again (`ResultsButton`). It wears what a game gives its screens: the surface,
// line, corners and ink of `UI_THEME.gameOver`, the ring and the name colours of `UI_THEME.seat` (the pictures are always round), the game's fonts, its crown and its buttons (`PrimaryButton`). From the top: how the game ended for the visitor, big, with a
// line that names who won; the podium, the winner in the middle on the highest step, with the places after the third in rows under it (players who share a rank share a step, a tie or a team; a table that plays together has one place for everybody); what
// the game gave the visitor (the experience, the rank points of a game that counted for the rank); for a guest, the invitation to make an account; then the two buttons, one under the other: "Continue", which leaves the finished game for the
// platform, and "Rematch", which asks the table for another game and says who has agreed. A switch under the title opens two other views in place of the podium: the scores line by line, for a game that counts points, and the history of the game, for a game that gives it. Pure presentation, no game context: the connected
// `GameOver` feeds it from the game, the design docs with samples. The names and the score lines are what the players and the game wrote; every other word is English until the language pass.

/** The height of the steps: the first place is the highest, and each step after it is lower. */
const STEP_HEIGHTS = ["h-20", "h-14", "h-10"] as const
/** The number on the face of a step: smaller on a lower step, and as far from the top of the step as from its sides look right, so that it sits in the lit part of the step. */
const STEP_NUMBERS = ["pt-3.5 text-4xl", "pt-3 text-3xl", "pt-2.5 text-2xl"] as const
/**
 * How the steps stand for one, two or three places. The first place is in the middle of three; at two the steps share the whole width, the second on the left of the first; a single place takes it all. The classes are written out for the stylesheet to find them.
 */
const LAYOUT = {
  1: { grid: "grid-cols-1 max-w-40", columns: ["col-start-1"] },
  2: { grid: "grid-cols-2 max-w-xs", columns: ["col-start-2", "col-start-1"] },
  3: { grid: "grid-cols-3 max-w-sm", columns: ["col-start-2", "col-start-1", "col-start-3"] },
} as const

type PlaceProps = { place: PodiumPlace; winners: readonly string[]; meId: string | null; scored: boolean; seat: SeatTheme; crown: CrownMark }

/** The small mark after the visitor's name. */
function You() {
  return <span className="ml-1.5 inline-block rounded-full bg-current/15 px-1.5 py-0.5 align-middle font-sans text-[0.6875rem] leading-none font-semibold">You</span>
}

/** Who stands in a place: the name of a player alone (in the colour of their seat when the game asks for it), the names of several, or the name the game gives the place (a team) with the names of its players under it. */
function Who({ place, meId, seat, large }: { place: PodiumPlace; meId: string | null; seat: SeatTheme; large?: boolean }) {
  const { entries } = place
  const coloured = inSeatColour(seat, entries)
  const mine = entries.some((entry) => entry.result.playerId === meId)
  const alone = entries.length === 1 && !place.label
  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-0.5 text-center">
      <p className={cn("ph-mask line-clamp-2 w-full leading-tight font-semibold text-balance [overflow-wrap:anywhere]", large ? "text-base" : "text-sm", coloured && "brightness-150")} style={coloured ? { color: entries[0]!.color } : undefined}>
        {place.label ?? (alone ? entries[0]!.nickname : namesOf(entries, null))}
        {mine && (alone || place.label) && <You />}
      </p>
      {place.label && <p className="ph-mask line-clamp-2 w-full text-sm leading-snug text-balance opacity-60">{namesOf(entries, meId)}</p>}
    </div>
  )
}

/** The size of the pictures of a place: the fewer they are, the bigger. */
const facesOf = (count: number, first: boolean) => (count > 3 ? "size-8 text-xs" : count > 1 ? (first ? "size-10 text-base" : "size-9 text-sm") : first ? "size-14 text-xl" : "size-11 text-base")

/**
 * One step of the podium: the players stand on it (the crown of a winner above their pictures) with their name and, for a game that counts points, their score under them, and the step has its number on its face. The steps are lit in gold, silver and bronze, the same in
 * every game, and every step fades into the card at its foot.
 */
function Step({ place, index, count, winners, meId, scored, seat, crown }: PlaceProps & { index: number; count: 1 | 2 | 3 }) {
  const { entries } = place
  const first = index === 0
  // Gold, silver and bronze, whatever the game's accent
  const medal = { color: PODIUM_COLOURS[index] ?? "currentColor" }
  return (
    <li className={cn("row-start-1 flex min-w-0 flex-col items-center justify-end", LAYOUT[count].columns[index])}>
      <div className="flex w-full flex-col items-center gap-1.5 px-1 pb-3">
        {entries.some((entry) => winners.includes(entry.result.playerId)) && <Crowned crown={crown} size="size-6" />}
        <Faces entries={entries} seat={seat} className={facesOf(entries.length, first)} />
        <Who place={place} meId={meId} seat={seat} large={first} />
        {scored && entries[0] && (
          <p className={cn("font-display leading-none font-semibold tabular-nums", first ? "text-xl" : "text-lg")} style={medal}>
            {scoreText(entries[0].result.total)}
          </p>
        )}
      </div>
      <div
        aria-hidden
        className={cn(
          "flex w-full justify-center rounded-t-lg bg-gradient-to-b font-display leading-none font-semibold tabular-nums",
          STEP_NUMBERS[index] ?? "pt-3 text-3xl",
          "from-[color-mix(in_oklab,var(--go-step)_30%,transparent)] to-transparent",
          STEP_HEIGHTS[index] ?? "h-12",
        )}
        style={{ "--go-step": medal.color } as CSSProperties}
      >
        <span className="opacity-90" style={medal}>
          {index + 1}
        </span>
      </div>
    </li>
  )
}

/** A place after the third, as a row under the podium: its rank, its players and, for a game that counts points, its score. */
function Row({ place, meId, scored, seat }: Omit<PlaceProps, "winners" | "crown">) {
  const { entries } = place
  const mine = entries.some((entry) => entry.result.playerId === meId)
  return (
    <li className={cn("flex h-11 items-center gap-3 rounded-xl px-3.5", mine ? "bg-current/[0.13]" : "bg-current/[0.06]")}>
      <span className="w-5 shrink-0 font-display text-sm font-semibold tabular-nums opacity-50">{place.rank}</span>
      <Faces entries={entries} seat={seat} className="size-7 text-xs" />
      <span className="ph-mask min-w-0 flex-1 truncate text-sm font-semibold">
        {place.label ?? namesOf(entries, null)}
        {mine && <You />}
      </span>
      {scored && entries[0] && <span className="shrink-0 font-display text-base font-semibold tabular-nums">{scoreText(entries[0].result.total)}</span>}
    </li>
  )
}

/** The podium: the first three places on steps, and the places after the third in rows under it. */
function Podium({ places, ...rest }: Omit<PlaceProps, "place"> & { places: PodiumPlace[] }) {
  const steps = places.slice(0, 3)
  const others = places.slice(3)
  const count = steps.length as 1 | 2 | 3
  if (steps.length === 0) return null
  return (
    <div className="flex flex-col gap-3">
      <ol aria-label="Podium" className={cn("mx-auto grid w-full shrink-0 items-end gap-x-2", LAYOUT[count].grid)}>
        {steps.map((place, index) => (
          <Step key={place.rank} place={place} index={index} count={count} {...rest} />
        ))}
      </ol>
      {others.length > 0 && (
        <ol aria-label="Other places" className="flex flex-col gap-1.5">
          {others.map((place) => (
            <Row key={place.rank} place={place} meId={rest.meId} scored={rest.scored} seat={rest.seat} />
          ))}
        </ol>
      )}
    </div>
  )
}

/** A table that plays together: no steps, since nobody beat anybody. Everybody stands in one place, crowned when the table won and not when it lost. */
function Together({ place, won, meId, scored, seat, crown }: { place: PodiumPlace; won: boolean; meId: string | null; scored: boolean; seat: SeatTheme; crown: CrownMark }) {
  const { entries } = place
  return (
    <div className="flex shrink-0 flex-col items-center gap-3 py-2">
      {won && <Crowned crown={crown} size="size-7" />}
      <Faces entries={entries} seat={seat} className={entries.length > 3 ? "size-12 text-lg" : "size-16 text-2xl"} />
      <p className="ph-mask w-full text-center text-base leading-snug font-semibold text-balance">{place.label ?? namesOf(entries, meId)}</p>
      {scored && entries[0] && (
        <p className="font-display text-3xl leading-none font-semibold tabular-nums" style={won ? ACCENT : undefined}>
          {scoreText(entries[0].result.total)}
        </p>
      )}
    </div>
  )
}

/** One thing the game gave the visitor: its mark, its value, big, and what it is. */
function Reward({ icon, mark, value, label, accent, muted }: { icon: IconSvgElement; mark?: ReactNode; value: ReactNode; label: string; accent?: boolean; muted?: boolean }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl bg-current/[0.07] px-3.5 py-2.5">
      {mark ?? (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-current/10" style={accent ? ACCENT : undefined}>
          <HugeiconsIcon icon={icon} strokeWidth={2} className={cn("size-5", muted && "opacity-70")} />
        </span>
      )}
      <span className="flex min-w-0 flex-col gap-1">
        <span className={cn("font-display text-lg leading-none font-semibold tabular-nums", muted && "opacity-80")} style={accent ? ACCENT : undefined}>
          {value}
        </span>
        <span className="truncate text-xs leading-none opacity-60">{label}</span>
      </span>
    </div>
  )
}

/**
 * What the game gave the visitor, under the podium: the experience (whatever the mode) and the rank points of a game that counted for the rank, with the emblem and the name of the rank the member has now, each in its own box once it is known. Nothing for a guest, who has neither, and nothing while the game is
 * not written down. The row opens when there is something to say, so that the card grows without a jump.
 */
function Rewards({ rank, emblem, motion }: { rank?: RankChange | null; emblem?: (rank: Rank) => ReactNode; motion: Motion }) {
  const ranked = !!rank?.ranked
  const points = ranked && rank.points !== null ? rank.points : null
  const xp = rank?.recorded && rank.xp && rank.xp > 0 ? rank.xp : null
  const tone = pointsTone(points)
  return (
    <AnimatePresence initial={false}>
      {(ranked || xp !== null) && (
        <animated.div key="rewards" {...rewardsMotion(motion)} className="shrink-0 overflow-hidden">
          <div aria-label="Rewards" role="group" className="flex gap-3">
            {xp !== null && <Reward icon={SparklesIcon} value={`+${xp} XP`} label="Experience" accent />}
            {ranked && (
              <Reward
                icon={points === null ? Award01Icon : points < 0 ? ArrowDown01Icon : ArrowUp01Icon}
                mark={rank.rank && emblem ? emblem(rank.rank) : undefined}
                value={points === null ? "Ranked" : pointsLabel(points)}
                label={points === null ? "Ranked game" : rank.rank ? rankLabel(rank.rank) : "Rank points"}
                accent={tone === "success"}
                muted={tone === "destructive"}
              />
            )}
          </div>
        </animated.div>
      )}
    </AnimatePresence>
  )
}

/** The veil between the board and the card: a light shade, darker round the card than at the edges of the screen, so the table as the game left it is still read; a press on it closes the card. No blur. */
export function GameOverVeil({ onClose, motion, className }: { onClose?: () => void; motion: Motion; className?: string }) {
  return (
    <animated.div
      aria-hidden
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: fade(motion, 0.3), ease: EASE_STANDARD }}
      className={cn("pointer-events-auto absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(0_0_0/45%),rgb(0_0_0/15%))]", className)}
    />
  )
}

/** The button that opens the card again once it is closed, in the middle of the foot of the screen: the game's main button. */
export function ResultsButton({ onOpen, className }: { onOpen?: () => void; className?: string }) {
  return (
    <span className="contents" style={GAME_OVER_FONTS}>
      <PrimaryButton onClick={onOpen} className={cn("pointer-events-auto h-12 w-auto max-w-none rounded-xl px-6 text-base font-semibold tracking-[-0.01em]! normal-case! shadow-[0_4px_14px_rgb(0_0_0/30%)] hover:scale-100", className)}>
        <span className="inline-flex items-center gap-2.5">
          <HugeiconsIcon icon={Award01Icon} strokeWidth={2} className="size-5" />
          Results
        </span>
      </PrimaryButton>
    </span>
  )
}

export type GameOverCardProps = {
  /** The game's look for the card (`UI_THEME.gameOver` over its defaults, `gameOverTheme`). */
  theme: GameOverTheme
  /** The game's look for the pictures of its players (`UI_THEME.seat` over its defaults, `seatTheme`). */
  seat: SeatTheme
  /** The skin's pattern, faint on the card. */
  pattern?: string | null
  /** The mark of a winner (the skin's host icon or a crown), drawn at the size classes it is given; it takes the colour of the text it sits in, which the card sets to its accent. */
  crown: CrownMark
  /** The name of the game, the small line over the title. Absent: no line. */
  game?: string
  /** How the game ended for the visitor. */
  summary: Summary
  /** The places from the first to the last: the players who share a rank share a place, and a table that plays together has a single one. */
  places: PodiumPlace[]
  /** The ids of the winners: nobody for a table that lost together. */
  winners: readonly string[]
  /** The table plays together and won or lost as one: the podium gives way to one place for everybody. */
  together?: "won" | "lost"
  /** The visitor's player id. */
  meId: string | null
  /** What the game gave the visitor: its rank points when it counted for the rank, and the experience ("+N XP", whatever the mode). Absent for a guest, and while it is not known. */
  rank?: RankChange | null
  /** The history of the game as the board gives its ticker (`groupTurns`: the newest turn first, each move rendered by the game). With it the card has its History view. */
  history?: readonly HistoryTurn[]
  /** The lines of the history say who did what themselves (the ticker's `sentences`: `Ben plays Duke`), so the history shows the player's picture before a line and no name. */
  sentences?: boolean
  /** The view that is open to begin with: the result. */
  defaultView?: GameOverView
  /** Where the vote for another game stands. */
  rematch: Rematch
  /** The vote of the visitor is being sent. */
  voting?: boolean
  /** Asks the table for another game. Absent: the button is off. */
  onRematch?: () => void
  /** Leaves the finished game for the platform. Absent: the button is off. */
  onContinue?: () => void
  /** Where a guest signs up (`/signup?next=…`): with it, the card invites the visitor to make an account, between the result and the buttons. Absent for a member. */
  signUpHref?: string
  /** Opens the share window of the result. Absent while its picture is being drawn. */
  onShare?: () => void
  /** The emblem of a rank, the platform's picture of its tier, 2.5rem wide: drawn beside the rank points. Absent: an arrow up or down. */
  emblem?: (rank: Rank) => ReactNode
  /** Closes the card, to look at the table. Absent: the card has no close button. */
  onClose?: () => void
  renderDetail?: ResultDetailRenderer
  /** How much it moves: `useMotion()` in a game, picked by hand in a specimen. */
  motion: Motion
  className?: string
}

/** The two buttons of the foot: the size of the platform's large control (3rem, a corner of 0.75rem), as wide as the card. */
const BUTTON = "h-12 w-full max-w-none rounded-xl px-4 text-base font-semibold tracking-[-0.01em]! normal-case! hover:scale-100 active:scale-[0.99]"

/**
 * The invitation of a guest to make an account, at the end of the game they just played: a box of the card's ink with its icon, one line that says what an account gives, a short one under it, and the link to the sign-up. A plain link: the sign-up is the hub's,
 * another root layout.
 */
export function SignUpInvite({ href }: { href: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-current/[0.07] py-2.5 pr-2.5 pl-3.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-current/10" style={ACCENT}>
        <HugeiconsIcon icon={UserAdd01Icon} strokeWidth={2} className="size-4" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-sm leading-tight font-semibold">Sign up to track your progress</span>
        <span className="text-xs leading-tight opacity-60">Your ranks, history and achievements.</span>
      </span>
      <a href={href} className="inline-flex h-9 shrink-0 items-center rounded-lg bg-current/15 px-3.5 text-sm font-semibold transition-colors hover:bg-current/25 motion-reduce:transition-none">
        Sign up
      </a>
    </div>
  )
}

/** A round button of the card's corner or foot, with an icon alone. */
const ICON_BUTTON = "grid shrink-0 cursor-pointer place-items-center bg-current/10 transition-colors hover:bg-current/20 disabled:cursor-wait disabled:opacity-40 motion-reduce:transition-none"

/**
 * The end screen: how the game ended for the visitor at the very top, the podium under it with what the game gave them, and the two buttons at its foot, with the share and the close in the corners of its head. The score of a game that counts no points is not written. `Rematch` says how many of
 * the players still at the table agreed, and a line under the buttons says who asked, whom the table waits for and who left (`rematchLine`).
 */
export function GameOverCard({ theme, seat, game, pattern, crown, summary, places, winners, together, meId, rank, history, sentences, defaultView = "result", rematch, voting = false, onRematch, onContinue, signUpHref, onShare, onClose, emblem, renderDetail, motion, className }: GameOverCardProps) {
  const base = useId()
  const [chosen, setChosen] = useState<GameOverView>(defaultView)
  const scored = summary.points !== null
  const line = rematchLine(rematch)
  const here = rematch.agreed.length + rematch.waiting.length
  // The count of the players who agreed means something while another game can still be played
  const asked = rematch.agreed.length > 0 && rematch.enough
  const entries = places.flatMap((place) => place.entries)
  // The scores line by line are for a game that counts points, the history for a game that gives it: a game with neither has the result alone, and no switch
  const views: GameOverView[] = ["result", ...(scored && !together ? (["scores"] as const) : []), ...(history && history.length > 0 ? (["history"] as const) : [])]
  const view = views.includes(chosen) ? chosen : "result"
  // A picture of a player is always round, whatever shape the game gives the seats on its table; the ring and the colour of the names stay the theme's
  const faces: SeatTheme = { ...seat, shape: "disc" }
  const won = summary.outcome === "win"
  const sub = resultLine(summary, places, winners, meId)
  const result = (
    <div className="flex flex-col gap-6">
      {together ? (
        <Together place={places[0] ?? { rank: 1, entries: [] }} won={together === "won"} meId={meId} scored={scored} seat={faces} crown={crown} />
      ) : (
        <Podium places={places} winners={winners} meId={meId} scored={scored} seat={faces} crown={crown} />
      )}
      <Rewards rank={rank} emblem={emblem} motion={motion} />
    </div>
  )
  const other =
    view === "history" && history ? (
      <HistoryPanel history={history} entries={entries} meId={meId} seat={faces} sentences={sentences} />
    ) : view === "scores" ? (
      <ScoresPanel places={places} winners={winners} meId={meId} scored={scored} together={together} seat={faces} crown={crown} renderDetail={renderDetail} />
    ) : null
  return (
    <animated.section
      aria-label="Game result"
      {...sectionMotion(motion)}
      className={cn("pointer-events-auto relative flex max-h-full w-full max-w-md flex-col border-[0.5px] font-sans tracking-[-0.01em] shadow-[0_10px_30px_rgb(0_0_0/35%)]", className)}
      style={{ ...gameOverStyle(theme), ...GAME_OVER_FONTS }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        {pattern && <div className="absolute inset-0 bg-[length:128px_128px] opacity-[0.07]" style={{ backgroundImage: `url(${pattern})` }} />}
        {/* The light at the head of the card: the accent for a win, the ink of the card for anything else */}
        <div
          className={cn(
            "absolute inset-x-0 top-0 h-56",
            won ? "bg-[radial-gradient(ellipse_75%_100%_at_50%_0%,color-mix(in_oklab,var(--go-accent)_30%,transparent),transparent)]" : "bg-[radial-gradient(ellipse_75%_100%_at_50%_0%,rgb(255_255_255/8%),transparent)]",
          )}
        />
      </div>

      <button type="button" aria-label="Share the result" title="Share the result" disabled={!onShare} onClick={onShare} className={cn(ICON_BUTTON, "absolute top-4 left-4 z-10 size-9 rounded-full")}>
        <HugeiconsIcon icon={Share08Icon} strokeWidth={1.8} className="size-4" />
      </button>
      {onClose && (
        <button type="button" aria-label="Close the result" title="Close" onClick={onClose} className={cn(ICON_BUTTON, "absolute top-4 right-4 z-10 size-9 rounded-full")}>
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-4" />
        </button>
      )}

      <div className="relative flex min-h-0 flex-1 flex-col gap-6 p-6 pt-8 short:gap-4 short:p-4 short:pt-5">
        {/* How it ended for the visitor comes first, at the very top of the card */}
        <header className="flex shrink-0 flex-col items-center gap-2 px-10 text-center">
          {game && <p className="ph-mask text-sm leading-none font-semibold opacity-60">{game}</p>}
          <h2 className="font-display text-4xl leading-none font-bold tracking-[-0.035em] text-balance short:text-3xl" style={won ? ACCENT : undefined}>
            {summary.title}
          </h2>
          {sub && <p className="ph-mask text-base leading-snug text-balance opacity-70">{sub}</p>}
          {views.length > 1 && <ViewSwitch views={views} value={view} onChange={setChosen} base={base} labels={{ result: "Result", scores: "Scores", history: "History" }} motion={motion} className="mt-3" />}
        </header>

        {/* The result gives the card its height, whichever view is open: it stays in place, unseen, under the scores or the history, which fill its room and scroll inside it. The card never changes size when a view is picked */}
        <div className="relative flex min-h-56 flex-1 flex-col overflow-y-auto [scrollbar-width:none]">
          {other ? (
            <div aria-hidden inert className="invisible">
              {result}
            </div>
          ) : views.length > 1 ? (
            <ViewPanel base={base} view="result" motion={motion}>
              {result}
            </ViewPanel>
          ) : (
            result
          )}
          {other && (
            <ViewPanel base={base} view={view} motion={motion} className="absolute inset-0">
              {other}
            </ViewPanel>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-3">
          {signUpHref && <SignUpInvite href={signUpHref} />}
          {/* Continue first, solid, then Rematch, its quiet form: one under the other, each as wide as the card */}
          <div className="flex flex-col gap-2">
            <PrimaryButton onClick={onContinue} disabled={!onContinue} className={cn(BUTTON, "shadow-none")}>
              <span className="inline-flex items-center gap-2">
                Continue
                <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
              </span>
            </PrimaryButton>
            <PrimaryButton
              onClick={onRematch}
              busy={voting}
              waiting={rematch.mine}
              disabled={!onRematch || !rematch.enough}
              className={cn(BUTTON, "border border-current/20 bg-current/[0.08] text-inherit shadow-none hover:bg-current/15 disabled:bg-current/[0.05]")}
            >
              <span className="inline-flex items-center gap-2">
                <HugeiconsIcon icon={rematch.mine ? Tick02Icon : RepeatIcon} strokeWidth={2} className="size-4" />
                Rematch
                {asked && (
                  <span className="tabular-nums opacity-60">
                    {rematch.agreed.length}/{here}
                  </span>
                )}
              </span>
            </PrimaryButton>
          </div>
          {line && (
            <p role="status" className="ph-mask text-center text-sm opacity-70">
              {line}
            </p>
          )}
        </div>
      </div>
    </animated.section>
  )
}
