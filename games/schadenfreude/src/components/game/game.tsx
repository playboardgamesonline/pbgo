"use client"

import { type CardId, type GameEvent, type PlayerView } from "@schadenfreude/engine"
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
import { usePlayAhead } from "@pbgo/core/components/game/use-play-ahead"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import { pointsKey } from "@pbgo/core/lib/game-over"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { useMotion } from "@pbgo/core/lib/use-motion"
import { sentenceOf } from "../../lib/history"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { cancelledBy } from "../../lib/moments"
import { fill, type Words } from "../../lib/words"
import { timelineOf } from "../board/pacing"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave (`ClientCatalog`) */
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  onLoaded?: () => void
  /** Where the clock of the step ends, on the page's clock: the break between two rounds, which the ticker counts */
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

/** Under the main line of the ticker: the round going on, and the suit to follow, which a Jester led with leaves open */
function RoundStatus({ words, back }: { words: Words; back: string | null }) {
  const { view } = useGame<PlayerView>()
  const led = view.phase.kind === "play" ? view.phase.led : null
  return (
    <>
      <TurnInfo picture={back ?? undefined} text={words.roundNumber} values={{ number: view.round }} />
      {led && <TurnInfo text={words.led} values={{ suit: words[led] }} />}
    </>
  )
}

function Board({ data, onUpdate, onLeave, held = false, onLoaded, deadlineAt = null }: Props) {
  const t = useText()
  const api = useApi()
  const { playerColors } = useSkin()
  const { words, pictures } = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const { game, view, nickname } = useGame<PlayerView>()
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
  const { send, sending } = useMoves<{ type: "play"; card: CardId }>(game, onUpdate)
  const previous = useRef<{ round: number; turn: string | null; phase: string } | null>(null)

  const meId = view.me?.id ?? null
  const { phase } = view
  const turn = phase.kind === "play" ? phase.player : null
  const myTurn = !!meId && turn === meId
  const ended = phase.kind === "over"
  // What the viewer has to do now: the ticker reads it out for screen readers and never draws it; the light of what can be pressed says it
  const prompt = !myTurn || sending || phase.kind !== "play" ? null : phase.led ? fill(words.followPrompt, { suit: words[phase.led] }) : words.playPrompt
  // The players shown with an announcement: the viewer for "your turn", the winners for the victory
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { round: view.round, turn, phase: phase.kind }
    if (phase.kind === "over") {
      if (before?.phase !== "over") {
        // Every total that counts is shared (p. 6): the platform records a draw, and the table says it as the rules do, with no winner to show
        if (view.results?.winners.length === view.players.length) {
          announce(words.nobody, "defeat")
          return
        }
        const { phrase, detail, winners, kind } = winnerAnnouncement(game, view, [t("winnerTitle")], (points) => t(pointsKey(points), { points }), t("defeatTitle"))
        announce(phrase, kind, { subtitle: detail, sound: kind === "victory" ? "victory" : undefined, seats: seatsFor(winners) })
      }
      return
    }
    // One short fixed phrase for each moment, never one picked at random among several
    if (!before ? opening : before.phase === "over") announce(words.start, "start", { subtitle: fill(words.goal, { target: view.target }) })
    else if (before && before.round !== view.round) announce(fill(words.roundNumber, { number: view.round }), "round")
    if (myTurn && (before?.turn !== turn || before?.round !== view.round)) announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase, round or turn, so it runs on those and on the start screen going, never on every new view
  }, [phase.kind, view.round, turn, held])

  // A card picked before the viewer's turn is played by itself when it comes, if it may be
  const waits = phase.kind === "play" && !!meId && !myTurn && !view.trick.some((play) => play.playerId === meId)
  const ahead = usePlayAhead<CardId>({
    phase: myTurn ? "turn" : waits ? "ahead" : "closed",
    busy: busy || sending || held,
    allowed: (card) => view.me?.playable.includes(card) ?? false,
    play: (card) => void send({ type: "play", card }),
  })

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
        "TRICK · play it out": button(() => runDebugCommand("trick")),
        "ROUND · to its last card": button(() => runDebugCommand("lastCard")),
        "ROUND · to the next one": button(() => runDebugCommand("round")),
        "RIG · near 40": button(() => runDebugCommand("nearForty")),
        "RIG · both Jesters": button(() => runDebugCommand("jesters")),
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
      "Start announcement": button(() => announce(words.start, "start", { subtitle: fill(words.goal, { target: view.target }) })),
      "Round announcement": button(() => announce(fill(words.roundNumber, { number: 2 }), "round")),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "Defeat announcement": button(() => announce(t("defeatTitle"), "defeat", { subtitle: t("pointsShort", { points: 12 }) })),
    }),
  })

  // The history says each line once the table has shown it
  const toldLog = useToldLog(log, timeline, busy, held && opening)
  const history = useMemo(() => {
    const context = { words, names: view.players.map((player) => nickname(player.id)) }
    return groupTurns(
      toldLog.map((line) => line.event),
      { actor: (event) => ("playerId" in event ? event.playerId : null), render: (event) => sentenceOf(event, context) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the language; `nickname` is a new function on every render and says the same thing
  }, [toldLog, words])

  // What another player did to the viewer, said on their screen alone (the kit's moments of information)
  const moments = useInfoMoments<GameEvent>({
    log,
    held,
    paused: !!current || busy,
    momentOf: (event) => {
      const cancelled = cancelledBy(log, event, meId)
      return cancelled && { by: cancelled.by, text: words.momentCancelled, picture: pictures.faces[cancelled.card] }
    },
  })

  return (
    <GameHud
      onLeave={onLeave}
      ticker={
        <Ticker
          activePlayerId={ended ? null : turn}
          waitingFor={ended ? undefined : game.waitingFor}
          prompt={prompt}
          status={!ended && <RoundStatus words={words} back={pictures.back} />}
          history={history}
          // the break between two rounds is said once the last move has played out on the table; its clock deals the next round
          rest={phase.kind === "between" && !busy ? { round: view.round, endsAt: deadlineAt } : null}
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
        words={words}
        pictures={pictures}
        onPlay={(card) => {
          ahead.clear()
          void send({ type: "play", card })
        }}
        sending={sending}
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
