"use client"

import { PILI_LIMIT, type PiliPiliEvent, type PlayerView } from "@pili-pili/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { BetMoment, betValues } from "@pbgo/core/components/game/bet-moment"
import { CardNote } from "@pbgo/core/components/game/card-note"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver, winnerAnnouncement } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker, TurnInfo, useAnnouncements } from "@pbgo/core/components/game/hud"
import { useInfoMoments } from "@pbgo/core/components/game/info-moment"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import { useMoveClock, useToldLog } from "@pbgo/core/components/game/use-move-clock"
import { useMoves } from "@pbgo/core/components/game/use-moves"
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
import { type ClientAction, promptOf, stepOf } from "../board/turn"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the faces and the backs of the cards and of the Mission cards, the missions and the words of the board, from Sanity */
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  /** Where the table's clock ends on the page's own clock: the end of the look of Three seconds and Blind, and of the break between two rounds */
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

/** Under the main line of the ticker: the round going on and the Pilis that end the game; under `xl` the second gives its place to the numbers of the bet, up to eight of them at the top of the screen */
function RoundStatus({ catalog }: { catalog: ClientCatalog }) {
  const { view } = useGame<PlayerView>()
  return (
    <>
      <TurnInfo picture={catalog.piliUrl} text={catalog.words.roundNumber} values={{ number: view.round }} />
      {/* with no column of information, the bets need the room of this row in a narrow window */}
      <span className={view.phase.kind === "bet" && view.phase.player === view.me?.id ? "contents max-xl:in-data-corners:hidden" : "contents"}>
        <TurnInfo text={catalog.words.pilisLimit} values={{ count: PILI_LIMIT }} />
      </span>
    </>
  )
}

function Board({ onUpdate, onLeave, held = false, deadlineAt = null, onLoaded, data }: Props) {
  const t = useText()
  const api = useApi()
  const { playerColors } = useSkin()
  const { game, view, nickname } = useGame<PlayerView>()
  // What the server sends is the catalog of Sanity; a board shown with none (the admin's preview) reads every word as missing
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const { words } = catalog
  const log = useGameLog<PiliPiliEvent>()
  const [opening] = useState(() => game.status === "starting")
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
  const { busy, playing } = useMoveClock(timeline, held && opening)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const previous = useRef<{ round: number; turn: string | null; phase: string } | null>(null)
  const { send, sending } = useMoves<ClientAction>(game, onUpdate)

  const [readingMission, setReadingMission] = useState(false)
  const mission = view.mission ? catalog.missions[view.mission.key] : null

  const meId = view.me?.id ?? null
  const phase = view.phase
  // The player the game waits for alone: who bets, plays a card or picks a player to swap with; nobody while every player chooses at once, between two rounds and once the game is over
  const turn = phase.kind === "bet" || phase.kind === "pick" ? phase.player : phase.kind === "play" ? phase.player : null
  const myTurn = !!meId && turn === meId
  const ended = phase.kind === "over"
  const step = stepOf(view)
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  useEffect(() => {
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
    // A round opens with its Mission named, since it changes the bets
    if (!before ? opening : before.phase === "over") announce(words.start, "start", { subtitle: mission?.name ?? fill(words.pilisLimit, { count: PILI_LIMIT }) })
    else if (before && before.round !== view.round) announce(fill(words.roundNumber, { number: view.round }), "round", { subtitle: mission?.name })
    if (myTurn && (before?.turn !== turn || before?.round !== view.round || before?.phase !== phase.kind)) announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase, round or turn, so it runs on those and on the start screen going, never on every new view
  }, [phase.kind, view.round, turn, held])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  useDebugFolder(
    {
      folder: "Phases",
      tab: "GAME",
      closed: false,
      schema: ({ button }) => ({
        "START · new game": button(() => runDebugCommand("start")),
        "NEXT TURN · auto play": button(() => runDebugCommand("turn")),
        "BETS · all made": button(() => runDebugCommand("bets")),
        "TRICK · play it out": button(() => runDebugCommand("trick")),
        "ROUND · play it to its score": button(() => runDebugCommand("round")),
        "END · play to the end": button(() => runDebugCommand("over")),
      }),
    },
    [game.code],
  )
  // The next round rigged with a mission, or a situation (the engine's own debug commands)
  useDebugFolder(
    {
      folder: "Rig the table",
      tab: "GAME",
      order: 1,
      closed: false,
      schema: ({ button }) => ({
        "Close to the end": button(() => runDebugCommand("closeToEnd")),
        "Joker in hand": button(() => runDebugCommand("jokerInHand")),
        "No mission": button(() => runDebugCommand("noMission")),
        "Pass one card": button(() => runDebugCommand("passOne")),
        "Pass two cards": button(() => runDebugCommand("passTwo")),
        "Pass three cards": button(() => runDebugCommand("passThree")),
        "Pass the hand": button(() => runDebugCommand("passHand")),
        "No bet of one": button(() => runDebugCommand("noBetOne")),
        "No bet of zero": button(() => runDebugCommand("noBetZero")),
        Forehead: button(() => runDebugCommand("forehead")),
        "One more card": button(() => runDebugCommand("oneMoreCard")),
        "Cards face up": button(() => runDebugCommand("faceUp")),
        "Bet kept": button(() => runDebugCommand("betKept")),
        Together: button(() => runDebugCommand("together")),
        Reversed: button(() => runDebugCommand("reversed")),
        "Three seconds": button(() => runDebugCommand("threeSeconds")),
        "First and last": button(() => runDebugCommand("firstAndLast")),
        Blind: button(() => runDebugCommand("blind")),
        "No copy": button(() => runDebugCommand("noCopy")),
        Partner: button(() => runDebugCommand("partner")),
        "Highest or lowest": button(() => runDebugCommand("highestOrLowest")),
        "Hot numbers": button(() => runDebugCommand("hotNumbers")),
        Swap: button(() => runDebugCommand("swap")),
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
      "Start announcement": button(() => announce(words.start, "start", { subtitle: fill(words.pilisLimit, { count: PILI_LIMIT }) })),
      "Round announcement": button(() => announce(fill(words.roundNumber, { number: 3 }), "round")),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "Defeat announcement": button(() => announce(t("defeatTitle"), "defeat", { subtitle: fill(words.pilis, { count: 7 }) })),
    }),
  })

  // The history says each line once the table has shown it
  const told = useToldLog(log, timeline, busy, held && opening)
  const history = useMemo(() => {
    const events = told.map((line) => line.event)
    const actors = actorsOf(events)
    const context = { words: catalog.words, missions: catalog.missions, nickname, seats: view.players.map((player) => player.id) }
    return groupTurns(
      events.map((event, i) => ({ event, actor: actors[i] ?? null })),
      { actor: (entry) => entry.actor, render: (entry) => sentenceOf(entry.event, context) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the catalog; `nickname` is a new function on every render and says the same thing
  }, [told, catalog])

  // What another player did to the viewer, said on their screen alone: cards passed to them, being picked to swap, the card a swap gave them, being picked as a partner
  const moments = useInfoMoments<PiliPiliEvent>({
    log,
    held,
    paused: !!current,
    momentOf: (event) => {
      if (!meId) return null
      switch (event.kind) {
        case "passed": {
          if (event.to !== meId || event.by === meId) return null
          const one = event.cards?.length === 1 ? event.cards[0]! : null
          return { by: event.by, text: fill(words.momentPassed, { count: event.count }), count: event.count, picture: one ? catalog.faces[one] : null }
        }
        case "swap":
          return event.with === meId ? { by: event.by, text: words.momentPicked } : null
        case "swapped": {
          const [winner, other] = event.players
          if (winner !== meId && other !== meId) return null
          const them = winner === meId ? other : winner
          const got = event.cards ? (winner === meId ? event.cards[1] : event.cards[0]) : undefined
          return { by: them, text: words.momentSwapped, picture: got ? catalog.faces[got] : null }
        }
        default:
          return null
      }
    },
  })
  // Partner: each player who picked the viewer is told, one moment each
  const partnerMoments = useInfoMoments<PiliPiliEvent>({
    log,
    held,
    paused: !!current,
    momentOf: (event) => {
      if (!meId || event.kind !== "partners") return null
      const seats = view.players.map((player) => player.id)
      const by = seats.filter((id, seat) => id !== meId && event.partners[seat] === meId)
      return by.length === 0 ? null : { by: by[0]!, text: words.momentPartner, ...(by.length > 1 ? { count: by.length } : {}) }
    },
  })

  // What the viewer has to do is read out by the ticker, never drawn by it: only the bet has its sentence, over the numbers
  const prompt = sending || ended ? null : promptOf(step, words)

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
          rest={phase.kind === "between" && !busy ? { round: view.round, endsAt: phase.clock ? deadlineAt : null } : null}
        />
      }
      overlay={
        <>
          {announcement}
          <CardNote note={readingMission && mission ? { title: mission.name, text: mission.effect } : null} />
          {/* The bet is a moment: on the viewer's turn to bet the numbers slide in at the top of the screen under a sentence that says what is asked, a press bets at once; the ones the rules forbid stay in their place, off */}
          <BetMoment open={step.kind === "bet" && !held} values={step.kind === "bet" ? betValues(0, step.tricks) : []} {...(step.kind === "bet" ? { allowed: step.allowed } : {})} disabled={sending} prompt={words.promptBet} label={words.bet} onPick={(amount) => void send({ type: "bet", amount })} />
          {moments}
          {partnerMoments}
          <StalledTurn onUpdate={onUpdate} />
          {ended && !current && !busy && <GameOver onUpdate={onUpdate} history={history} />}
          <DebugSlot />
        </>
      }
    >
      <Scene
        view={view}
        catalog={catalog}
        onAction={(action) => void send(action)}
        sending={sending}
        step={step}
        timeline={timeline}
        playing={playing}
        busy={busy}
        deadlineAt={view.look?.shown ? deadlineAt : null}
        held={held}
        onLoaded={onLoaded}
        onReadMission={setReadingMission}
      />
    </GameHud>
  )
}
