"use client"

import type { DnupEvent, PlayerView } from "@dnup/engine"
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
import { useInfoMoments } from "@pbgo/core/components/game/info-moment"
import { useMoveClock, useToldLog } from "@pbgo/core/components/game/use-move-clock"
import { useMoves } from "@pbgo/core/components/game/use-moves"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { useMotion } from "@pbgo/core/lib/use-motion"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { actorsOf, sentenceOf } from "../../lib/history"
import { fill } from "../../lib/words"
import { type Timeline, timelineOf } from "../board/pacing"
import { type ClientAction, NO_PICK, type Pick, stepOf, validPick } from "../board/turn"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** A round that ended before the engine had its break (no clock on it): its winner's board still deals the next round, after this long, in milliseconds */
const LEGACY_DEAL_DELAY = 2200

/** Nothing comes in and nothing goes: the cards of a table that was just opened, or reloaded, are where they lie */
const STILL: Omit<Timeline, "v" | "settle"> = { entrances: new Map(), discards: [], backs: new Map(), dealAt: null }

/**
 * The announcements stay up a little longer than the platform's defaults at the start: the round and the goal of the game are read before the table moves on. The presets are the platform's, only their time is the game's, and the TRANSITION tab of the
 * debug panel edits them.
 */
/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the faces and the back of the cards, the mat, the pictograms of the four actions and the words of the board, from Sanity */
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

/** Under the main line of the ticker: the round and what wins (4 letter tokens or more at three to five players, 2 rounds at two, p. 2), and at two players the Play Area the turn is for (p. 2). */
function RoundStatus({ catalog }: { catalog: ClientCatalog }) {
  const { view } = useGame<PlayerView>()
  const { words } = catalog
  const phase = view.phase
  return (
    <>
      <TurnInfo picture={catalog.backUrl} text={words.round} values={{ number: view.round }} />
      <TurnInfo text={view.areas === 2 ? words.roundsToWin : words.tokensToWin} values={{ count: view.target }} />
      {view.areas === 2 && phase.kind === "turn" && <TurnInfo text={words.playArea} values={{ number: phase.area + 1 }} />}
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
  const log = useGameLog<DnupEvent>()
  // How long the last move takes to play out (`timelineOf`). The board draws the view at once; what it holds back waits for that time: the cards that fly one after the other, the announcements and the end screen. A table that is opened, or reloaded,
  // is drawn as it is and plays nothing (`playing`), but for the opening deal, which is drawn when the start screen goes
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
  const { busy, playing, openedAt } = useMoveClock(timeline, held)
  // A board that comes back to a game under way (a reload) waits behind the platform's loading screen as the opening waits behind the start screen, and the clock counts both as the opening (`openedAt` 0): the moves that were there when it mounted are
  // not played again, so that the last set does not fly in a second time. Only a board that mounted while the table was in its ready check plays the opening deal
  const [mountedAt] = useState(() => (game.status === "starting" ? 0 : timeline.v))
  const watching = playing && timeline.v > mountedAt
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const previous = useRef<{ round: number; turn: string | null; area: number; phase: string } | null>(null)
  const { send: sendMove, sending } = useMoves<ClientAction>(game, onUpdate)
  // What the viewer has picked in their hand this turn (`turn.ts`): the table draws the cards for it and the pads and the sets offer what it allows, so it is held here, above the table. A pick that no longer fits the view (a card left the hand, the
  // hand was rotated, the turn passed) is dropped
  const [picked, setPicked] = useState<Pick>(NO_PICK)
  const pick = validPick(view, picked)
  if (pick !== picked) setPicked(pick)
  const step = stepOf(view, pick)

  const meId = view.me?.id ?? null
  const phase = view.phase
  // The player the game waits for: who takes an action, or deals once a round is over; nobody once the game is over
  const turn = phase.kind === "turn" ? phase.player : phase.kind === "between" ? phase.dealer : null
  const area = phase.kind === "turn" ? phase.area : 0
  const myTurn = !!meId && phase.kind === "turn" && phase.player === meId
  const ended = phase.kind === "over"
  // The players shown with an announcement: the viewer for "your turn", the winner for the end
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)
  // The score of a player as the announcement of the end writes it: letter tokens, or rounds at two players
  const scoreText = (count: number) => fill(view.areas === 2 ? words.roundsToWin : words.tokens, { count })

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { round: view.round, turn, area, phase: phase.kind }
    if (phase.kind === "over") {
      if (before?.phase !== "over") {
        const { phrase, detail, winners, kind } = winnerAnnouncement(game, view, [t("winnerTitle")], scoreText, t("defeatTitle"))
        announce(phrase, kind, { subtitle: detail, sound: kind === "victory" ? "victory" : undefined, seats: seatsFor(winners) })
      }
      return
    }
    // the start of the game, for a board that saw it (a table opened or reloaded in the middle of a game is not told it starts) and for a new game after one that ended; a new round
    if (!before ? mountedAt === 0 : before.phase === "over") announce(fill(words.round, { number: view.round }), "start", { subtitle: words.goal })
    // the turn that comes to the viewer, and at two players each of their two turns, for the Play Area it is for (p. 2)
    if (myTurn && (before?.turn !== turn || before?.area !== area || before?.round !== view.round || before?.phase !== phase.kind))
      announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], subtitle: view.areas === 2 ? fill(words.playArea, { number: area + 1 }) : undefined, seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase, round, turn or area, so it runs on those and on the start screen going, never on every new view
  }, [phase.kind, view.round, turn, area, held])

  /** What the viewer does: a set played, a card added, a set taken, the hand rotated, the next round dealt. One move at a time: nothing can be pressed until the answer comes, and a refusal is a toast */
  async function send(action: ClientAction) {
    if (await sendMove(action)) setPicked(NO_PICK)
  }

  // The next round is dealt by the engine's clock, at the end of the break: no board deals it (`docs/design/04-in-game/10-turn-and-round-end.md`). Only a round that ended before the break existed, and so has no clock, is still dealt by its winner's board (`step.kind === "deal"`)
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
        "ROUND · play to its end": button(() => runDebugCommand("round")),
        "FIRST OUT · a player out of cards": button(() => runDebugCommand("firstOut")),
        "END · play to the end": button(() => runDebugCommand("over")),
      }),
    },
    [game.code],
  )
  // The table rigged to reach a situation at once (the engine's own debug commands, which act on the turn going on and move cards without making one up): the last card in the hand, a set of one that can be beaten, a game one token short of its end
  useDebugFolder(
    {
      folder: "Rig the table",
      tab: "GAME",
      order: 1,
      closed: false,
      schema: ({ button }) => ({
        "Last card in hand": button(() => runDebugCommand("lastCard")),
        "A set of one to beat": button(() => runDebugCommand("beatable")),
        "One token short of winning": button(() => runDebugCommand("nearWin")),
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
      "Start announcement": button(() => announce(fill(words.round, { number: 1 }), "start", { subtitle: words.goal })),
      "Round announcement": button(() => announce(fill(words.round, { number: 2 }), "round")),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { subtitle: view.areas === 2 ? fill(words.playArea, { number: 2 }) : undefined, seats: seatsFor(meId ? [meId] : []) })),
      "Defeat announcement": button(() => announce(t("defeatTitle"), "defeat", { subtitle: scoreText(2) })),
    }),
  })

  // The history says each line once the table has shown it
  const told = useToldLog(log, timeline, busy, held)
  const history = useMemo(() => {
    const events = told.map((line) => line.event)
    const actors = actorsOf(events)
    const context = { words: catalog.words, nickname, twoPlayers: view.areas === 2 }
    return groupTurns(
      events.map((event, i) => ({ event, actor: actors[i] ?? null })),
      { actor: (entry) => entry.actor, render: (entry) => sentenceOf(entry.event, context) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the catalog; `nickname` is a new function on every render and says the same thing
  }, [told, catalog, view.areas])

  // What another player did to the set in front of the viewer, said on their screen alone (the kit's moments of information): a card added to it, or the set taken
  const moments = useInfoMoments<DnupEvent>({
    log,
    held,
    paused: !!current,
    momentOf: (event) => {
      if ((event.kind !== "add" && event.kind !== "take") || event.target !== meId || event.by === meId) return null
      return { by: event.by, text: event.kind === "add" ? words.momentAdd : words.momentTake }
    },
  })

  return (
    <GameHud
      onLeave={onLeave}
      ticker={
        <Ticker
          activePlayerId={ended ? null : turn}
          waitingFor={ended ? undefined : game.waitingFor}
          prompt={step.kind === "turn" && !sending ? words.prompt : null}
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
        onAction={(action) => void send(action)}
        busy={sending}
        pick={pick}
        step={step}
        onPick={setPicked}
        timeline={watching ? timeline : STILL}
        moving={watching && busy}
        deal={(openedAt === 0 && mountedAt === 0) || watching}
        held={held}
        onLoaded={onLoaded}
      />
    </GameHud>
  )
}
