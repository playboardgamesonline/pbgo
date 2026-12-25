"use client"

import type { Flip7Event, PlayerView } from "@flip-7/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver, winnerAnnouncement } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker, TurnInfo, useAnnouncements } from "@pbgo/core/components/game/hud"
import { useLogSounds } from "@pbgo/core/components/game/use-log-sounds"
import { useInfoMoments } from "@pbgo/core/components/game/info-moment"
import { useMoveClock, useToldLog } from "@pbgo/core/components/game/use-move-clock"
import { useMoves } from "@pbgo/core/components/game/use-moves"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import { pointsKey } from "@pbgo/core/lib/game-over"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { useMotion } from "@pbgo/core/lib/use-motion"
import { timelineOf } from "../board/pacing"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { actorsOf, sentenceOf } from "../../lib/history"
import { cuesOf, FLIP_7_SOUND } from "../../lib/sounds"
import { cardName } from "../../lib/cards"
import { fill, targetPromptOf } from "../../lib/words"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** No card waits for its turn to come in: the cards of a table that was just opened are where they lie */
const NO_ENTRANCES: ReadonlyMap<number, number> = new Map()

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the pictures of the cards, the names of the action cards and the words of the board, from Sanity */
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

/** Under the main line of the ticker: the round and the score that wins. */
function RoundStatus({ catalog }: { catalog: ClientCatalog }) {
  const { view } = useGame<PlayerView>()
  return (
    <>
      <TurnInfo picture={catalog.backUrl} text={catalog.words.round} values={{ number: view.round }} />
      <TurnInfo text={catalog.words.firstTo} values={{ points: view.target }} />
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
  // What happened, as the platform keeps it for the table and sends it to this player: the state and the view hold no log
  const log = useGameLog<Flip7Event>()
  // How long the last move takes to play out (`timelineOf`). The board draws the view at once; what it holds back waits for that time: the cards that come in one after the other, the announcements and the words that say how the move ended.
  // A table that is opened, or reloaded, is drawn as it is and plays nothing (`playing`), but for the opening deal, which is drawn when the start screen goes
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
  const { busy, playing } = useMoveClock(timeline, held)
  // What no card shows makes its sound as the line of the log comes: a bust when the stamp has landed (once the move has played out), a reshuffled deck
  useLogSounds<Flip7Event>({ cues: (line) => cuesOf(line, timeline.settle) })
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const { send } = useMoves<{ type: string } & Record<string, unknown>>(game, onUpdate)
  const previous = useRef<{ round: number; turn: string | null; phase: string } | null>(null)
  const played = useRef<number | null>(null)

  const meId = view.me
  const phase = view.phase
  const turn = phase.kind === "turn" ? phase.player : null
  const myTurn = !!meId && turn === meId
  const ended = phase.kind === "over"
  // What the viewer has to do, said in the ticker under whose turn it is, since the table writes no sentence: the holder of an action card is told to give it. A turn to hit or stay and the deal are said by the draw pile and the button
  const prompt = !ended && phase.kind === "target" && phase.player === meId ? targetPromptOf(phase.card.type, words) : null
  // The players shown with an announcement: the viewer for "your turn", the winners for the victory
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  // The opening band is for a table that starts now: a board that comes back to a game under way (a reload, a new mount) says nothing
  const [opening] = useState(() => game.status === "starting")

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
    if (!before ? opening : before.phase === "over") announce(words.start, "start", { subtitle: fill(words.firstTo, { points: view.target }) })
    if (myTurn && (before?.turn !== turn || before?.round !== view.round)) announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase, round or turn, so it runs on those and on the start screen going, never on every new view
  }, [phase.kind, view.round, turn, held])

  // A Flip 7 is announced when the log says it: the lines that came since the last ones the board has seen (the first reading of the log is the history of a game joined late, and says nothing)
  useEffect(() => {
    const latest = log.at(-1)?.v ?? 0
    const seen = played.current
    played.current = latest
    if (held || seen === null) return
    for (const line of log) {
      if (line.v > seen && line.event.kind === "flip7") announce(words.flip7, "round", { subtitle: nickname(line.event.by), sound: FLIP_7_SOUND, seats: seatsFor([line.event.by]) })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it reads the lines that came since the last time, so it runs when the log grows or the start screen goes, not whenever `announce` is made again
  }, [log, held])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  // The commands of the game and the replay of its announcements: folders of the debug panel, written down here and drawn by the panel (`DebugSlot`) when it is there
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
  // The deck rigged to reach a situation at once (the engine's own debug commands, which act between two plays): the next hit turns over an action card, a number the player holds, or the seventh number of a Flip 7
  useDebugFolder(
    {
      folder: "Rig the deck",
      tab: "GAME",
      order: 1,
      closed: false,
      schema: ({ button }) => ({
        "Freeze on top": button(() => runDebugCommand("freezeOnTop")),
        "Flip Three on top": button(() => runDebugCommand("flipThreeOnTop")),
        "Second Chance on top": button(() => runDebugCommand("secondChanceOnTop")),
        "Bust on top": button(() => runDebugCommand("bustOnTop")),
        "Flip 7 on the next hit": button(() => runDebugCommand("flip7")),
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
      "Start announcement": button(() => announce(words.start, "start", { subtitle: fill(words.firstTo, { points: view.target }) })),
      "Round announcement": button(() => announce(fill(words.round, { number: 2 }), "round")),
      "Flip 7 announcement": button(() => announce(words.flip7, "round", { seats: seatsFor(game.players.slice(0, 1).map((p) => p.id)) })),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "Defeat announcement": button(() => announce(t("defeatTitle"), "defeat", { subtitle: t("pointsShort", { points: 12 }) })),
    }),
  })

  // The history says each card once the table has turned it over: a Flip Three is one move, and its end is not read before its cards are seen
  const told = useToldLog(log, timeline, busy, held)
  const history = useMemo(() => {
    const events = told.map((line) => line.event)
    const actors = actorsOf(events)
    const context = { words: catalog.words, names: catalog.names, nickname }
    return groupTurns(
      events.map((event, i) => ({ event, actor: actors[i] ?? null })),
      { actor: (entry) => entry.actor, render: (entry) => sentenceOf(entry.event, context) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the catalog; `nickname` is a new function on every render and says the same thing
  }, [told, catalog])

  // What another player did to the viewer, said on their screen alone (the kit's moments of information): an action card given to them
  const moments = useInfoMoments<Flip7Event>({
    log,
    held,
    paused: !!current,
    momentOf: (event) =>
      event.kind === "play" && event.target === meId && event.by !== meId
        ? { by: event.by, text: fill(words.momentPlay, { card: cardName(event.card.type, catalog.names) }), picture: catalog.faces[event.card.type] }
        : null,
  })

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
          rest={phase.kind === "between" && !busy ? { round: view.round, endsAt: phase.clock ? deadlineAt : null } : null}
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
        catalog={catalog}
        pointsText={(points) => t(pointsKey(points), { points })}
        onHit={() => void send({ type: "hit" })}
        onStay={() => void send({ type: "stay" })}
        onDeal={() => void send({ type: "deal" })}
        onTarget={(target) => void send({ type: "target", target })}
        entrances={playing ? timeline.entrances : NO_ENTRANCES}
        busy={busy}
        held={held}
        onLoaded={onLoaded}
      />
    </GameHud>
  )
}
