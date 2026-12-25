"use client"

import type { ColorKey, PlayerView } from "@odin/engine"
import dynamic from "next/dynamic"
import type { OdinEvent } from "@odin/engine"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver, winnerAnnouncement } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker, TurnInfo, useAnnouncements } from "@pbgo/core/components/game/hud"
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
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { actorsOf, sentenceOf } from "../../lib/history"
import { fill } from "../../lib/words"
import { type Arrival, type Departure, timelineOf } from "../board/pacing"
import { type Choice, type ClientAction, NO_CHOICE, promptOf, stepOf, validChoice } from "../board/turn"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** No card waits for its turn to come in and none leaves: the cards of a table that was just opened are where they lie */
const NO_ENTRANCES: ReadonlyMap<number, Arrival> = new Map()
const NO_DEPARTURES: readonly Departure[] = []

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the faces and the back of the cards, the mat, the names of the colours and the words of the board, from Sanity */
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  /** Where the table's clock ends on the page's own clock: the end of the break between two deals */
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

/** A colour as its cards print it: the diamond and the rune of the corner of its 1, cut from the face; its name where the Studio has no face */
function ColorMark({ color, catalog }: { color: ColorKey; catalog: ClientCatalog }) {
  const face = catalog.faces[`card-${color}-1`]
  const name = catalog.colors[color]
  if (!face) return <>{name}</>
  return <span role="img" aria-label={name} title={name} className="inline-block size-[1.6em] shrink-0 rounded-[0.18em]" style={{ backgroundImage: `url("${face}")`, backgroundSize: "5em auto", backgroundPosition: "-0.2em -0.35em" }} />
}

/** The information of the turn, on one line: the hand going on, then the points that end the game or, at two players, the two colours out of it, which count more. */
function DealStatus({ catalog }: { catalog: ClientCatalog }) {
  const { view } = useGame<PlayerView>()
  const { words } = catalog
  return (
    <>
      <TurnInfo picture={catalog.backUrl} text={words.dealNumber} values={{ number: view.deal }} />
      {view.out.length > 0 ? (
        <TurnInfo text={words.colorsOut} values={{ colors: view.out.map((color) => <ColorMark key={color} color={color} catalog={catalog} />) }} />
      ) : (
        <TurnInfo text={words.target} values={{ count: view.target }} />
      )}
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
  const log = useGameLog<OdinEvent>()
  // How long the last move takes to play out (`timelineOf`). The board draws the view at once; what it holds back waits for that time: the cards that fly in and out of the middle, the announcements and the end screen. A table that is opened, or reloaded, is
  // drawn as it is and plays nothing (`playing`), but for the opening deal, which is drawn when the start screen goes. The platform puts the same screen over a game under way that is opened or reloaded, until its board is loaded: only a table opened while
  // it is starting holds its opening behind it, so the clock is told of the screen only then (`opening`), and a reload plays nothing of the last move again
  const [opening] = useState(() => game.status === "starting")
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
  const { busy, playing } = useMoveClock(timeline, held && opening)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const previous = useRef<{ deal: number; turn: string | null; phase: string } | null>(null)
  const { send: sendMove, sending } = useMoves<ClientAction>(game, onUpdate)
  // What the viewer has picked this turn (`turn.ts`): the table draws the cards for it and the ticker says what to do next, so it is held here, above both. A pick that no longer fits the view (a card left the hand, the turn passed) is dropped
  const [picked, setPicked] = useState<Choice>(NO_CHOICE)
  const choice = validChoice(view, picked)
  if (choice !== picked) setPicked(choice)

  const meId = view.me?.id ?? null
  const phase = view.phase
  // The player the game waits for: who leads or plays on the set in the middle; nobody once the game is over
  const turn = phase.kind === "lead" || phase.kind === "follow" ? phase.player : null
  const myTurn = !!meId && (phase.kind === "lead" || phase.kind === "follow") && phase.player === meId
  const ended = phase.kind === "over"
  // The players shown with an announcement: the viewer for "your turn", the winners for the victory
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { deal: view.deal, turn, phase: phase.kind }
    if (phase.kind === "over") {
      if (before?.phase !== "over") {
        const { phrase, detail, winners, kind } = winnerAnnouncement(game, view, [t("winnerTitle")], (points) => t(pointsKey(points), { points }), t("defeatTitle"))
        announce(phrase, kind, { subtitle: detail, sound: kind === "victory" ? "victory" : undefined, seats: seatsFor(winners) })
      }
      return
    }
    // the start of a game: the opening of a table opened while it was starting, or a rematch. A game under way that is opened or reloaded is not started again
    if (!before ? opening : before.phase === "over") announce(words.start, "start", { subtitle: fill(words.target, { count: view.target }) })
    if (myTurn && (before?.turn !== turn || before?.deal !== view.deal || before?.phase !== phase.kind)) announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase, hand or turn, so it runs on those and on the start screen going, never on every new view
  }, [phase.kind, view.deal, turn, held])

  /** What the viewer does: a play, a pass, the next hand dealt. One move at a time: nothing can be pressed until the answer comes, and a refusal is a toast */
  async function send(action: ClientAction) {
    if (await sendMove(action)) setPicked(NO_CHOICE)
  }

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
        "ROUND · play it out": button(() => runDebugCommand("round")),
        "HAND · play it to its points": button(() => runDebugCommand("hand")),
        "END · play to the end": button(() => runDebugCommand("over")),
      }),
    },
    [game.code],
  )
  // The table rigged to reach a situation at once (the engine's own debug commands, which act on the player of the turn): a hand all of one colour to lead at once, a last card that ends the hand
  useDebugFolder(
    {
      folder: "Rig the table",
      tab: "GAME",
      order: 1,
      closed: false,
      schema: ({ button }) => ({
        "Whole hand of one colour (on a lead)": button(() => runDebugCommand("wholeHand")),
        "One card left": button(() => runDebugCommand("lastCard")),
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
      "Start announcement": button(() => announce(words.start, "start", { subtitle: fill(words.target, { count: view.target }) })),
      "Hand announcement": button(() => announce(fill(words.dealNumber, { number: 2 }), "round")),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "Defeat announcement": button(() => announce(t("defeatTitle"), "defeat", { subtitle: t("pointsShort", { points: 16 }) })),
    }),
  })

  // The history says each line once the table has shown it
  const told = useToldLog(log, timeline, busy, held && opening)
  const history = useMemo(() => {
    const events = told.map((line) => line.event)
    const actors = actorsOf(events)
    const context = { words: catalog.words, colors: catalog.colors, specials: catalog.specials, nickname, seats: view.players.map((player) => player.id) }
    return groupTurns(
      events.map((event, i) => ({ event, actor: actors[i] ?? null })),
      { actor: (entry) => entry.actor, render: (entry) => sentenceOf(entry.event, context) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the catalog; `nickname` is a new function on every render and says the same thing
  }, [told, catalog])

  // What the viewer has to do is said by the ticker, the table writes no sentence
  const step = stepOf(view, choice)
  const prompt = sending || ended ? null : promptOf(step, words)

  return (
    <GameHud
      onLeave={onLeave}
      ticker={
        <Ticker
          activePlayerId={ended ? null : turn}
          waitingFor={ended ? undefined : game.waitingFor}
          prompt={prompt}
          status={!ended && <DealStatus catalog={catalog} />}
          history={history}
          // the break between two deals is said once the last move has played out on the table; its clock deals the next hand
          rest={phase.kind === "between" && !busy ? { round: view.deal, endsAt: deadlineAt, unit: fill(words.dealNumber, { number: view.deal }) } : null}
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
        busy={sending}
        choice={choice}
        step={step}
        onChoice={setPicked}
        entrances={playing ? timeline.entrances : NO_ENTRANCES}
        departures={playing && busy ? timeline.departures : NO_DEPARTURES}
        dealing={playing && timeline.dealt}
        held={held}
        onLoaded={onLoaded}
      />
    </GameHud>
  )
}
