"use client"

import type { PlayerView, SkullKingEvent } from "@skull-king/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver, winnerAnnouncement } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker, TurnInfo, useAnnouncements } from "@pbgo/core/components/game/hud"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import { useMoveClock, useToldLog } from "@pbgo/core/components/game/use-move-clock"
import { useMoves } from "@pbgo/core/components/game/use-moves"
import { usePlayAhead } from "@pbgo/core/components/game/use-play-ahead"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import { pointsKey } from "@pbgo/core/lib/game-over"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { useMotion } from "@pbgo/core/lib/use-motion"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { actorsOf, sentenceOf } from "../../lib/history"
import { fill } from "../../lib/words"
import { timelineOf } from "../board/pacing"
import { type Choice, type ClientAction, NO_CHOICE, promptOf, stepOf, validChoice } from "../board/turn"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** A round that ended before the engine had its break (no clock on it): the next dealer's board still deals the next round, after this long, in milliseconds */
const LEGACY_DEAL_DELAY = 4500

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the faces and the backs of the cards, the bid cards, the suits, the names of the special faces and the words of the board, from Sanity */
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  /** Where the table's clock ends on the page's own clock: the end of the break between two rounds */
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

/** Under the main line of the ticker: the round going on and the rounds of a game */
function RoundStatus({ catalog }: { catalog: ClientCatalog }) {
  const { view } = useGame<PlayerView>()
  return <TurnInfo picture={catalog.bids.back ?? catalog.backUrl} text={view.round > view.rounds ? catalog.words.extraRound : catalog.words.roundOf} values={{ number: view.round, count: view.rounds }} />
}

function Board({ onUpdate, onLeave, held = false, deadlineAt = null, onLoaded, data }: Props) {
  const t = useText()
  const api = useApi()
  const { playerColors } = useSkin()
  const { game, view, nickname } = useGame<PlayerView>()
  // What the server sends is the catalog of Sanity; a board shown with none (the admin's preview) reads every word as missing
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const { words } = catalog
  // What happened, as the platform keeps it for the table and sends it to this player: the state and the view hold no log
  const log = useGameLog<SkullKingEvent>()
  // How long the last move takes to play out (`timelineOf`). The board draws the view at once; what it holds back waits for that time: the cards that fly, the announcements and the end screen. A table that is opened, or reloaded, is drawn as it is and plays
  // nothing (`playing`), but for the opening deal, which is drawn when the start screen goes. Only a table opened while it is starting holds its opening behind the screen (`opening`)
  const [opening] = useState(() => game.status === "starting")
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
  const { busy, playing } = useMoveClock(timeline, held && opening)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const previous = useRef<{ round: number; turn: string | null; phase: string } | null>(null)
  const { send: sendMove, sending } = useMoves<ClientAction>(game, onUpdate)
  // What the viewer has picked (`turn.ts`): the Tigress, while they say what she is played as. A pick that no longer fits the view (the turn passed) is dropped
  const [picked, setPicked] = useState<Choice>(NO_CHOICE)
  const choice = validChoice(view, picked)
  if (choice !== picked) setPicked(choice)

  const meId = view.me?.id ?? null
  const phase = view.phase
  // The player the game waits for alone: who plays a card, or deals once a round is over; nobody while every player bids at once, and once the game is over
  const turn = phase.kind === "play" ? phase.player : phase.kind === "between" ? phase.dealer : null
  const myTurn = !!meId && phase.kind === "play" && phase.player === meId
  const ended = phase.kind === "over"
  const step = stepOf(view)
  // The players shown with an announcement: the viewer for "your turn", the winners for the victory
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { round: view.round, turn, phase: phase.kind }
    if (phase.kind === "over") {
      if (before?.phase !== "over") {
        const { phrase, detail, winners, kind } = winnerAnnouncement(game, view, [t("winnerTitle")], (points) => t(pointsKey(points), { points }), t("defeatTitle"))
        announce(phrase, kind, { subtitle: detail, sound: kind === "victory" ? "victory" : undefined, seats: seatsFor(winners) })
      }
      return
    }
    // the start of a game: the opening of a table opened while it was starting, or a rematch. A game under way that is opened or reloaded is not started again
    if (!before ? opening : before.phase === "over") announce(words.start, "start", { subtitle: fill(words.roundOf, { number: view.round, count: view.rounds }) })
    // the last bid is in: every bid is shown together, as the booklet's chant says (p. 6)
    if (before?.phase === "bid" && phase.kind === "play" && before.round === view.round) announce(words.bidsShown, "round")
    if (myTurn && (before?.turn !== turn || before?.round !== view.round || before?.phase !== phase.kind)) announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase, round or turn, so it runs on those and on the start screen going, never on every new view
  }, [phase.kind, view.round, turn, held])

  // A card picked before the viewer's turn is played by itself when it comes, if the lead suit still allows it
  const ahead = usePlayAhead<number>({
    phase: step.kind === "play" ? "turn" : step.kind === "ahead" ? "ahead" : "closed",
    busy: busy || sending || held,
    allowed: (card) => step.kind === "play" && step.playable.includes(card),
    play: (card) => void send({ type: "play", card }),
  })

  /** What the viewer does: a bid, a card, the next round dealt. One move at a time: nothing can be pressed until the answer comes, and a refusal is a toast */
  async function send(action: ClientAction) {
    ahead.clear()
    if (await sendMove(action)) setPicked(NO_CHOICE)
  }

  // The next round is dealt by the engine's clock, at the end of the break: no board deals it (`docs/design/04-in-game/10-turn-and-round-end.md`). Only a round that ended before the break existed, and so has no clock, is still dealt by the next dealer's board (`step.kind === "deal"`)
  const dealDue = step.kind === "deal" && !busy && !sending && !held
  useEffect(() => {
    if (!dealDue) return
    const timer = window.setTimeout(() => void send({ type: "deal" }), LEGACY_DEAL_DELAY)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it runs when the deal becomes due, and `send` is a new function on every render
  }, [dealDue])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  // The commands of the game: a folder of the debug panel, written down here and drawn by the panel (`DebugSlot`) when it is there
  useDebugFolder(
    {
      folder: "Phases",
      tab: "GAME",
      closed: false,
      schema: ({ button }) => ({
        "START · new game": button(() => runDebugCommand("start")),
        "NEXT TURN · auto play": button(() => runDebugCommand("turn")),
        "BIDS · all made": button(() => runDebugCommand("bids")),
        "TRICK · play it out": button(() => runDebugCommand("trick")),
        "ROUND · play it to its score": button(() => runDebugCommand("round")),
        "END · play to the end": button(() => runDebugCommand("over")),
      }),
    },
    [game.code],
  )
  // The table rigged to reach a situation at once (the engine's own debug commands, which act on the player of the turn)
  useDebugFolder(
    {
      folder: "Rig the table",
      tab: "GAME",
      order: 1,
      closed: false,
      schema: ({ button }) => ({
        "Tenth round": button(() => runDebugCommand("lastRound")),
        "Tie: an extra round": button(() => runDebugCommand("extraRound")),
        "Tigress in hand": button(() => runDebugCommand("tigressInHand")),
        "Must follow suit": button(() => runDebugCommand("mustFollow")),
        "Skull King takes a Pirate": button(() => runDebugCommand("kingTakesPirate")),
        "Mermaid takes the Skull King": button(() => runDebugCommand("mermaidTakesKing")),
        "Graybeard's ghost leads (2 players)": button(() => runDebugCommand("ghostLeads")),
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
      "Start announcement": button(() => announce(words.start, "start", { subtitle: fill(words.roundOf, { number: 1, count: view.rounds }) })),
      "Round announcement": button(() => announce(fill(words.roundNumber, { number: 3 }), "round")),
      "Bids shown announcement": button(() => announce(words.bidsShown, "round")),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "Defeat announcement": button(() => announce(t("defeatTitle"), "defeat", { subtitle: t("pointsShort", { points: 120 }) })),
    }),
  })

  // The history says each line once the table has shown it
  const told = useToldLog(log, timeline, busy, held && opening)
  const history = useMemo(() => {
    const events = told.map((line) => line.event)
    const actors = actorsOf(events)
    const context = { words: catalog.words, suits: catalog.suits, specials: catalog.specials, nickname, seats: view.players.map((player) => player.id) }
    return groupTurns(
      events.map((event, i) => ({ event, actor: actors[i] ?? null })),
      { actor: (entry) => entry.actor, render: (entry) => sentenceOf(entry.event, context) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the catalog; `nickname` is a new function on every render and says the same thing
  }, [told, catalog])

  // What the viewer has to do is said by the ticker, the table writes no sentence
  const prompt = sending || ended ? null : promptOf(step, choice, words, catalog.suits)

  return (
    <GameHud
      onLeave={onLeave}
      ticker={
        <Ticker
          activePlayerId={ended ? null : turn}
          waitingFor={ended ? undefined : game.waitingFor}
          prompt={prompt}
          status={!ended && <RoundStatus catalog={catalog} />}
          history={history}
          // the break between two rounds is said once the last move has played out on the table; its clock deals the next round
          rest={view.phase.kind === "between" && !busy ? { round: view.round, endsAt: view.phase.clock ? deadlineAt : null } : null}
        />
      }
      overlay={
        <>
          {announcement}
          <StalledTurn onUpdate={onUpdate} />
          {ended && !current && !busy && <GameOver onUpdate={onUpdate} history={history} />}
          <DebugSlot />
        </>
      }
    >
      <Scene
        view={view}
        catalog={catalog}
        pointsText={(points) => t(pointsKey(points), { points })}
        onAction={(action) => void send(action)}
        sending={sending}
        step={step}
        choice={choice}
        onChoice={(next) => {
          ahead.clear()
          setPicked(next)
        }}
        ahead={ahead.picked}
        onAhead={ahead.press}
        timeline={timeline}
        playing={playing}
        busy={busy}
        held={held}
        onLoaded={onLoaded}
      />
    </GameHud>
  )
}
