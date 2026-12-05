"use client"

import { motion } from "motion/react"
import { Fragment, useState } from "react"
import { EASE_STANDARD, fade, type Motion, travel } from "../../lib/motion-preference"
import { useMotion } from "../../lib/use-motion"
import { shortName } from "../../lib/short-name"
import { useText } from "../skin-provider"
import { useGame } from "./context"
import { PlayerAvatar } from "./player-seat"
import { PromptLine } from "./prompt-line"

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
const fadeOf = (scrolled: boolean) => `linear-gradient(to bottom, ${scrolled ? "transparent 0%, black 12%" : "black 0%"}, black 55%, transparent 100%)`

/** One turn of the history as the view draws it: the small picture of its player, their name, and what they did */
export type TickerTurn = { key: string | number; avatar: React.ReactNode; name: React.ReactNode; entries: { key: string | number; node: React.ReactNode }[] }

/**
 * The turn banner as plain markup, with no game behind it: the docs draw this very component (`docs/design/04-in-game`), and `Ticker` fills it from the table.
 *
 * Its head is one block: the picture of the player whose turn it is (`avatar`, ringed in their colour by who gives it), with the main line and, under it, the information of the turn (`info`, rows of `TurnInfo`) beside it. The sentence of a step the table
 * cannot show (`prompt`) goes under the head. The history follows close under, quieter: a turn of one move is one line, a turn of several names its player once and hangs the moves on a thread that runs down from their picture, in the order they were
 * played. With `sentences`, the lines say who did it themselves and no name is put before them.
 */
export function TickerView({
  headKey,
  avatar,
  line,
  prompt,
  info,
  turns,
  sentences = false,
  historyLabel,
  motionMode,
}: {
  /** Changes when the main line says something else, so that it plays its entrance again */
  headKey: string
  avatar?: React.ReactNode
  line: React.ReactNode
  prompt?: React.ReactNode
  info?: React.ReactNode
  turns: TickerTurn[]
  sentences?: boolean
  historyLabel: string
  motionMode: Motion
}) {
  const [scrolled, setScrolled] = useState(false)
  const enter = { duration: fade(motionMode, 0.25), ease: EASE_STANDARD }
  return (
    <div className="pointer-events-none flex w-full max-w-lg min-w-0 flex-col gap-4 font-sans text-foreground short:max-w-72 short:gap-2.5">
      <div className="flex flex-col gap-2">
        <motion.div key={headKey} initial={{ opacity: 0, y: -travel(motionMode, 6) }} animate={{ opacity: 1, y: 0 }} transition={enter} className="flex items-center gap-2.5">
          {avatar}
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="font-display text-xl leading-none font-semibold tracking-[-0.01em] short:text-base">{line}</p>
            {info && <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm leading-none short:text-xs">{info}</div>}
          </div>
        </motion.div>
        <PromptLine prompt={prompt} motionMode={motionMode} />
      </div>
      {turns.length > 0 && (
        // what lies under the head follows it down and up as a sentence comes and goes, so that the history does not jump
        <motion.div
          layout="position"
          transition={enter}
          // a region that scrolls is reached with the keyboard too
          tabIndex={0}
          role="region"
          aria-label={historyLabel}
          className="pointer-events-auto max-h-56 w-fit max-w-full overflow-y-auto pb-6 pl-[0.5625rem] outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring/50 short:max-h-28 short:pb-3 [&::-webkit-scrollbar]:hidden"
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 2)}
          style={{ maskImage: fadeOf(scrolled), WebkitMaskImage: fadeOf(scrolled) }}
        >
          <ol className="flex flex-col items-start gap-2.5 text-sm leading-snug text-foreground/75 short:gap-1.5 short:text-xs">
            {turns.map((turn) => {
              // One move is one line with its player's picture before it; several hang on a thread under the picture. The entries keep their place in the list when a second one comes, so the first does not play its entrance again
              const alone = turn.entries.length === 1
              return (
                <motion.li key={turn.key} layout="position" initial={{ opacity: 0, y: -travel(motionMode, 8) }} animate={{ opacity: 1, y: 0 }} transition={enter} className="flex max-w-full gap-2">
                  <span className="flex shrink-0 flex-col items-center pt-px">
                    {turn.avatar}
                    {!alone && <span aria-hidden className="mt-1 w-px flex-1 rounded-full bg-foreground/25" />}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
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
 * Top-left of the screen, in the game's look: the state of the game, laid straight on the table with no card behind it. Whose turn it is, with that player's picture; what the game says besides (`status`: the round, what ends the game, as rows of
 * `TurnInfo`); the sentence of a step the table cannot show (`prompt`); then the history (newest first, fading out as it goes down).
 *
 * `prompt` is for a step the table cannot show by itself (a player to name, a number to choose): what can be played lights up on the table, and that is the instruction of an ordinary turn. One sentence in the game's words, in the visitor's language, and
 * nothing when the viewer has nothing of the kind to do. It is read out for visitors who do not see the screen (`PromptLine`).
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
 * It is text over the table: the head lets the pointer through to the table, and the history scrolls under the pointer (its box is as wide as its widest line, with no scrollbar), with nothing to fold. On a short viewport (a phone held sideways) it has
 * less height.
 */
export function Ticker({
  activePlayerId,
  waitingFor,
  idle,
  prompt,
  status,
  history,
  sentences = false,
}: {
  activePlayerId: string | null
  waitingFor?: readonly string[]
  /** Text when nobody has to play (default: the "waiting" / "game over" labels) */
  idle?: string
  /** The sentence of a step the table cannot show by itself, in the game's words, in the visitor's language; nothing (`null`) otherwise. A player named in it is a `PlayerName` */
  prompt?: React.ReactNode
  /** The information of the turn beside the main line: rows of `TurnInfo` (the round, what ends the game) and, when a row cannot say it, a component of the game's own */
  status?: React.ReactNode
  history: HistoryTurn[]
  /** The lines of the history say who did what themselves (`Ben plays Duke`, `You play…`), so no nickname is put before them. Default: a line is what the player did (`stays and banks 18`) and the ticker names them */
  sentences?: boolean
}) {
  const t = useText()
  const motionMode = useMotion()
  const { game, color } = useGame()
  const waiting = idle ?? (game.status === "over" ? t("gameOver") : t("waiting"))
  const me = game.meId
  const mine = me && waitingFor?.includes(me) ? me : null
  const several = waitingFor && !mine && waitingFor.length > 1 ? waitingFor : null
  const turn = waitingFor ? (mine ?? (waitingFor.length === 1 ? waitingFor[0]! : null)) : activePlayerId
  return (
    <TickerView
      headKey={several ? several.join(",") : (turn ?? waiting)}
      avatar={
        turn && (
          // the picture of the player whose turn it is, ringed in their colour: it says whose turn it is before a word is read
          <span className="shrink-0 rounded-full p-0.5 ring-2 short:hidden" style={{ "--tw-ring-color": color(turn) } as React.CSSProperties}>
            <PlayerAvatar playerId={turn} size="md" />
          </span>
        )
      }
      line={several ? <WaitingLabel playerIds={several} /> : turn ? <TurnLabel playerId={turn} /> : waiting}
      prompt={prompt}
      info={status || undefined}
      turns={history.map((entry) => ({ key: entry.key, avatar: <PlayerAvatar playerId={entry.playerId} size="xs" className="size-[1.125rem]" />, name: <PlayerName id={entry.playerId} />, entries: entry.entries }))}
      sentences={sentences}
      historyLabel={t("history")}
      motionMode={motionMode}
    />
  )
}
