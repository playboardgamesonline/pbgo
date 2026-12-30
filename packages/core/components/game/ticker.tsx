"use client"

import { motion } from "motion/react"
import { Fragment, useEffect, useState } from "react"
import { cn } from "@pbgo/ui/utils"
import { EASE_STANDARD, fade, type Motion, travel } from "../../lib/motion-preference"
import { useMotion } from "../../lib/use-motion"
import { useRail } from "../../lib/use-rail"
import { shortName } from "../../lib/short-name"
import { useText } from "../skin-provider"
import { useGame } from "./context"
import { PlayerAvatar } from "./player-seat"
import { OneLine } from "./one-line"
import { hasPrompt, PromptLine } from "./prompt-line"
import { useTurnHeld } from "./turn-held"
import { BreakRing, ROUND_BREAK_SECONDS } from "./round-break"

/** One turn of the history: its author and the actions shown (each action is rendered by the game). */
export type HistoryTurn = { key: string | number; playerId: string; entries: { key: string | number; node: React.ReactNode }[] }

/**
 * Groups a log into turns: a new turn on each change of author or after an event that ends the turn.
 * `actor(e)`: author of the event (null = ignored); `closes(e)`: the event ends its author's turn (e.g. a draw);
 * `render(e)`: rendering of the action (null = not shown).
 */
export function groupTurns<E>(
  log: E[],
  { actor, closes, render }: { actor: (e: E) => string | null; closes?: (e: E) => boolean; render: (e: E) => React.ReactNode | null },
): HistoryTurn[] {
  const turns: (HistoryTurn & { done: boolean })[] = []
  log.forEach((e, i) => {
    const last = turns.at(-1)
    const who = actor(e)
    if (closes?.(e)) {
      if (last && last.playerId === who) last.done = true
      return
    }
    const node = render(e)
    if (!who || node == null) return
    if (!last || last.done || last.playerId !== who) turns.push({ key: i, playerId: who, entries: [{ key: i, node }], done: false })
    else last.entries.push({ key: i, node })
  })
  return turns.reverse()
}

export function PlayerName({ id }: { id: string }) {
  const { nickname, color } = useGame()
  return (
    // a nickname is typed by its player: session recordings show it masked (`ph-mask`)
    <span className="ph-mask font-semibold brightness-150" style={{ color: color(id) }} title={nickname(id)}>
      {shortName(nickname(id))}
    </span>
  )
}

function TurnLabel({ playerId }: { playerId: string }) {
  const t = useText()
  const { game } = useGame()
  if (playerId === game.meId) return <>{t("yourTurn")}</>
  const [before, after] = t("turnOf").split("{name}")
  return (
    <>
      {before}
      <PlayerName id={playerId} />
      {after}
    </>
  )
}

/** "Waiting for A, B": several players are expected at once (a simultaneous step), each name in its player's color. */
function WaitingLabel({ playerIds }: { playerIds: readonly string[] }) {
  const t = useText()
  const [before, after] = t("waitingFor").split("{names}")
  return (
    <>
      {before}
      {playerIds.map((id, i) => (
        <Fragment key={id}>
          {i > 0 && ", "}
          <PlayerName id={id} />
        </Fragment>
      ))}
      {after}
    </>
  )
}

/** The history fades out at the bottom, and at the top once it has scrolled, so that a line is never cut off sharp */
const fadeOf = (scrolled: boolean) => `linear-gradient(to bottom, ${scrolled ? "transparent 0%, black 12%" : "black 0%"}, black var(--log-solid, 55%), transparent 100%)`

/** The rows of the information of the turn on their one line: a quiet dot between two of them */
const INFO_ROWS = "[&>div>*+*]:before:mr-[0.1em] [&>div>*+*]:before:text-foreground/40 [&>div>*+*]:before:content-['·']"

/** One turn of the history as the view draws it: the colour of its player's seat, their name, and what they did */
export type TickerTurn = { key: string | number; color: string | undefined; name: React.ReactNode; entries: { key: string | number; node: React.ReactNode }[] }

/**
 * The turn banner as plain markup, with no game behind it: the docs draw this very component (`docs/design/04-in-game`), and `Ticker` fills it from the table.
 *
 * Its head is one block: the picture of the player whose turn it is (`avatar`, ringed in their colour by who gives it), with the main line and, under it, the information of the turn (`info`, rows of `TurnInfo`) beside it. Under the head runs a hairline in that player's colour (`accent`), the twin of the one under the players' title at the other side of the screen: it is drawn anew when the turn changes. What the viewer has to do (`prompt`) is
 * not drawn (unless `showPrompt`): it is read out for visitors who do not see the screen. The history follows under it, quieter: the last turn in full strength and the older ones fainter, each behind a thin bar in its player's colour as tall as the turn, so that who did what is seen without a second row of pictures. A turn of one move is one line, a turn of several names its
 * player once and lists the moves under the name, in the order they were played. It is as tall as a few turns and opens under the pointer or the keyboard. With `sentences`, the lines say who did it themselves and no name is put before them.
 */
export function TickerView({
  headKey,
  avatar,
  accent,
  line,
  prompt,
  showPrompt = false,
  promptPicture,
  info,
  turns,
  sentences = false,
  low = false,
  crowned = false,
  column = false,
  historyLabel,
  motionMode,
}: {
  /** Changes when the main line says something else, so that it plays its entrance again */
  headKey: string
  avatar?: React.ReactNode
  /** The colour of the player whose turn it is, for the hairline under the head; the table's ink when it is nobody's */
  accent?: string
  line: React.ReactNode
  prompt?: React.ReactNode
  /** Draw `prompt` under the main line too (`showPrompt` of `Ticker`) */
  showPrompt?: boolean
  /** A picture of the game at the head of the prompt that is drawn (`promptPicture` of `Ticker`) */
  promptPicture?: string | null
  info?: React.ReactNode
  turns: TickerTurn[]
  sentences?: boolean
  /** The log rests at its last lines alone, as it does in a small window: a table of three, whose player on the left sits right under it */
  low?: boolean
  /** The main line says whose turn it is: in the column of information the crown of the players' list says it, so the picture and the line are not drawn there, and the line is read out alone */
  crowned?: boolean
  /** It is drawn in the column of information: what holds for the round comes first there, over the players, and stays where it is while the lines under them come and go */
  column?: boolean
  historyLabel: string
  motionMode: Motion
}) {
  const [scrolled, setScrolled] = useState(false)
  const hasShownPrompt = showPrompt && hasPrompt(prompt)
  const inHead = column ? undefined : info
  const enter = { duration: fade(motionMode, 0.25), ease: EASE_STANDARD }
  return (
    <div className="pointer-events-none flex w-full max-w-sm min-w-0 flex-col gap-3 font-sans text-foreground short:max-w-72 short:gap-2 rail:contents">
      <PromptLine prompt={prompt} />
      {column && info && <div className="mb-3 has-[>div>div:empty]:hidden font-display text-[length:calc(0.9375rem*var(--display-scale,1))] leading-none group-has-[[data-slot=social-dock][data-state=open]]/hud:invisible group-has-[[data-slot=social-dock][data-state=open]]/hud:transition-[visibility] group-has-[[data-slot=social-dock][data-state=open]]/hud:delay-250 group-has-[[data-slot=social-dock][data-state=open]]/hud:duration-0 rail:order-1"><OneLine className={INFO_ROWS}>{info}</OneLine></div>}
      <motion.div
        key={headKey}
        initial={{ opacity: 0, y: -travel(motionMode, 6) }}
        animate={{ opacity: 1, y: 0 }}
        transition={enter}
        // the picture beside two lines; in the column of information the second one has its whole width, under the picture
        className={cn("items-center gap-x-3 gap-y-2 rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:invisible rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:transition-[visibility] rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:delay-250 rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:duration-0 rail:order-3 rail:justify-end rail:gap-y-2.5 short:flex short:flex-col short:items-start short:gap-1.5", (!crowned || hasShownPrompt) && "rail:mt-5", avatar ? "grid grid-cols-[auto_minmax(0,1fr)] rail:grid-cols-[auto_fit-content(100%)]" : "flex flex-col items-start rail:items-end")}
      >
        {avatar && <div className={cn("short:hidden", crowned && "rail:hidden", (inHead || hasShownPrompt) && "row-span-2 rail:row-span-1")}>{avatar}</div>}
        <p className={cn("min-w-0 font-display text-2xl leading-none font-semibold tracking-[-0.015em] text-balance short:text-base rail:text-base rail:leading-tight", crowned && "rail:sr-only")}>{line}</p>
        {hasShownPrompt && (
          <motion.div
            key={typeof prompt === "string" ? prompt : undefined}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={enter}
            aria-hidden
            // one line: a player who knows the game reads it at a glance. `OneLine` shrinks the longest of them to the width of the column
            className="w-full max-w-full text-sm leading-snug text-foreground/80 short:text-xs rail:col-span-2"
          >
            <OneLine>
              {/* eslint-disable-next-line @next/next/no-img-element -- a picture of the board, already loaded by it and served as it is */}
              {promptPicture && <img src={promptPicture} alt="" className="h-[1.7em] w-auto shrink-0 rounded-[0.18em]" />}
              <span>{prompt}</span>
            </OneLine>
          </motion.div>
        )}
        {inHead && <OneLine className={cn("font-display text-sm leading-none short:text-xs", INFO_ROWS)}>{inHead}</OneLine>}
      </motion.div>
      <motion.div
        key={`line-${headKey}`}
        aria-hidden
        initial={{ opacity: 0, scaleX: motionMode === "reduced" ? 1 : 0.2 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: fade(motionMode, 0.45), ease: EASE_STANDARD }}
        className="h-px w-64 max-w-full origin-left short:w-48 rail:hidden"
        style={{ backgroundImage: `linear-gradient(to right, ${accent ?? "color-mix(in oklab, var(--foreground) 40%, transparent)"}, transparent)` }}
      />
      {turns.length > 0 && (
        <motion.div
          layout="position"
          transition={enter}
          // a region that scrolls is reached with the keyboard too
          tabIndex={0}
          role="region"
          aria-label={historyLabel}
          className={cn("pointer-events-auto w-fit max-w-72 overflow-y-auto pt-0.5 pb-6 transition-[max-height] duration-300 ease-standard outline-none [scrollbar-width:none] hover:max-h-72 focus-visible:max-h-72 focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none short:max-h-20 short:pb-3 short:hover:max-h-40 short:focus-visible:max-h-40 [&::-webkit-scrollbar]:hidden", low ? "max-h-16" : "max-h-32 snug:max-h-16", "rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:invisible rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:transition-[visibility] rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:delay-250 rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:duration-0 rail:order-4 rail:mt-5 rail:max-h-64 rail:min-h-0 rail:w-[max(12rem,78%)] rail:self-end rail:max-w-full rail:shrink rail:border-t rail:border-accent-game/30 rail:pt-4 rail:[--log-solid:60%] rail:hover:max-h-64 rail:focus-visible:max-h-64")}
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 2)}
          style={{ maskImage: fadeOf(scrolled), WebkitMaskImage: fadeOf(scrolled) }}
        >
          <ol className="flex flex-col items-start rail:items-end gap-2.5 text-sm leading-snug short:gap-1.5 short:text-xs">
            {turns.map((turn, index) => {
              // One move is one line; several are listed under the player's name. The entries keep their place in the list when a second one comes, so the first does not play its entrance again
              const alone = turn.entries.length === 1
              return (
                <motion.li key={turn.key} layout="position" initial={{ opacity: 0, y: -travel(motionMode, 8) }} animate={{ opacity: 1, y: 0 }} transition={enter} className={cn("flex max-w-full gap-2.5 transition-colors duration-300 motion-reduce:transition-none", index === 0 ? "text-foreground/95" : "text-foreground/60")}>
                  <span aria-hidden className={cn("my-0.5 w-0.5 shrink-0 rounded-full brightness-150 transition-opacity duration-300 motion-reduce:transition-none", index > 0 && "opacity-50")} style={{ background: turn.color }} />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    {!alone && !sentences && <span>{turn.name}</span>}
                    {turn.entries.map((entry) => (
                      <motion.span key={entry.key} initial={{ opacity: 0, y: -travel(motionMode, 6) }} animate={{ opacity: 1, y: 0 }} transition={enter} className="block min-w-0">
                        {alone && !sentences && <>{turn.name} </>}
                        {entry.node}
                      </motion.span>
                    ))}
                  </span>
                </motion.li>
              )
            })}
          </ol>
        </motion.div>
      )}
    </div>
  )
}

/**
 * The break between two rounds as a board gives it to the ticker: the round that is over, and where the break ends on the page's own clock (`deadlineAt` of the board, `performance.now()`), null while it is not known. A game that has its own word for a round gives
 * `unit`, that word with its number in the visitor's language ("Hand 3"), and the line reads "Hand 3 is over"; or the whole of `line`, when what it says is more than that the round is over ("Level 3 cleared")
 */
export type TickerBreak = { round: number; endsAt: number | null; unit?: string; line?: string }

/** The ring of a break, counted down on the page's clock: full while more than the break is left (the count of the round is still playing out on the table), then it empties; it steps once a second where motion is reduced */
function BreakCountdown({ endsAt, stepped }: { endsAt: number | null; stepped: boolean }) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (endsAt === null) return
    const timer = window.setInterval(() => setNow(performance.now()), stepped ? 1000 : 100)
    return () => window.clearInterval(timer)
  }, [endsAt, stepped])
  const left = endsAt === null ? ROUND_BREAK_SECONDS : Math.min(ROUND_BREAK_SECONDS, Math.max(0, (endsAt - now) / 1000))
  return <BreakRing seconds={ROUND_BREAK_SECONDS} left={left} className="short:hidden" />
}

/**
 * Top-left of the screen, in the game's look: the state of the game, laid straight on the table with no card behind it. Whose turn it is, with that player's picture; what the game says besides (`status`: the round, what ends the game, as rows of
 * `TurnInfo`); then the history (newest first, fading out as it goes down).
 *
 * The banner writes no instruction: what can be played lights up on the table. `prompt`, one sentence in the game's words, in the visitor's language, is what the viewer has to do, for visitors who do not see the screen: it is read out and is not drawn
 * (`PromptLine`), unless the game asks for it with `showPrompt` (Courtisans only, the owner's exception).
 *
 * `status` says only what the table does not show: a count that lies on the table is not said again, and what is about one player goes on that player's plate.
 *
 * `waitingFor` (`game.waitingFor`, what the game waits for) decides the main line when it is given: "Your turn" when I am one of
 * the players, "Waiting for A, B" when several others are, that player's turn when it is one. A board that holds the
 * announcement back (Courtisans during its opening animation) leaves it out. Without it, `activePlayerId` is whose turn it is.
 * Who has played and who is still to is the list of the players' (`TablePlayers`): the panel does not list the seats.
 *
 * A game whose lines already say who did it (`Ben plays Duke`, `You play…`) gives `sentences`, and the ticker puts no nickname in front of them.
 *
 * In the break between two rounds (`rest`) it is nobody's turn: the ring of the break takes the place of the picture and the line says which round is over (`docs/design/04-in-game/10-turn-and-round-end.md`).
 *
 * In the column of information (`lib/rail`) the crown that turns beside a player of the list says whose turn it is: the picture and the turn line are not drawn there, only what holds for the round and the lines of a table where nobody plays (it opens, a round is over). The log rests under it at its last turns and scrolls, narrower than the scores above it, which are the full width of the column, and as wide as them in a small window. Every block there lies against the right edge, each turn of the log as wide as its own words, while the text inside a block still reads from the left.
 *
 * It is text over the table: the head lets the pointer through to the table, and the history scrolls under the pointer (its box is as wide as its widest line, with no scrollbar), with nothing to fold. On a short viewport (a phone held sideways) it has
 * less height.
 */
export function Ticker({
  activePlayerId,
  waitingFor,
  idle,
  prompt,
  showPrompt = false,
  promptPicture,
  status,
  history,
  sentences = false,
  rest,
}: {
  activePlayerId: string | null
  waitingFor?: readonly string[]
  /** Text when nobody has to play (default: the "waiting" / "game over" labels) */
  idle?: string
  /** What the viewer has to do now, in one sentence of the game's words, in the visitor's language: read out for visitors who do not see the screen, drawn only with `showPrompt`; nothing (`null`) when they have nothing to do. A player named in it is a `PlayerName` */
  prompt?: React.ReactNode
  /**
   * Draw `prompt` under the main line as well, for a game whose players did not find what to do from the table's light alone (Courtisans: three cards a turn, one in each kind of zone, which replays showed players missing). The exception, not the rule: the
   * banner writes no instruction in any other game. One short, fixed sentence of the game's words
   */
  showPrompt?: boolean
  /** A picture of the game at the head of the prompt that is drawn: the back of its cards, a token */
  promptPicture?: string | null
  /** The information of the turn beside the main line: rows of `TurnInfo` (the round, what ends the game) and, when a row cannot say it, a component of the game's own */
  status?: React.ReactNode
  history: HistoryTurn[]
  /** The lines of the history say who did what themselves (`Ben plays Duke`, `You play…`), so no nickname is put before them. Default: a line is what the player did (`stays and banks 18`) and the ticker names them */
  sentences?: boolean
  /** The break between two rounds, while it runs: its ring and "Round 3 is over" in place of a player's turn */
  rest?: TickerBreak | null
}) {
  const t = useText()
  const motionMode = useMotion()
  const { game, color } = useGame()
  const rail = useRail()
  const waiting = idle ?? (game.status === "over" ? t("gameOver") : t("waiting"))
  const me = game.meId
  // Nobody may play yet. The table puts a round away and deals the next one: the game is in that one already, and the banner stays on the round that is over. The table opens: it is nobody's turn, and the banner says so until the last card is dealt
  const held = useTurnHeld()
  const [over, setOver] = useState<TickerBreak | null>(null)
  if (rest && (rest.round !== over?.round || rest.unit !== over?.unit)) setOver(rest)
  // A rematch opens on the same screen: the last round of the game before it is not said again
  if (over && !rest && game.status === "over") setOver(null)
  const kept = !rest && held ? over : null
  const opening = held && !rest && !kept
  const mine = me && waitingFor?.includes(me) ? me : null
  const several = waitingFor && !mine && waitingFor.length > 1 ? waitingFor : null
  const breakLine = ({ round, unit, line }: TickerBreak) => line ?? (unit ? t("unitOver", { unit }) : t("roundOver", { number: round }))
  const now = waitingFor ? (mine ?? (waitingFor.length === 1 ? waitingFor[0]! : null)) : activePlayerId
  // The game waits for nobody while the last move of a round plays out on the table: the banner stays on the player who made it, and never falls back to the words of a table that is being set
  const [played, setPlayed] = useState<string | null>(null)
  if (now && now !== played) setPlayed(now)
  const turn = opening ? null : (now ?? (!idle && !several && game.status === "playing" ? played : null))
  const crowned = !rest && !kept && !opening && game.status === "playing" && !!(several || turn)
  return (
    <TickerView
      crowned={crowned}
      column={rail > 0}
      // in the column the head draws no turn: it does not play its entrance again at each one
      headKey={crowned && rail > 0 ? "turn" : rest || kept ? `rest-${(rest ?? kept)!.round}` : opening ? waiting : several ? several.join(",") : (turn ?? waiting)}
      avatar={
        rest ? (
          <BreakCountdown endsAt={rest.endsAt} stepped={motionMode === "reduced"} />
        ) : (
          // the round is put away: the ring stays, empty, so that the line beside it does not move
          kept ? <BreakRing seconds={ROUND_BREAK_SECONDS} left={0} className="short:hidden" /> : turn && (
            // the picture of the player whose turn it is, ringed in their colour: it says whose turn it is before a word is read. A grid, so that the ring hugs the round picture (an inline box adds the line's height under it and the ring went oval)
            <span className="grid shrink-0 place-items-center rounded-full p-0.5 leading-none ring-2 short:hidden" style={{ "--tw-ring-color": color(turn) } as React.CSSProperties}>
              <PlayerAvatar playerId={turn} size="md" />
            </span>
          )
        )
      }
      accent={!rest && !kept && turn ? color(turn) : undefined}
      line={rest || kept ? breakLine((rest ?? kept)!) : opening ? waiting : several ? <WaitingLabel playerIds={several} /> : turn ? <TurnLabel playerId={turn} /> : waiting}
      prompt={kept || opening ? null : prompt}
      showPrompt={showPrompt}
      promptPicture={promptPicture}
      info={status || undefined}
      turns={history.map((entry) => ({ key: entry.key, color: color(entry.playerId), name: <PlayerName id={entry.playerId} />, entries: entry.entries }))}
      sentences={sentences}
      low={game.players.length === 3}
      historyLabel={t("history")}
      motionMode={motionMode}
    />
  )
}
