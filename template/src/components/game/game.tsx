"use client"

import type { GameEvent, PlayerView } from "@template/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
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
import { beatenBy } from "../../lib/moments"
import { fill, WORDS } from "../../lib/words"
import { timelineOf } from "../board/pacing"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: a game's catalog of Sanity (faces, backs, words). The demo has none */
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  onLoaded?: () => void
  /** Where the clock of the step ends, on the page's clock: the platform counts it, the board draws it (`BoardProps.deadlineAt`) */
  deadlineAt?: number | null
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

/** A line of the history: what happened, in the game's words (a game reads them from Sanity by key, `lib/history.ts` of every game) */
function sentenceOf(event: GameEvent): string | null {
  if (event.type === "cardPlayed") return fill(WORDS.plays, { color: event.card.color, value: event.card.value })
  if (event.type === "trickWon") return WORDS.winsTrick
  return null
}

/** Under the main line of the ticker: the round going on, and whether the lowest card wins. What the table already shows is never written again here. A game opens it with the back of its cards (`picture` of the first `TurnInfo`, from its catalog); the demo has no picture of its own */
function RoundStatus() {
  const { view } = useGame<PlayerView>()
  return (
    <>
      <TurnInfo text={WORDS.roundNumber} values={{ number: view.round, count: view.options.rounds }} />
      {view.options.inverse && <TurnInfo text={WORDS.lowestWins} />}
    </>
  )
}

function Board({ onUpdate, onLeave, held = false, onLoaded, deadlineAt = null }: Props) {
  const t = useText()
  const api = useApi()
  const { playerColors } = useSkin()
  const { game, view } = useGame<PlayerView>()
  // What happened, as the platform keeps it for the table and sends it to this player: the state and the view hold no log
  const log = useGameLog<GameEvent>()
  // How long the last move takes to play out (`timelineOf`). The board draws the view at once; what it holds back waits for that time: the cards that fly, the announcements and the end screen. A table that is opened
  // or reloaded is drawn as it is and plays nothing (`playing`), but for the opening deal, drawn when the start screen goes
  const [opening] = useState(() => game.status === "starting")
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
  const { busy, playing } = useMoveClock(timeline, held && opening)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const { send, sending } = useMoves<{ type: string } & Record<string, unknown>>(game, onUpdate)
  const previous = useRef<{ round: number; active: string | null; phase: string } | null>(null)

  const meId = view.me?.id ?? null
  const myTurn = view.phase === "playing" && !!meId && view.activePlayerId === meId
  const ended = view.phase === "over"
  // What the viewer has to do now: the ticker reads it out for screen readers and never draws it (no instruction is written on the screen, in any game); the light of what can be pressed says it
  const prompt = !meId || ended || sending ? null : view.phase === "bidding" ? (view.me?.bid == null ? WORDS.bidPrompt : WORDS.bidChange) : myTurn ? WORDS.playPrompt : null
  // The players shown with an announcement: the viewer for "your turn", the winners for the victory
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { round: view.round, active: view.activePlayerId, phase: view.phase }
    if (view.phase === "over") {
      if (before?.phase !== "over") {
        const { phrase, detail, winners, kind } = winnerAnnouncement(game, view, [t("winnerTitle")], (points) => t(pointsKey(points), { points }), t("defeatTitle"))
        announce(phrase, kind, { subtitle: detail, sound: kind === "victory" ? "victory" : undefined, seats: seatsFor(winners) })
      }
      return
    }
    // One short fixed phrase for each moment, never one picked at random among several
    if (!before ? opening : before.phase === "over") announce(WORDS.start, "start", { subtitle: fill(WORDS.rounds, { count: view.options.rounds }) })
    else if (before && before.round !== view.round) announce(fill(WORDS.roundNumber, { number: view.round, count: view.options.rounds }), "round")
    if (myTurn && (before?.active !== view.activePlayerId || before?.round !== view.round)) announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase, round or turn, so it runs on those and on the start screen going, never on every new view
  }, [view.phase, view.round, view.activePlayerId, held])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  // The commands of the game and the replay of its announcements: folders of the debug panel, written down here and drawn by the panel (`DebugSlot`) when it is there; it never runs in production
  useDebugFolder(
    {
      folder: "Phases",
      tab: "GAME",
      closed: false,
      schema: ({ button }) => ({
        "START · new game": button(() => runDebugCommand("start")),
        "NEXT TURN · auto play": button(() => runDebugCommand("turn")),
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
      "Start announcement": button(() => announce(WORDS.start, "start", { subtitle: fill(WORDS.rounds, { count: 3 }) })),
      "Round announcement": button(() => announce(fill(WORDS.roundNumber, { number: 2, count: 3 }), "round")),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "Defeat announcement": button(() => announce(t("defeatTitle"), "defeat", { subtitle: t("pointsShort", { points: 12 }) })),
    }),
  })

  // The history says each line once the table has shown it
  const told = useToldLog(log, timeline, busy, held && opening)
  const history = useMemo(
    () =>
      groupTurns(
        told.map((line) => line.event),
        {
          actor: (e) => (e.type === "newRound" ? null : e.playerId),
          closes: (e) => e.type === "trickWon",
          render: sentenceOf,
        },
      ),
    [told],
  )

  // What another player did to the viewer, said on their screen alone (the kit's moments of information)
  const moments = useInfoMoments<GameEvent>({
    log,
    held,
    paused: !!current || busy,
    momentOf: (event) => {
      const beaten = beatenBy(log, event, meId, view.options.inverse)
      return beaten && { by: beaten.by, text: WORDS.momentBeaten, figure: beaten.card.value }
    },
  })

  return (
    <GameHud
      onLeave={onLeave}
      ticker={
        <Ticker
          activePlayerId={ended ? null : view.activePlayerId}
          waitingFor={ended ? undefined : game.waitingFor}
          prompt={prompt}
          status={!ended && <RoundStatus />}
          history={history}
          // the break between two rounds is said once the last move has played out on the table; its clock deals the next round
          rest={view.phase === "between" && !busy ? { round: view.round, endsAt: deadlineAt } : null}
        />
      }
      overlay={
        <>
          {announcement}
          {moments}
          <StalledTurn onUpdate={onUpdate} />
          {ended && !current && !busy && <GameOver onUpdate={onUpdate} history={history} />}
          <DebugSlot />
        </>
      }
    >
      <Scene
        view={view}
        pointsText={(points) => t(pointsKey(points), { points })}
        onAction={(action) => void send(action)}
        sending={sending}
        timeline={timeline}
        playing={playing}
        busy={busy}
        deadlineAt={deadlineAt}
        held={held}
        onLoaded={onLoaded}
      />
    </GameHud>
  )
}
