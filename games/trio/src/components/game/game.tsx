"use client"

import type { PlayerView, TrioEvent } from "@trio/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker, TurnInfo, useAnnouncements } from "@pbgo/core/components/game/hud"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import { useInfoMoments } from "@pbgo/core/components/game/info-moment"
import { useMoveClock } from "@pbgo/core/components/game/use-move-clock"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { useMotion } from "@pbgo/core/lib/use-motion"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { actorsOf, goalWords, sentenceOf } from "../../lib/history"
import { momentOf } from "../board/drawn"
import { timelineOf } from "../board/pacing"
import { type ClientAction, modeWords, promptOf } from "../board/turn"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** The cards of the box, every one of them dealt at the start: the opening deal gives them all, the middle and the hands */
const DEALT = 36

/**
 * The announcements stay up longer than the platform's defaults: a game of remembering where the cards are, where the start of the game and the turn that comes to the viewer must be read before the table moves on (the owner's word for every board). The presets
 * are the platform's, only their time is the game's, and the TRANSITION tab of the debug panel edits them.
 */
/** The engine's commands that bring the table to a situation of the board at once (`GAME.debug` of the engine, the scenarios of the sandbox), with the name each has in the debug panel */
const RIGS: [command: string, label: string][] = [
  ["pair", "Two of a number on show"],
  ["missed", "A turn that failed"],
  ["missedThird", "A turn that failed on its third card"],
  ["trios", "A trio won by everybody"],
  ["emptyHand", "The player of the turn holds no card"],
  ["oneToWin", "Simple: one trio from the win"],
  ["threeTrios", "Simple: won with three trios"],
  ["sevens", "Won with the 7 trio"],
  ["spicy", "Spicy mode"],
  ["connectedToWin", "Spicy: one trio from the win"],
  ["connected", "Spicy: won with two connected trios"],
]

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement, the deal) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the faces and the back of the cards and the words of the board, from Sanity */
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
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

function Board({ onUpdate, onLeave, held = false, onLoaded, data }: Props) {
  const t = useText()
  const api = useApi()
  const { playerColors } = useSkin()
  const { game, view, nickname } = useGame<PlayerView>()
  // What the server sends is the catalog of Sanity; a board shown with none (the admin's preview) reads every word as missing
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const { words } = catalog
  // What happened, as the platform keeps it for the table and sends it to this player: the state and the view hold no log
  const log = useGameLog<TrioEvent>()
  // How long the last move takes to play out (`timelineOf`). The board draws the view at once; what it holds back waits for that time: the card revealed lands, the cards of a turn that failed stay on show before they go back, a trio stays on show before it
  // goes to the player who won it, and the announcements, the prompt and the end screen wait. A table that is opened, or reloaded, is drawn as it is and plays nothing (`playing`). The platform puts the same screen over a game under way that is opened or
  // reloaded, until its board is loaded: only a table opened while it is starting holds its opening behind it, so the clock is told of the screen only then (`opening`)
  const [opening] = useState(() => game.status === "starting")
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, DEALT, motion === "reduced"), [log, motion])
  const { busy, playing } = useMoveClock(timeline, held && opening)
  // The cards of the turn the last move ended, while it plays out: where they were revealed, face up (reading 6)
  const moment = playing && busy ? momentOf(view, timeline.ending) : null
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const [sending, setSending] = useState(false)
  const previous = useRef<{ turn: string | null; over: boolean } | null>(null)

  const meId = view.me
  const ended = view.results !== null
  // The players shown with an announcement: the viewer for "your turn", the winner for the end
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  /** The end of the game: how the winner won (three trios, two connected trios, the 7 trio), with the winner under it */
  const announceEnd = () => {
    const results = view.results
    if (!results) return
    announce(goalWords(results.goal, words), "victory", { subtitle: results.winners.map(nickname).join(" · "), sound: "victory", seats: seatsFor(results.winners), replace: ["turn"] })
  }

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { turn: view.turn, over: ended }
    if (ended) {
      if (!before?.over) announceEnd()
      return
    }
    // the start of a game: the opening of a table opened while it was starting, or a rematch. A game under way that is opened or reloaded is not started again
    if (!before ? opening : before.over) announce(words.start, "start", { subtitle: modeWords(view, words) })
    if (meId && view.turn === meId && before?.turn !== view.turn) announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor([meId]) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last turn or the end, so it runs on those and on the start screen going, never on every new view
  }, [view.turn, ended, held])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  /** What the viewer does: a card revealed. One card at a time: nothing can be pressed until the answer comes and the card has landed, and a refusal is a toast */
  async function send(action: ClientAction) {
    if (sending) return
    setSending(true)
    try {
      onUpdate(await api.action(game.code, action))
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSending(false)
    }
  }

  // The commands of the game: folders of the debug panel, written down here and drawn by the panel (`DebugSlot`) when it is there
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
  useDebugFolder(
    {
      folder: "Rig the table",
      tab: "GAME",
      order: 1,
      closed: false,
      schema: ({ button }) => Object.fromEntries(RIGS.map(([command, label]) => [label, button(() => runDebugCommand(command as ClientDebugCommand))])),
    },
    [game.code],
  )
  useDebugFolder({
    folder: "Replay",
    tab: "TRANSITION",
    order: 1,
    closed: false,
    schema: ({ button }) => ({
      "Start announcement": button(() => announce(words.start, "start", { subtitle: modeWords(view, words) })),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "Victory announcement": button(() => announce(words.goalSevens, "victory", { subtitle: nickname(view.players[0]!.id), seats: seatsFor([view.players[0]!.id]) })),
    }),
  })

  const history = useMemo(() => {
    const events = log.map((line) => line.event)
    const actors = actorsOf(events)
    const context = { words: catalog.words, nickname }
    return groupTurns(
      events.map((event, i) => ({ event, actor: actors[i] ?? null })),
      { actor: (entry) => entry.actor, render: (entry) => sentenceOf(entry.event, context) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the catalog; `nickname` is a new function on every render and says the same thing
  }, [log, catalog])

  // What the viewer has to do is said by the ticker; the table writes no sentence. Nothing while a card is on its way or the last move plays out
  const prompt = ended ? null : promptOf(view, words, sending || busy)

  // What another player asked of the viewer, said on their screen alone (the kit's moments of information): their lowest or their highest card, which the table turns over
  const moments = useInfoMoments<TrioEvent>({
    log,
    held,
    paused: !!current,
    momentOf: (event) =>
      event.kind === "reveal" && "player" in event.from && event.from.player === meId && event.by !== meId
        ? { by: event.by, text: event.from.end === "lowest" ? words.momentLowest : words.momentHighest }
        : null,
  })

  return (
    <GameHud
      onLeave={onLeave}
      ticker={<Ticker activePlayerId={ended ? null : view.turn} waitingFor={ended ? undefined : game.waitingFor} prompt={prompt} status={!ended && <TurnInfo label={modeWords(view, words)} />} history={history} />}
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
      <Scene view={view} catalog={catalog} onAction={(action) => void send(action)} busy={sending || busy} timeline={timeline} playing={playing} moment={moment} nickname={nickname} held={held} onLoaded={onLoaded} />
    </GameHud>
  )
}
