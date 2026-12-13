"use client"

import type { CrewEvent, PlayerView } from "@the-crew-the-quest-for-planet-nine/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver, winnerAnnouncement } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker, TurnInfo, useAnnouncements } from "@pbgo/core/components/game/hud"
import { Lens } from "@pbgo/core/components/game/lens"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import { useMoveClock } from "@pbgo/core/components/game/use-move-clock"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { useMotion } from "@pbgo/core/lib/use-motion"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { historyOf, reasonOf } from "../../lib/history"
import { fill } from "../../lib/words"
import { namesOf } from "../board/names"
import { timelineOf } from "../board/pacing"
import { type ClientAction, NOTHING, type Picked, type Press, promptOf, stepOf, validPicked } from "../board/turn"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** An attempt lost before the engine had its break (no clock on it): the board of its commander still deals the next attempt, after this long, in milliseconds */
const LEGACY_DEAL_DELAY = 4500

/** The player the game waits for alone, whose turn the ticker says: the commander on the commander's steps and on JARVIS's turns, the member whose turn it is to take, answer or play, the commander of an attempt lost with no clock; nobody while several are waited for */
function turnOf(view: PlayerView): string | null {
  const { phase } = view
  const commander = view.members[view.commander]?.playerId ?? null
  const playerOf = (member: number) => view.members[member]?.playerId ?? commander
  switch (phase.kind) {
    case "seat":
    case "tokens":
    case "pick":
      return commander
    case "take":
    case "answer":
    case "play":
      return playerOf(phase.member)
    case "lost":
      return phase.clock ? null : phase.dealer
    default:
      return null
  }
}

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the faces and the backs of the cards, the pictures of the tokens, the colors and the words of the board, from Sanity */
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  /** Where the table's clock ends on the page's own clock: the end of the break after a lost attempt */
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

/** Under the main line of the ticker: the mission played and the attempt going on */
function MissionStatus({ catalog }: { catalog: ClientCatalog }) {
  const { view } = useGame<PlayerView>()
  return <TurnInfo icon="goal" text={catalog.words.missionStatus} values={{ number: view.mission, count: view.attempt }} />
}

function Board({ onUpdate, onLeave, held = false, deadlineAt = null, onLoaded, data }: Props) {
  const t = useText()
  const api = useApi()
  const { victoryPhrases, playerColors } = useSkin()
  const { game, view, nickname } = useGame<PlayerView>()
  // What the server sends is the catalog of Sanity; a board shown with none (the admin's preview) reads every word as missing
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const { words } = catalog
  const ended = view.phase.kind === "won"
  const names = namesOf(view, catalog, nickname)
  // What happened, as the platform keeps it for the table and sends it to this player: the state and the view hold no log
  const log = useGameLog<CrewEvent>()
  // How long the last move takes to play out (`timelineOf`). The board draws the view at once; what it holds back waits for that time: the cards that fly, the announcements and the end screen. A table that is opened, or reloaded, is drawn as it is and plays
  // nothing (`playing`), but for the opening deal, which is drawn when the start screen goes. Only a table opened while it is starting holds its opening behind the screen (`opening`)
  const [opening] = useState(() => game.status === "starting")
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
  const { busy, playing } = useMoveClock(timeline, held && opening)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const previous = useRef<{ attempt: number; turn: string | null; phase: string } | null>(null)
  const [sending, setSending] = useState(false)
  // What the viewer has picked before the press that sends it (`turn.ts`): a token, a task to hand over, the first role, the radio. A pick that no longer fits the view is dropped
  const [chosen, setChosen] = useState<Picked>(NOTHING)
  const picked = validPicked(view, chosen)
  if (picked !== chosen) setChosen(picked)
  const step = stepOf(view)
  const turn = ended ? null : turnOf(view)
  const meId = view.me?.playerId ?? null
  // The viewer's turn, which is announced: a card to play (JARVIS's for the commander) or a task to take. The window before a trick, the crew's words and the commander's choices are said by the ticker alone
  const myTurn = !!meId && turn === meId && (view.phase.kind === "play" || view.phase.kind === "take")
  // The players shown with an announcement: the viewer for "your turn", the crew for the mission completed
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { attempt: view.attempt, turn, phase: view.phase.kind }
    if (ended) {
      if (before?.phase !== "won") {
        // the crew completed the mission together: the victory, its score in the game's words (the attempts, one more with the distress signal), never in points
        const { phrase, detail, winners, kind } = winnerAnnouncement(game, view, victoryPhrases, (points) => fill(words.announceScore, { count: points }), t("defeatTitle"))
        announce(phrase, kind, { subtitle: detail, sound: kind === "victory" ? "victory" : undefined, seats: seatsFor(winners) })
      }
      return
    }
    // the start of a game: the opening of a table opened while it was starting, or a rematch. A game under way that is opened or reloaded is not started again
    if (!before ? opening : before.phase === "won") announce(fill(words.announceMission, { number: view.mission }), "start", { subtitle: fill(words.announceAttempt, { number: view.attempt }) })
    else if (before && before.attempt !== view.attempt) announce(fill(words.announceAttempt, { number: view.attempt }), "round")
    // an attempt lost, with why, once the move that lost it has played out (the break's ring then counts in the ticker)
    if (before && view.phase.kind === "lost" && before.phase !== "lost") announce(words.announceLost, "round", { subtitle: reasonOf(view.phase.reason, words) })
    if (myTurn && (before?.turn !== turn || before?.phase !== view.phase.kind || before?.attempt !== view.attempt)) announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last attempt, phase or turn, so it runs on those and on the start screen going, never on every new view
  }, [view.phase.kind, view.attempt, turn, held])

  /** What the viewer does: one move at a time, nothing can be pressed until the answer comes, and a refusal is a toast */
  async function send(action: ClientAction) {
    if (sending) return
    setSending(true)
    try {
      onUpdate(await api.action(game.code, action))
      setChosen(NOTHING)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSending(false)
    }
  }

  /** A press of the table: what is picked changes, or a move is sent */
  function press(what: Press | null) {
    if (!what) return
    if (what.kind === "choose") setChosen(what.picked)
    else void send(what.action)
  }

  // The next attempt is dealt by the engine's clock, at the end of the break: no board deals it. Only an attempt lost with no clock (a debug command, a move with no time) is still dealt by the board of its commander (`step.kind === "deal"`)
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

  // The commands of the game: a folder of the debug panel, written down here and drawn by the panel (`DebugSlot`) when it is there (the engine's own commands, `debug.ts`)
  useDebugFolder(
    {
      folder: "Phases",
      tab: "GAME",
      closed: false,
      schema: ({ button }) => ({
        "START · new game": button(() => runDebugCommand("start")),
        "NEXT TURN · auto play": button(() => runDebugCommand("turn")),
        "OPENING · to the first trick": button(() => runDebugCommand("opening")),
        "TRICK · play it out": button(() => runDebugCommand("trick")),
        "END · complete the mission": button(() => runDebugCommand("over")),
      }),
    },
    [game.code],
  )
  useDebugFolder(
    {
      folder: "Rig the table",
      tab: "GAME",
      order: 1,
      closed: false,
      schema: ({ button }) => ({
        "Communicate a card": button(() => runDebugCommand("communicate")),
        "Distress signal sent": button(() => runDebugCommand("distress")),
        "Attempt lost": button(() => runDebugCommand("lost")),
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
      "Start announcement": button(() => announce(fill(words.announceMission, { number: view.mission }), "start", { subtitle: fill(words.announceAttempt, { number: 1 }) })),
      "Attempt announcement": button(() => announce(fill(words.announceAttempt, { number: 2 }), "round")),
      "Attempt lost announcement": button(() => announce(words.announceLost, "round", { subtitle: reasonOf("task", words) })),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
    }),
  })

  // The history of the ticker: a line for each event of the log, grouped into turns by who did it (`historyOf`)
  const history = useMemo(() => {
    const context = { words, names, mission: view.mission, players: view.members.filter((member) => member.playerId !== null).length, playerOf: (member: number) => view.members[member]?.playerId ?? null }
    return groupTurns(historyOf(log.map((line) => line.event), context), { actor: (entry) => entry.actor, render: (entry) => entry.text })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log, the catalog and the members; `names` is made again on every render and says the same thing
  }, [log, catalog, view.members])

  return (
    <GameHud
      onLeave={onLeave}
      ticker={
        <Ticker
          activePlayerId={turn}
          waitingFor={ended ? undefined : game.waitingFor}
          // What the viewer has to do is said by the ticker, the table writes no sentence
          prompt={sending || ended ? null : promptOf(step, picked, view, words, names)}
          status={!ended && <MissionStatus catalog={catalog} />}
          history={history}
          // the break after a lost attempt is said once the move that lost it has played out on the table, "Attempt 2 is over" (the platform's words for a round with the game's own); its clock deals the next attempt
          rest={view.phase.kind === "lost" && !busy ? { round: view.attempt, endsAt: view.phase.clock ? deadlineAt : null, unit: fill(words.announceAttempt, { number: view.attempt }) } : null}
        />
      }
      overlay={
        <>
          {announcement}
          {/* A player who does not play: the others vote to play for them (`autoPlayFor` of the engine, the platform's takeover) */}
          <StalledTurn onUpdate={onUpdate} />
          {/* The mission completed: the end screen once the last move has played out and its announcement is gone, with the history in its tab */}
          {ended && !current && !busy && <GameOver onUpdate={onUpdate} history={history} />}
          <Lens />
          <DebugSlot />
        </>
      }
    >
      <Scene view={view} catalog={catalog} held={held} onLoaded={onLoaded} step={step} picked={picked} busy={sending} names={names} onPress={press} timeline={timeline} playing={playing} moving={busy} />
    </GameHud>
  )
}
