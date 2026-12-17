"use client"

import { type PlayerView, ROUNDS, type TimeBombEvent, type TimeBombPlayerResult } from "@timebomb/engine"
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
import { useMoveClock } from "@pbgo/core/components/game/use-move-clock"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { useMotion } from "@pbgo/core/lib/use-motion"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { actorsOf, endingText, sentenceOf, winText } from "../../lib/history"
import { TEAM_COLORS } from "../../lib/teams"
import { fill } from "../../lib/words"
import { type CutFlight, timelineOf } from "../board/pacing"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** No card waits for its turn to come in: the cards of a table that was just opened are where they lie */
const NO_CUTS: ReadonlyMap<number, CutFlight> = new Map()
const NO_DELAYS: ReadonlyMap<string, number> = new Map()

/**
 * The announcements stay up a little longer than the platform's defaults at the start: the round and the defusing wires to find are read before the table moves on. The presets are the platform's, only their time is the game's, and the TRANSITION tab
 * of the debug panel edits them.
 */
/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the faces and the backs of the cards, the token, the mat, the names and the words of the board, from Sanity */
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

/** Under the main line of the ticker: the round and the cuts left in it, and for a player their own wires that still lie face down, by kind (what a player remembers of what they were dealt: the reading validated for p. 9). */
function RoundStatus({ catalog }: { catalog: ClientCatalog }) {
  const { view } = useGame<PlayerView>()
  const { words } = catalog
  const left = view.players.length - view.cutThisRound
  return (
    <>
      <TurnInfo icon="round" text={words.round} values={{ number: view.round, rounds: ROUNDS }} />
      <TurnInfo icon="turns" text={words.cutsLeft} values={{ count: left }} />
      {view.me && <TurnInfo label={words.yourWires} value={fill(words.wireCounts, { safe: view.me.left.safe, defusing: view.me.left.defusing, bomb: view.me.left.bomb })} />}
    </>
  )
}

/** The name of the team of the players of a place of the end screen: the members of a team share their team's rank (the engine's results carry each player's team) */
function teamOfPlace(results: readonly { playerId: string }[], catalog: ClientCatalog): string | undefined {
  const team = (results[0] as TimeBombPlayerResult | undefined)?.team
  return team ? catalog.teams[team] : undefined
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
  const log = useGameLog<TimeBombEvent>()
  // How long the last move takes to play out (`timelineOf`). The board draws the view at once; what it holds back waits for that time: the wire that flies to the middle, the deal of the next round, the wire cutters that go to their new holder, the
  // announcements and the end screen. A table that is opened, or reloaded, is drawn as it is and plays nothing (`playing`), but for the opening deal, which is drawn when the start screen goes
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
  const { busy, playing, openedAt } = useMoveClock(timeline, held)
  // A board that comes back to a game under way (a reload) waits behind the platform's loading screen as the opening waits behind the start screen, and the clock counts both as the opening (`openedAt` 0): the moves that were there when it
  // mounted are not played again, so that the last cut does not fly and the last deal is not dealt a second time. Only a board that mounted while the table was in its ready check plays the opening deal
  const [mountedAt] = useState(() => (game.status === "starting" ? 0 : timeline.v))
  const watching = playing && timeline.v > mountedAt
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const [sending, setSending] = useState(false)
  const previous = useRef<{ round: number; holder: string; phase: string } | null>(null)

  const meId = view.me?.id ?? null
  const phase = view.phase
  const ended = phase.kind === "over"
  const myTurn = !!meId && phase.kind === "cut" && view.holder === meId
  // What the viewer has to do, said in the ticker under whose turn it is, since the table writes no sentence: the holder of the wire cutters cuts a wire of another player
  const prompt = myTurn && !sending ? words.cutPrompt : null
  // The players shown with an announcement: the viewer for "your turn", the winning team for the end
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  // The opening band is for a table that starts now: a board that comes back to a game under way (a reload, a new mount) says nothing
  const [opening] = useState(() => game.status === "starting")

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { round: view.round, holder: view.holder, phase: phase.kind }
    if (phase.kind === "over") {
      // The team that won and how (p. 12), with its members, in the game's own words: a team game has no points to say
      if (before?.phase !== "over") announce(winText(catalog, phase.winner), "victory", { subtitle: endingText(words, phase.how), seats: seatsFor(view.results?.winners ?? []) })
      return
    }
    if (!before ? opening : before.phase === "over") announce(fill(words.round, { number: view.round, rounds: ROUNDS }), "start", { subtitle: fill(words.defusingToFind, { count: view.inPlay.defusing }) })
    if (myTurn && (before?.holder !== view.holder || before?.round !== view.round || before?.phase !== phase.kind)) announce(t("yourTurn"), "turn", { replace: ["turn"], seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase, round or holder, so it runs on those and on the start screen going, never on every new view
  }, [phase.kind, view.round, view.holder, held])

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
        "NEXT TURN · the holder cuts": button(() => runDebugCommand("turn")),
        "ROUND · play to its end": button(() => runDebugCommand("round")),
        "END · play to the end": button(() => runDebugCommand("over")),
      }),
    },
    [game.code],
  )
  // The table rigged to reach a situation at once (the engine's own debug commands, which play cuts the rules allow or swap two face-down wires): the bomb or a defusing wire where the next cut lands, the round, the defusing wires or the game one cut from their end
  useDebugFolder(
    {
      folder: "Rig the table",
      tab: "GAME",
      order: 1,
      closed: false,
      schema: ({ button }) => ({
        "Bomb next": button(() => runDebugCommand("bombNext")),
        "Defusing wire next": button(() => runDebugCommand("defusingNext")),
        "One cut left in the round": button(() => runDebugCommand("roundEnd")),
        "Last defusing wire next": button(() => runDebugCommand("lastDefusing")),
        "Last cut of the fourth round": button(() => runDebugCommand("lastCut")),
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
      "Start announcement": button(() => announce(fill(words.round, { number: 1, rounds: ROUNDS }), "start", { subtitle: fill(words.defusingToFind, { count: view.inPlay.defusing }) })),
      "Round announcement": button(() => announce(fill(words.round, { number: 2, rounds: ROUNDS }), "round")),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "End announcement": button(() => announce(winText(catalog, "sherlock"), "victory", { subtitle: words.endDefused, seats: seatsFor(game.players.slice(0, 2).map((player) => player.id)) })),
    }),
  })

  /** What the viewer does: a wire cut. One move at a time: nothing can be pressed until the answer comes, and a refusal is a toast */
  async function send(action: { type: string } & Record<string, unknown>) {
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

  const history = useMemo(() => {
    const events = log.map((line) => line.event)
    const actors = actorsOf(events)
    const context = { words: catalog.words, teams: catalog.teams, wireNames: catalog.wireNames, nickname }
    return groupTurns(
      events.map((event, i) => ({ event, actor: actors[i] ?? null })),
      { actor: (entry) => entry.actor, render: (entry) => sentenceOf(entry.event, context) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the catalog; `nickname` is a new function on every render and says the same thing
  }, [log, catalog])

  // What another player did to the viewer, said on their screen alone (the kit's moments of information): a wire of their hand cut, which the table turns over
  const moments = useInfoMoments<TimeBombEvent>({
    log,
    held,
    paused: !!current,
    momentOf: (event) => (event.kind === "cut" && event.from === meId && event.by !== meId ? { by: event.by, text: words.momentCut } : null),
  })

  return (
    <GameHud
      onLeave={onLeave}
      ticker={<Ticker activePlayerId={ended ? null : view.holder} waitingFor={ended ? undefined : game.waitingFor} prompt={ended ? null : prompt} status={!ended && <RoundStatus catalog={catalog} />} history={history} />}
      overlay={
        <>
          {announcement}
          {moments}
          <StalledTurn onUpdate={onUpdate} />
          {/* The end screen is core's: the winning team on the first step and the other team on the next, each step named by its team (`labelOf`), and "You lost" to a member of the losing team */}
          {ended && !current && !busy && <GameOver onUpdate={onUpdate} history={history} labelOf={(place) => teamOfPlace(place.results, catalog)} />}
          <DebugSlot />
        </>
      }
    >
      <Scene
        view={view}
        catalog={catalog}
        teamColors={TEAM_COLORS}
        onCut={(target, position) => void send({ type: "cut", target, position })}
        sending={sending}
        busy={busy}
        cuts={watching ? timeline.cuts : NO_CUTS}
        roles={watching ? timeline.roles : NO_DELAYS}
        dealt={watching ? timeline.dealt : NO_DELAYS}
        v={timeline.v}
        revealAt={watching ? timeline.revealAt : null}
        deal={(openedAt === 0 && mountedAt === 0) || watching}
        held={held}
        onLoaded={onLoaded}
      />
    </GameHud>
  )
}
