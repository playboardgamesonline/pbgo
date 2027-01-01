"use client"

import { type OmensEvent, type PlayerView, ROUNDS_TO_WIN } from "@omens/engine"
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
import { actorOf, sentenceOf } from "../../lib/history"
import { symbolOf } from "../../lib/teams"
import { fill, teamNames, type WordField } from "../../lib/words"
import { givenTo, PACE_SETTINGS, shownOf, shownTo, type Timeline, timelineOf } from "../board/pacing"
import { type Choice, type ClientAction, NO_CHOICE, promptOf, stepOf } from "../board/turn"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** The word of each line of the score (`detail` of the results) */
const LINES: Record<string, WordField> = { rounds: "lineRounds", bouts: "lineBouts", shed: "lineShed" }

const NO_ORIGINS: Timeline["origins"] = new Map()

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the catalog, or nothing when there is none */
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

/** How far the end of the bout of the last move has gone: its cards still landing (0), read (1), gone (2). A table that is opened or reloaded shows it gone */
function useBoutEnd({ v, bout }: Timeline, playing: boolean): 0 | 1 | 2 {
  const [told, setTold] = useState<{ v: number; at: 0 | 1 | 2 }>({ v, at: 0 })
  useEffect(() => {
    if (!playing || !bout) return
    const timers = [setTimeout(() => setTold({ v, at: 1 }), bout.at * 1000), setTimeout(() => setTold({ v, at: 2 }), bout.until * 1000)]
    return () => timers.forEach((timer) => clearTimeout(timer))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the end of a bout is timed once, when it comes: a new answer about the same move gives a new timeline and must not start it again
  }, [v, playing])
  if (!playing || !bout) return 2
  return told.v === v ? told.at : 0
}

/** Whether the cards that go from one hand to another with the last move are still on their way (`travels`) */
function useTravelling({ v, settled }: Timeline, playing: boolean): boolean {
  const [done, setDone] = useState(v)
  const on = playing && settled > 0 && done !== v
  useEffect(() => {
    if (!on) return
    const timer = setTimeout(() => setDone(v), settled * 1000)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- timed once, when the move comes: a new answer about the same move gives a new timeline and must not start it again
  }, [v, on])
  return on
}

function Board({ data, onUpdate, onLeave, held = false, deadlineAt = null, onLoaded }: Props) {
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const api = useApi()
  const { words } = catalog
  const { playerColors } = useSkin()
  const { game, view, nickname } = useGame<PlayerView>()
  // What happened, as the platform keeps it for the table and sends it to this player: the state and the view hold no log
  const log = useGameLog<OmensEvent>()
  const meId = view.me?.id ?? null
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, meId, motion === "reduced"), [log, meId, motion])
  // The opening is for a table that starts now: a board that comes back to a game under way (a reload) plays nothing
  const [opening] = useState(() => game.status === "starting")
  const { busy, playing, openedAt } = useMoveClock(timeline, held)
  const bout = useBoutEnd(timeline, playing)
  const shown = shownOf(view, bout < 2 ? timeline.bout!.event : null, bout === 1)
  const travelling = useTravelling(timeline, playing)
  const told = useToldLog(log, timeline, busy, held)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const { send, sending } = useMoves<ClientAction>(game, onUpdate)
  const [choice, setChoice] = useState<Choice>(NO_CHOICE)
  // What was picked is for this move of the table: it is let go when the table moves on
  const [chosenAt, setChosenAt] = useState(timeline.v)
  if (chosenAt !== timeline.v) {
    setChosenAt(timeline.v)
    setChoice(NO_CHOICE)
  }
  const step = stepOf(view, choice)
  const { phase } = view
  const ended = phase.kind === "over"
  const active = phase.kind === "over" || phase.kind === "exchange" ? null : phase.kind === "between" ? phase.dealer : phase.player

  // A card that another player shows or gives the viewer stays in the middle of their screen for the time it takes to read it, or until it is pressed
  const [read, setRead] = useState(timeline.v)
  const last = log.filter((line) => line.v === timeline.v).map((line) => shownTo(line.event, meId))
  const reveal = !held && read !== timeline.v && openedAt < timeline.v ? (last.find((one) => one !== null) ?? null) : null
  useEffect(() => {
    if (!reveal) return
    const timer = setTimeout(() => setRead(timeline.v), PACE_SETTINGS.reveal * 1000)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `reveal` is a new object on every render: it is timed once, when it comes
  }, [!!reveal, timeline.v])

  const teamName = (team: number) => teamNames(words)[symbolOf(team, view.players.length)]!
  const everybody = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)
  const myTurn = !!meId && phase.kind === "play" && phase.player === meId
  const previous = useRef<{ phase: string; round: number; turn: string } | null>(null)
  const turn = `${view.round}:${view.bout}:${myTurn}`

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { phase: phase.kind, round: view.round, turn }
    if (phase.kind === "over") {
      if (before?.phase === "over") return
      const winners = view.results?.winners ?? []
      const won = !!meId && winners.includes(meId)
      const team = view.players.find(({ id }) => id === winners[0])?.team ?? 0
      announce(won ? words.victory : fill(words.defeat, { team: teamName(team) }), won || !meId ? "victory" : "defeat", { ...(won ? { sound: "victory" as const } : {}), seats: everybody(winners), replace: ["round", "turn"] })
      return
    }
    if (phase.kind === "between") {
      const row = view.sheet.at(-1)
      if (before && before.phase !== "between" && row) announce(fill(words.roundWon, { team: teamName(row.team) }), "round", { subtitle: fill(words.thanksTo, { name: nickname(row.player) }), seats: everybody(view.teams[row.team] ?? []) })
      return
    }
    if (!before ? opening : before.phase === "over") {
      const team = view.me ? fill(words.teamOf, { team: teamName(view.me.team), names: view.teams[view.me.team]!.map(nickname).join(", ") }) : view.goal === ROUNDS_TO_WIN ? words.target : undefined
      announce(words.start, "start", { subtitle: team })
    }
    if (myTurn && before?.turn !== turn) announce(words.yourTurn, "turn", { sound: "turn", replace: ["turn"], seats: everybody([meId]) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase, round or turn, so it runs on those and on the start screen going, never on every new view
  }, [phase.kind, turn, held])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  useDebugFolder(
    {
      folder: "Phases",
      tab: "GAME",
      closed: false,
      schema: ({ button }) => ({
        "START · new game": button(() => runDebugCommand("start")),
        "NEXT TURN · auto play": button(() => runDebugCommand("turn")),
        "BOUT · play to its end": button(() => runDebugCommand("bout")),
        "ROUND · play to its end": button(() => runDebugCommand("round")),
        "END · play to the end": button(() => runDebugCommand("over")),
      }),
    },
    [game.code],
  )

  // What another player does to the viewer, said on their screen alone
  const moments = useInfoMoments<OmensEvent>({
    log,
    held,
    paused: !!current,
    momentOf: (event) => {
      if (!meId) return null
      switch (event.kind) {
        case "showed":
          return event.to === meId ? { by: event.by, text: words.momentShow } : null
        case "exchanged": {
          const given = givenTo(event, meId)
          return given ? { by: given.by, text: words.momentGive } : null
        }
        case "asked":
          return event.to === meId && event.way === "ask" ? { by: event.by, text: words.momentAsk } : null
        case "exchange":
          return event.with === meId ? { by: event.by, text: words.momentExchange } : null
        case "wrath":
          return event.to === meId ? { by: event.by, text: words.momentWrath } : null
        case "betrayal":
          return event.from === meId ? { by: event.by, text: words.momentBetrayal } : null
        case "play":
          return event.front === meId && event.card === "dream" ? { by: event.by, text: words.momentDream } : null
        default:
          return null
      }
    },
  })

  const history = useMemo(
    () => groupTurns(told.map((line) => line.event), { actor: actorOf, render: (event) => sentenceOf(event, { words, players: view.players.length, nickname }) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the language; `nickname` is a new function on every render and says the same thing
    [told, words],
  )

  return (
    <GameHud
      onLeave={onLeave}
      scorePictures={view.teams.map((_, team) => catalog.teams[symbolOf(team, view.players.length)]?.mark ?? null)}
      ticker={
        <Ticker
          activePlayerId={active}
          waitingFor={ended ? undefined : game.waitingFor}
          prompt={sending || busy ? null : promptOf(view, step, words, nickname)}
          status={!ended && <TurnInfo picture={catalog.backUrl} text={words.round} values={{ round: view.round }} />}
          history={history}
          rest={phase.kind === "between" && !busy ? { round: view.round, endsAt: phase.clock ? deadlineAt : null } : null}
        />
      }
      overlay={
        <>
          {announcement}
          {moments}
          <StalledTurn onUpdate={onUpdate} />
          {ended && !current && !busy && (
            <GameOver
              onUpdate={onUpdate}
              history={history}
              labelOf={(place) => {
                // Two teams that lost with as many rounds share a place, so the label names both
                const of = new Set(place.results.map(({ playerId }) => view.players.find((player) => player.id === playerId)?.team))
                const names = [...of].flatMap((team) => (team === undefined ? [] : [fill(words.won, { team: teamName(team) })]))
                return names.length > 0 ? names.join(", ") : undefined
              }}
              renderDetail={(result) => <span className="opacity-70">{result.detail.map(({ key, points }) => `${points} ${words[LINES[key]!]}`).join(" · ")}</span>}
            />
          )}
          <DebugSlot />
        </>
      }
    >
      <Scene
        catalog={catalog}
        view={view}
        shown={shown}
        onAction={(action) => void send(action)}
        busy={sending || busy || held || !!reveal}
        choice={choice}
        step={step}
        onChoice={setChoice}
        origins={playing ? timeline.origins : NO_ORIGINS}
        deal={playing ? timeline.dealt : openedAt === 0}
        reveal={reveal}
        last={travelling ? last.find((one) => one !== null) ?? null : null}
        travels={travelling ? timeline.travels : []}
        arrivals={timeline.arrivals}
        onRevealed={() => setRead(timeline.v)}
        held={held}
        onLoaded={onLoaded}
      />
    </GameHud>
  )
}
