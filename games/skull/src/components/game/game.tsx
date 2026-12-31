"use client"

import { BetMoment, betValues, PromptMoment } from "@pbgo/core/components/game/bet-moment"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker, TurnInfo, useAnnouncements } from "@pbgo/core/components/game/hud"
import { useInfoMoments } from "@pbgo/core/components/game/info-moment"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import { useMoveClock, useToldLog } from "@pbgo/core/components/game/use-move-clock"
import { useMoves } from "@pbgo/core/components/game/use-moves"
import { useSkin } from "@pbgo/core/components/skin-provider"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { useMotion } from "@pbgo/core/lib/use-motion"
import { GOAL, type GameEvent, type PlayerView } from "@skull/engine"
import dynamic from "next/dynamic"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { discName } from "../../lib/disc-name"
import { fill, type Vocabulary } from "../../lib/words"
import { timelineOf } from "../board/pacing"
import type { BoardAction } from "../board/scene"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** A table of 6 can lay 24 discs: a long row of numbers takes smaller buttons, to stay on one line above the table, and on a phone it stands between the line of the turn and the dock */
const SMALL_BIDS = "short:left-60 short:right-20 short:px-0 [&_[role=group]]:gap-1.5 [&_button]:size-9 [&_button]:text-base"

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the pictures and the words of the board */
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  /** Where the clock of the break between two rounds ends */
  deadlineAt?: number | null
  onLoaded?: () => void
}

export function Game(props: Props) {
  const view = props.game.view
  if (!view) return null
  return (
    <GameProvider game={props.game} view={view}>
      <Board {...props} />
    </GameProvider>
  )
}

/** A line of the history: what happened, in the game's words */
function sentenceOf(event: GameEvent, words: Vocabulary, nickname: (id: string) => string): string {
  switch (event.type) {
    case "round":
      return fill(words.logRound, { round: event.round, name: nickname(event.first) })
    case "placed":
      return words.logPlaced
    case "bid":
      return fill(words.logBid, { count: event.amount })
    case "passed":
      return words.logPassed
    case "challenge":
      return fill(words.logChallenge, { count: event.amount })
    case "flipped":
      return fill(words.logFlipped, { name: nickname(event.owner), disc: discName(words, event.disc.type) })
    case "won":
      return words.logWon
    case "failed":
      return event.owner === event.playerId ? words.logFailedOwn : fill(words.logFailed, { name: nickname(event.owner) })
    case "lost":
      return event.disc ? fill(words.logLostKnown, { disc: discName(words, event.disc) }) : words.logLost
    case "out":
      return words.logOut
    case "starter":
      return fill(words.logStarter, { name: nickname(event.starter) })
    case "over":
      return words.logOver
  }
}

const actorOf = (event: GameEvent): string | null => ("playerId" in event ? event.playerId : event.type === "over" ? event.winner : null)

/** What the viewer has to do now: read out for screen readers by the ticker; the bid and the disc to give up have their sentence drawn at the top of the screen */
function promptOf({ moves, stage }: PlayerView, words: Vocabulary): string | null {
  if (!moves) return null
  if (stage === "place") return words.promptPlace
  if (moves.pass) return words.promptBid
  if (moves.bid) return words.promptTurn
  if (moves.discard) return words.promptDiscard
  return moves.starter.length > 0 ? words.promptStarter : words.promptFlip
}

function Board({ data, onUpdate, onLeave, held = false, deadlineAt = null, onLoaded }: Props) {
  const api = useApi()
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const { words } = catalog
  const { playerColors } = useSkin()
  const { game, view, nickname } = useGame<PlayerView>()
  const log = useGameLog<GameEvent>()
  const [opening] = useState(() => game.status === "starting")
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
  const { busy, playing } = useMoveClock(timeline, held && opening)
  // The history never says what a disc is before it is turned over
  const told = useToldLog(log, timeline, busy, held)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const { send: sendMove, sending } = useMoves<BoardAction | { type: "bid"; amount: number }>(game, onUpdate)
  // The disc of the move on its way: the board has it where it goes before the server answers
  const [sent, setSent] = useState<number | null>(null)
  const send = useCallback(
    (action: BoardAction | { type: "bid"; amount: number }) => {
      setSent("disc" in action ? action.disc : null)
      return sendMove(action)
    },
    [sendMove],
  )
  const previous = useRef<{ stage: PlayerView["stage"]; turn: string | null } | null>(null)

  const meId = view.me?.id ?? null
  const { stage, moves, bid } = view
  const ended = stage === "over"
  const manyBids = !!moves?.bid && moves.bid.max - moves.bid.min >= 9
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)
  const winner = view.results?.winners[0] ?? null
  // Whose turn it is, told apart from the turn before: a player may start two rounds in a row
  const turn = stage === "turn" || stage === "bid" ? `${view.round}:${view.activeId}` : null

  // A challenger's own discs come first, whatever they think: they turn over by themselves, each one looked at before the next. Tried once a disc, and the mat can be pressed if the move did not go
  const ownFlip = !busy && !held && !sending && moves?.flip.length === 1 && moves.flip[0] === meId ? game.version : null
  const flipTried = useRef(-1)
  useEffect(() => {
    if (ownFlip === null || meId === null || flipTried.current === ownFlip) return
    flipTried.current = ownFlip
    void send({ type: "flip", owner: meId })
  }, [ownFlip, meId, send])

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { stage, turn }
    if (ended) {
      if (before?.stage === "over" || !winner) return
      const byChallenges = view.players.find(({ id }) => id === winner)!.wins === view.goal
      announce(fill(words.victory, { name: nickname(winner) }), meId && winner !== meId ? "defeat" : "victory", { subtitle: byChallenges ? (view.goal === GOAL ? words.victoryChallenges : words.won) : words.victoryLast, ...(winner === meId ? { sound: "victory" as const } : {}), seats: seatsFor([winner]), replace: ["round", "turn"] })
      return
    }
    // One short fixed phrase for each moment, never one picked at random among several
    if (!before ? opening : before.stage === "over") announce(words.start, "start")
    if (!before) return
    if (stage === "challenge" && before.stage !== "challenge" && bid) announce(words.challenge, "round", { subtitle: fill(words.challengeDetail, { name: nickname(bid.playerId), count: bid.amount }), seats: seatsFor([bid.playerId]), replace: ["turn"] })
    if (before.stage === "challenge" && stage !== "challenge") {
      // The skull of a player who is out has left the table with them: the log says that they lost
      const skull = timeline.lost !== null || view.players.some(({ stack }) => stack.some(({ type }) => type === "skull"))
      announce(skull ? words.failed : words.won, "round", { replace: ["round"] })
    }
    if (turn && meId && view.activeId === meId && before.turn !== turn) announce(words.yourTurn, "turn", { sound: "turn", replace: ["turn"], seats: seatsFor([meId]) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last stage or turn, so it runs on those and on the start screen going, never on every new view
  }, [stage, turn, held])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  // The commands of the game and the replay of its announcements: folders of the debug panel, which never runs in production
  useDebugFolder(
    {
      folder: "Phases",
      tab: "GAME",
      closed: false,
      schema: ({ button }) => ({
        "START · new game": button(() => runDebugCommand("start")),
        "NEXT TURN · auto play": button(() => runDebugCommand("turn")),
        "BIDDING · opened": button(() => runDebugCommand("bidding")),
        "CHALLENGE · begins": button(() => runDebugCommand("challenge")),
        "OWN SKULL · disc to lose": button(() => runDebugCommand("ownSkull")),
        "MATCH POINT · one win each": button(() => runDebugCommand("matchPoint")),
        "END · play to the end": button(() => runDebugCommand("over")),
      }),
    },
    [game.code],
  )
  useDebugFolder({
    folder: "Replay",
    tab: "TRANSITION",
    order: 1,
    closed: false,
    schema: ({ button }) => ({
      "Start announcement": button(() => announce(words.start, "start")),
      "Challenge announcement": button(() => announce(words.challenge, "round")),
      "Challenge won": button(() => announce(words.won, "round")),
      Skull: button(() => announce(words.failed, "round")),
    }),
  })

  const history = useMemo(
    () =>
      groupTurns(
        told.map((line) => line.event),
        { actor: actorOf, render: (event) => sentenceOf(event, words, nickname) },
      ),
    [told, words, nickname],
  )

  // What another player did to the viewer, said on their screen alone: the disc that was taken from them, which nobody else knows
  const moments = useInfoMoments<GameEvent>({
    log,
    held,
    paused: !!current || busy,
    momentOf: (event) => (event.type === "lost" && event.playerId === meId && event.by && event.disc ? { by: event.by, text: event.disc === "skull" ? words.takenSkull : words.takenFlower, place: "middle" } : null),
  })

  return (
    <GameHud
      onLeave={onLeave}
      ticker={
        <Ticker
          activePlayerId={view.activeId}
          waitingFor={ended ? undefined : game.waitingFor}
          prompt={sending ? null : promptOf(view, words)}
          status={
            !ended && (
              <>
                <TurnInfo picture={catalog.discUrl} text={words.round} values={{ round: view.round }} />
                <TurnInfo text={words.onTable} values={{ count: view.onTable }} />
              </>
            )
          }
          history={history}
          rest={stage === "between" && !busy ? { round: view.round, endsAt: deadlineAt } : null}
        />
      }
      overlay={
        <>
          {announcement}
          {/* The numbers the viewer may name slide in at the top of the screen, under what they may do, with the cross that passes after them; a press bids or passes at once */}
          <BetMoment airy open={!!moves?.bid && !held && !busy} values={moves?.bid ? betValues(moves.bid.min, moves.bid.max) : []} disabled={sending} prompt={moves?.pass ? words.promptBid : words.promptTurn} label={words.bid} pass={moves?.pass ? { label: words.pass, onPress: () => void send({ type: "pass" }) } : undefined} className={manyBids ? SMALL_BIDS : undefined} onPick={(amount) => void send({ type: "bid", amount })} />
          {/* The disc to give up is chosen on the table: the sentence says it, at the place of the bid's */}
          <PromptMoment open={!!moves?.discard && !held && !busy} prompt={words.promptDiscard} />
          {moments}
          <StalledTurn onUpdate={onUpdate} />
          {ended && !current && !busy && <GameOver onUpdate={onUpdate} history={history} />}
          <DebugSlot />
        </>
      }
    >
      <Scene view={view} catalog={catalog} onAction={(action) => void send(action)} sending={sending} sent={sending ? sent : null} timeline={timeline} playing={playing} busy={busy} held={held} onLoaded={onLoaded} />
    </GameHud>
  )
}
