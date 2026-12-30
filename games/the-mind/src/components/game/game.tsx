"use client"

import { type GameEvent, type PlayerView, REWARDS, type Shown, valueOf } from "@the-mind/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { Countdown } from "@pbgo/core/components/game/countdown"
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
import { useLevelMoment } from "../board/level-moment"
import { timelineOf } from "../board/pacing"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the pictures of the cards and the words of the board */
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  onLoaded?: () => void
  /** Where the clock of the step ends, on the page's clock: the break between two levels, which the ticker counts */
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

const cardsOf = (shown: readonly Shown[]) => shown.map(({ card }) => valueOf(card)).join(", ")

/** A line of the history: what happened, in the game's words */
function sentenceOf(event: GameEvent, words: Vocabulary): string | null {
  switch (event.type) {
    case "played":
      return fill(words.linePlayed, { value: valueOf(event.card) })
    case "mistake":
      return fill(words.lineMistake, { cards: cardsOf(event.shown) })
    case "stopped":
      return words.lineStopped
    case "starAsked":
      return event.agree ? words.lineStarAsked : words.lineStarBack
    case "starRefused":
      return words.lineStarRefused
    case "star":
      return fill(words.lineStar, { cards: cardsOf(event.shown) })
    case "levelCleared":
      return fill(words.lineCleared, { level: event.level })
    // The hands on the table are seen there, the level is read on its card, and the end on its own
    case "ready":
    case "focused":
    case "level":
    case "ended":
      return null
  }
}

function Board({ onUpdate, onLeave, held = false, onLoaded, deadlineAt = null, data }: Props) {
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const { words } = catalog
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
  // The history says a card is laid when it lands
  const told = useToldLog(log, timeline, busy, held)
  // Between two levels: the card won, then the card of the next level, held up in front of everybody
  const resting = view.phase === "cleared" && !busy && !held
  const moment = useLevelMoment(resting, playing && (timeline.lives > 0 || timeline.stars > 0), playing)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const { send, sending } = useMoves<{ type: string } & Record<string, unknown>>(game, onUpdate)
  const previous = useRef<number | null>(null)

  const meId = view.me?.id ?? null
  const ended = view.phase === "over"
  // What the viewer has to do now: the ticker reads it out for screen readers and never draws it (no instruction is written on the screen, in any game); the light of what can be pressed says it
  const waited = !!meId && !ended && !sending && game.waitingFor.includes(meId)
  const prompt = !waited ? null : view.phase === "focus" ? words.promptReady : words.promptPlay
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)
  const everybody = () => seatsFor(view.players.map(({ id }) => id))

  const announceLevel = (level: number) =>
    announce(fill(words.level, { level }), "round", { ...(view.reward ? { subtitle: view.reward === "star" ? words.rewardStar : words.rewardLife } : {}) })

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = timeline.v
    if (before === null) {
      if (opening) announce(words.start, "start", { subtitle: fill(words.levelOf, { level: view.level, levels: view.levels }) })
      return
    }
    if (before === timeline.v) return
    // One short fixed phrase for each moment, never one picked at random among several
    for (const { v, event } of log) {
      if (v !== timeline.v) continue
      if (event.type === "mistake" && event.lives > 0) announce(words.mistake, "round", { subtitle: words.mistakeLost, seats: seatsFor([event.playerId]) })
      else if (event.type === "star") announce(words.starThrown, "round", { subtitle: words.starSubtitle })
      else if (event.type === "stopped") announce(words.stopped, "round", { subtitle: words.stoppedBy, seats: seatsFor([event.playerId]) })
      else if (event.type === "levelCleared" && view.phase === "cleared") announce(fill(words.levelDone, { level: event.level }), "round", { ...(event.reward ? { subtitle: event.reward === "star" ? words.gainedStar : words.gainedLife } : {}) })
      else if (event.type === "ended") announce(event.won ? words.won : words.lost, event.won ? "victory" : "defeat", { ...(event.won ? { sound: "victory" as const } : { subtitle: fill(words.cleared, { level: view.level - 1, levels: view.levels }) }), seats: everybody() })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what the last move did, so it runs on the move and on the start screen going, never on every new view
  }, [timeline.v, held])

  // The next level is told as its card turns over
  useEffect(() => {
    if (moment !== "face") return
    const reward = REWARDS[view.level + 1]
    announce(fill(words.level, { level: view.level + 1 }), "round", { ...(reward ? { subtitle: reward === "star" ? words.rewardStar : words.rewardLife } : {}) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- said once, when the card turns
  }, [moment])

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
      "Level announcement": button(() => announceLevel(view.level)),
      Mistake: button(() => announce(words.mistake, "turn", { subtitle: words.mistakeLost, seats: everybody().slice(0, 1) })),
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
          closes: (e) => e.type === "levelCleared",
          render: (e) => sentenceOf(e, words),
        },
      ),
    [told, words],
  )

  // What another player did to the viewer, said on their screen alone (the kit's moments of information)
  // Said once, for the player who opens the vote: the hands of the others are seen at their seats
  const raised = view.players.filter((player) => player.star)
  const moments = useInfoMoments<GameEvent>({
    log,
    held,
    paused: !!current || busy,
    momentOf: (event) => {
      if (!meId || !("playerId" in event) || event.playerId === meId) return null
      if (event.type === "starRefused") return !event.over ? null : { by: event.playerId, text: words.momentRefused, picture: catalog.smallStar ?? undefined }
      return event.type === "starAsked" && event.agree && raised.length === 1 && raised[0]!.id === event.playerId ? { by: event.playerId, text: words.momentStar, picture: catalog.smallStar ?? undefined } : null
    },
  })

  return (
    <GameHud
      turns={false}
      onLeave={onLeave}
      ticker={<Ticker activePlayerId={null} idle={ended ? undefined : view.phase === "focus" ? fill(words.readyCount, { count: view.players.filter(({ ready }) => ready).length, needed: view.players.length }) : view.phase === "counting" ? words.focusing : raised.length > 0 ? fill(words.raised, { count: raised.length, needed: view.handsNeeded }) : words.together} rest={view.phase === "cleared" && !busy ? { round: view.level, line: fill(words.levelDone, { level: view.level }), endsAt: deadlineAt } : null} prompt={prompt} status={!ended && <TurnInfo picture={catalog.smallBack} text={words.levelOf} values={{ level: view.level, levels: view.levels }} />} history={history} />}
      overlay={
        <>
          {announcement}
          <Countdown endsAt={view.phase === "counting" ? deadlineAt : null} />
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
        busy={busy}
        moment={moment}
        held={held}
        onLoaded={onLoaded}
      />
    </GameHud>
  )
}
