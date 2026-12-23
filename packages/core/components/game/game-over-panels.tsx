"use client"

import { motion as animated } from "motion/react"
import { SCROLL_EDGES, useScrollEdges } from "./scroll-edges"
import { useEffect, useMemo, useRef, type KeyboardEvent, type ReactNode } from "react"
import { cn } from "@pbgo/ui/utils"
import type { GameOverEntry } from "../../lib/game-over"
import { EASE_STANDARD, fade, travel, type Motion } from "../../lib/motion-preference"
import { seatAvatar } from "../../lib/seat-avatar"
import type { SeatTheme } from "../../lib/ui-theme"
import { ACCENT, Details, type CrownMark, type PodiumPlace, type ResultDetailRenderer } from "./game-over-parts"
import { SeatAvatarMark, SeatLabel } from "./seat-label"
import type { HistoryTurn } from "./ticker"
import { useText } from "../skin-provider"

// The views of the end screen besides its result, and the switch that opens them: the scores of every player line by line, for a game that counts points, and the history of the game (every turn, the way the board tells it), for a game that gives it.
// Pure presentation, in the game's look: the ink is the text colour, every tint is `current`, the accent is `--go-accent`.

export const VIEWS = ["result", "scores", "history"] as const
export type GameOverView = (typeof VIEWS)[number]

export const tabId = (base: string, view: GameOverView) => `${base}-tab-${view}`
export const panelId = (base: string) => `${base}-panel`

/**
 * The switch between the views of the card: a pill with a word for each, the open one on a lighter pill that slides from one to the next. It is a tab list: the arrow keys, Home and End move between the views and open the one they reach, and only the
 * open one is in the tab order. With reduced motion the pill jumps.
 */
export function ViewSwitch({ views, value, onChange, base, labels, motion, className }: { views: readonly GameOverView[]; value: GameOverView; onChange: (view: GameOverView) => void; base: string; labels: Record<GameOverView, string>; motion: Motion; className?: string }) {
  const t = useText()
  const buttons = useRef<Partial<Record<GameOverView, HTMLButtonElement | null>>>({})
  function onKeyDown(event: KeyboardEvent, index: number) {
    const last = views.length - 1
    const target = event.key === "ArrowRight" ? (index === last ? 0 : index + 1) : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1) : event.key === "Home" ? 0 : event.key === "End" ? last : null
    if (target === null) return
    event.preventDefault()
    const view = views[target]!
    onChange(view)
    buttons.current[view]?.focus()
  }
  return (
    <div role="tablist" aria-label={t("resultViews")} className={cn("inline-flex shrink-0 gap-1 rounded-full bg-current/[0.08] p-1", className)}>
      {views.map((view, index) => {
        const open = view === value
        return (
          <button
            key={view}
            ref={(element) => {
              buttons.current[view] = element
            }}
            type="button"
            role="tab"
            id={tabId(base, view)}
            aria-selected={open}
            aria-controls={panelId(base)}
            tabIndex={open ? 0 : -1}
            onClick={() => onChange(view)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "relative inline-flex h-8 tracking-[-0.01em]! normal-case! cursor-pointer items-center rounded-full px-3.5 text-sm leading-none font-semibold transition-opacity outline-none focus-visible:ring-2 focus-visible:ring-current/40 motion-reduce:transition-none",
              open ? "opacity-100" : "opacity-55 hover:opacity-90",
            )}
          >
            {open && <animated.span layoutId={`${base}-pill`} aria-hidden className="absolute inset-0 rounded-full bg-current/15" transition={motion === "reduced" ? { duration: 0 } : { duration: 0.25, ease: EASE_STANDARD }} />}
            <span className="relative">{labels[view]}</span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * The switch between the views as dots under them, one for each view, the open one longer and lit: the words of the views are their names, read by a screen reader and shown when a dot is hovered. It is the same tab list as `ViewSwitch`: the arrow keys, Home and End
 * move between the views, and only the open one is in the tab order.
 */
export function ViewDots({ views, value, onChange, base, labels, motion, className }: { views: readonly GameOverView[]; value: GameOverView; onChange: (view: GameOverView) => void; base: string; labels: Record<GameOverView, string>; motion: Motion; className?: string }) {
  const t = useText()
  const buttons = useRef<Partial<Record<GameOverView, HTMLButtonElement | null>>>({})
  function onKeyDown(event: KeyboardEvent, index: number) {
    const last = views.length - 1
    const target = event.key === "ArrowRight" ? (index === last ? 0 : index + 1) : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1) : event.key === "Home" ? 0 : event.key === "End" ? last : null
    if (target === null) return
    event.preventDefault()
    const view = views[target]!
    onChange(view)
    buttons.current[view]?.focus()
  }
  return (
    <div role="tablist" aria-label={t("resultViews")} className={cn("flex shrink-0 items-center justify-center gap-1", className)}>
      {views.map((view, index) => {
        const open = view === value
        return (
          <button
            key={view}
            ref={(element) => {
              buttons.current[view] = element
            }}
            type="button"
            role="tab"
            id={tabId(base, view)}
            aria-selected={open}
            aria-controls={panelId(base)}
            aria-label={labels[view]}
            title={labels[view]}
            tabIndex={open ? 0 : -1}
            onClick={() => onChange(view)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className="group grid h-6 cursor-pointer place-items-center px-1 outline-none"
          >
            <span
              aria-hidden
              className={cn(
                "block h-2 rounded-full bg-current transition-[width,opacity] group-focus-visible:ring-2 group-focus-visible:ring-current/40 motion-reduce:transition-none",
                open ? "w-6 opacity-90" : "w-2 opacity-30 group-hover:opacity-60",
              )}
              style={{ transitionDuration: motion === "reduced" ? "0ms" : "250ms" }}
            />
          </button>
        )
      })}
    </div>
  )
}

/** The open view: it comes in with a short fade and, unless motion is reduced, a slight rise. The result is as tall as what it holds; the scores and the history fill the room of the result, so that the card keeps its size, and scroll inside it. */
export function ViewPanel({ base, view, motion, children, className }: { base: string; view: GameOverView; motion: Motion; children: ReactNode; className?: string }) {
  return (
    <animated.div
      key={view}
      role="tabpanel"
      id={panelId(base)}
      aria-labelledby={tabId(base, view)}
      initial={{ opacity: 0, y: travel(motion, 6) }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: fade(motion, 0.2), ease: EASE_STANDARD }}
      className={cn("flex min-h-0 flex-col", className)}
    >
      {children}
    </animated.div>
  )
}

/** A region that scrolls is reached with the keyboard too. Its bar is not drawn: the rows that go under its foot say that there is more. */
/** Its edges fade where there is more past them (`useScrollEdges`). */
const SCROLLER = "h-full min-h-0 overflow-y-auto outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-current/30"

type ScoresProps = {
  places: PodiumPlace[]
  winners: readonly string[]
  meId: string | null
  /** The game counts points: the total and the lines exist. */
  scored: boolean
  /** The table plays together: nobody beat anybody, so there are no places to number. */
  together?: "won" | "lost"
  seat: SeatTheme
  crown: CrownMark
  renderDetail?: ResultDetailRenderer
}

/**
 * The scores, line by line: a box for every player, from the first place to the last, with where they came (a crown for a winner), their picture and name (the visitor's lit and marked "you", a team's name after the names of its players), their
 * total, big, in the accent for a winner, and under them the lines of their score (chips, or what the game draws itself). The list opens on the visitor's box when the boxes do not all fit: their own score is what they came to read.
 */
export function ScoresPanel({ places, winners, meId, scored, together, seat, crown, renderDetail }: ScoresProps) {
  const t = useText()
  const rows = places.flatMap((place) => place.entries.map((entry) => ({ entry, place })))
  const scroller = useRef<HTMLDivElement>(null)
  const mine = useRef<HTMLLIElement>(null)
  useEffect(() => {
    const box = scroller.current
    const row = mine.current
    if (!box || !row) return
    // Only when the row is not fully in view; the scroller is the row's offset parent, so its offsets are the list's own
    if (row.offsetTop < box.scrollTop || row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = Math.max(0, row.offsetTop - (box.clientHeight - row.offsetHeight) / 2)
  }, [])
  useScrollEdges(scroller)
  return (
    <div ref={scroller} role="region" aria-label={t("finalRanking")} tabIndex={0} className={cn(SCROLLER, SCROLL_EDGES, "relative rounded-xl")}>
      <ol className="flex flex-col gap-1.5">
        {rows.map(({ entry, place }) => {
          const { result, nickname, color, imageUrl } = entry
          const winner = winners.includes(result.playerId)
          const me = result.playerId === meId
          const detail = scored ? renderDetail ? renderDetail(result, { large: false, centered: false }) : result.detail.length > 0 ? <Details result={result} /> : null : null
          return (
            <li key={result.playerId} ref={me ? mine : undefined} className={cn("flex flex-col gap-2.5 rounded-xl px-4 py-3", me ? "bg-current/[0.13]" : "bg-current/[0.06]")}>
              <div className="flex items-center gap-3">
                <span className="grid w-5 shrink-0 place-items-center font-display text-base font-semibold tabular-nums">
                  {winner ? (
                    <span role="img" aria-label={t("winner")} className="inline-flex" style={ACCENT}>
                      {crown("size-5")}
                    </span>
                  ) : together ? null : (
                    <span className="opacity-50">{place.rank}</span>
                  )}
                </span>
                <SeatLabel nickname={nickname} color={color} imageUrl={imageUrl} theme={seat} className="min-w-0 flex-1 gap-2.5 text-base font-semibold" nameClassName={seat.name === "seat" ? "brightness-150" : undefined}>
                  {me && <span className="rounded-full bg-current/15 px-1.5 py-0.5 text-[0.6875rem] leading-none font-semibold">{t("youName")}</span>}
                  {place.label && <span className="truncate text-sm font-normal opacity-60">{place.label}</span>}
                </SeatLabel>
                {scored && (
                  <span className="shrink-0 font-display text-2xl leading-none font-semibold tabular-nums" style={winner ? ACCENT : undefined}>
                    {result.total}
                  </span>
                )}
              </div>
              {detail && <div className="pl-8">{detail}</div>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/**
 * The history of the game, turn by turn from the first to the last, drawn as the log of the board is: the picture and the name of who took the turn, and what they did under them, on a thread when there are several moves, each written the way the
 * board's own history writes it (`HistoryTurn`: the game renders its moves). The board's history lists the newest turn first; here the game is told in the order it was played. A game whose lines say who did what themselves (`sentences`, as the
 * ticker's) has the player's picture before the line and no name.
 */
export function HistoryPanel({ history, entries, meId, seat, sentences = false }: { history: readonly HistoryTurn[]; entries: readonly GameOverEntry[]; meId: string | null; seat: SeatTheme; sentences?: boolean }) {
  const t = useText()
  const turns = useMemo(() => [...history].reverse(), [history])
  const players = useMemo(() => new Map(entries.map((entry) => [entry.result.playerId, entry])), [entries])
  const log = useRef<HTMLDivElement>(null)
  useScrollEdges(log)
  return (
    <div ref={log} role="region" aria-label={t("gameHistory")} tabIndex={0} className={cn(SCROLLER, SCROLL_EDGES, "rounded-xl bg-current/[0.06] px-5 py-4")}>
      <ol className="flex flex-col gap-3">
        {turns.map((turn) => {
          const who = players.get(turn.playerId)
          const me = turn.playerId === meId
          const face = who && <SeatAvatarMark avatar={seatAvatar({ nickname: who.nickname, color: who.color, imageUrl: who.imageUrl })} theme={seat} size="sm" className="size-6 shrink-0 text-xs" />
          const name = who && (
            <span className={cn("ph-mask font-semibold", seat.name === "seat" && "brightness-150")} style={seat.name === "seat" ? { color: who.color } : undefined}>
              {who.nickname}
            </span>
          )
          const single = turn.entries.length === 1
          return (
            <li key={turn.key} className="flex min-w-0 flex-col gap-1 text-base leading-snug">
              <div className="flex min-w-0 items-start gap-2.5">
                {face ?? <span className="size-6 shrink-0" />}
                <p className="min-w-0 pt-px">
                  {!sentences && name}
                  {!sentences && me && <span className="ml-1.5 text-sm opacity-60">{t("you")}</span>}
                  {single && <span className={cn("opacity-80", !sentences && "ml-1.5")}>{turn.entries[0]!.node}</span>}
                </p>
              </div>
              {!single && (
                <ul className="ml-3 flex min-w-0 flex-col gap-0.5 border-l border-current/25 pl-[1.375rem]">
                  {turn.entries.map((entry) => (
                    <li key={entry.key} className="min-w-0 opacity-80">
                      {entry.node}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
