"use client"

import { type GameEvent, PILES, type PlayerView, TOTAL, valueOf } from "@the-game/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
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
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { fill, type Vocabulary } from "../../lib/words"
import { timelineOf } from "../board/pacing"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the pictures of the cards */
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

/** A line of the history: what happened, in the game's words */
function sentenceOf(event: GameEvent, words: Vocabulary): string | null {
  switch (event.type) {
    case "began":
      return words.lineBegan
    case "played":
      return fill(event.jump ? words.lineJumped : words.linePlayed, { value: valueOf(event.card), pile: PILES[event.pile] === "up" ? words.shortUp : words.shortDown })
    case "drew":
      return fill(words.lineDrew, { count: event.count })
    case "deckEmpty":
      return words.lineDeckEmpty
    case "stuck":
      return words.lineStuck
    // The marks are read on the table, and the end on its own card
    case "signalled":
    case "ended":
      return null
  }
}

/** Under ten cards left is excellent, says the rulebook */
const EXCELLENT = 10
function leftText(left: number, words: Vocabulary): string {
  if (left < EXCELLENT) return fill(left === 1 ? words.excellentOne : words.excellent, { count: left })
  return fill(words.left, { count: left })
}

function Board({ onUpdate, onLeave, held = false, onLoaded, data }: Props) {
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const api = useApi()
  const { words } = catalog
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
  // The history says a card is laid when it lands
  const told = useToldLog(log, timeline, busy, held)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const { send, sending } = useMoves<{ type: string } & Record<string, unknown>>(game, onUpdate)
  const previous = useRef<{ active: string | null; phase: string } | null>(null)

  const meId = view.me?.id ?? null
  const ended = view.phase === "over"
  const myTurn = !!meId && view.activePlayerId === meId
  // What the viewer has to do now: the ticker reads it out for screen readers and never draws it (no instruction is written on the screen, in any game); the light of what can be pressed says it
  const waited = !!meId && !ended && !sending && game.waitingFor.includes(meId)
  const missing = view.needed - view.laid
  const prompt = !waited ? null : view.phase === "start" ? words.promptBegin : missing <= 0 ? words.promptMore : missing === 1 ? words.promptPlayOne : fill(words.promptPlay, { count: missing })
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)
  const everybody = () => seatsFor(view.players.map(({ id }) => id))
  const won = view.results?.coop === "won"

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { active: view.activePlayerId, phase: view.phase }
    if (ended) {
      if (before?.phase !== "over") announce(won ? words.won : words.lost, won ? "victory" : "defeat", { ...(won ? { sound: "victory" as const } : { subtitle: leftText(TOTAL - view.placed, words) }), seats: everybody(), replace: ["turn"] })
      return
    }
    // One short fixed phrase for each moment, never one picked at random among several
    if (!before ? opening : before.phase === "over") announce(words.start, "start", { subtitle: words.target })
    // Alone, every turn is one's own
    if (myTurn && view.players.length > 1 && before?.active !== view.activePlayerId) announce(words.yourTurn, "turn", { sound: "turn", replace: ["turn"], seats: seatsFor([meId]) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase or turn, so it runs on those and on the start screen going, never on every new view
  }, [view.phase, view.activePlayerId, held])

  // The draw pile runs out once in a game, and changes what a turn asks: the whole table is told
  const emptied = playing && !ended && log.some(({ v, event }) => v === timeline.v && event.type === "deckEmpty")
  useEffect(() => {
    if (emptied) announce(words.noDeck, "round", { subtitle: words.oneEnough })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what the last move did, so it runs on the move, never on every new view
  }, [emptied, timeline.v])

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
      "Start announcement": button(() => announce(words.start, "start")),
      "Your turn": button(() => announce(words.yourTurn, "turn", { seats: everybody().slice(0, 1) })),
      Victory: button(() => announce(words.won, "victory", { seats: everybody() })),
      Defeat: button(() => announce(words.lost, "defeat", { seats: everybody() })),
    }),
  })

  const history = useMemo(
    () =>
      groupTurns(
        told.map((line) => line.event),
        {
          actor: (e) => ("playerId" in e ? e.playerId : null),
          closes: (e) => e.type === "drew",
          render: (e) => sentenceOf(e, words),
        },
      ),
    [told, words],
  )

  // What another player did to the viewer, said on their screen alone (the kit's moments of information)
  const moments = useInfoMoments<GameEvent>({
    log,
    held,
    paused: !!current || busy,
    momentOf: (event) => {
      if (event.type !== "signalled" || event.signal === null || event.playerId === meId || !myTurn) return null
      const top = view.piles[event.pile]!.top
      return { by: event.playerId, text: event.signal === "leave" ? words.momentLeave : words.momentSmall, figure: top === null ? (PILES[event.pile] === "up" ? 1 : 100) : valueOf(top) }
    },
  })

  return (
    <GameHud
      onLeave={onLeave}
      ticker={<Ticker activePlayerId={ended ? null : view.activePlayerId} waitingFor={ended ? undefined : game.waitingFor} prompt={prompt} status={!ended && <TurnInfo picture={catalog.smallBack} text={words.perTurn} values={{ count: view.needed }} />} history={history} />}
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
        onAction={(action) => void send(action)}
        sending={sending}
        timeline={timeline}
        playing={playing}
        held={held}
        onLoaded={onLoaded}
      />
    </GameHud>
  )
}
