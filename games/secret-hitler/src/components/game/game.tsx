"use client"

import type { Party, PlayerView, SecretHitlerEvent } from "@secret-hitler/engine"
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
import { useMoveClock } from "@pbgo/core/components/game/use-move-clock"
import { useMoves } from "@pbgo/core/components/game/use-moves"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { useMotion } from "@pbgo/core/lib/use-motion"
import { catalogOf, type ClientCatalog } from "../../lib/catalog"
import { actorsOf, endingText, partyName, roleName, sentenceOf, teamName, winText } from "../../lib/history"
import { fill, type Vocabulary } from "../../lib/words"
import { timelineOf } from "../board/pacing"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gives: the game's catalog of Sanity. The game has no project yet, so the board reads `DEFAULT_CATALOG` (`lib/catalog.ts`) */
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

/** Under the main line of the ticker: the viewer's role, the two tracks and the Election Tracker */
function TableStatus({ words }: { words: Vocabulary }) {
  const { view } = useGame<PlayerView>()
  return (
    <>
      {view.me && <TurnInfo text={words.yourRole} values={{ role: roleName(words, view.me.role.role) }} />}
      <TurnInfo icon="goal" text={words.liberalCount} values={{ count: view.liberal.length }} />
      <TurnInfo icon="goal" text={words.fascistCount} values={{ count: view.fascist.length }} />
      <TurnInfo icon="turns" text={words.trackerCount} values={{ count: view.tracker }} />
    </>
  )
}

/** What the viewer has to do now, read out to screen readers and never drawn: what can be pressed lights up */
function promptOf(view: PlayerView, words: Vocabulary): string | null {
  const meId = view.me?.id
  if (!meId) return null
  const phase = view.phase
  const president = view.president === meId
  switch (phase.kind) {
    case "nominate":
      return president ? words.promptNominate : null
    case "vote":
      return phase.voted.includes(meId) || !view.players.find((player) => player.id === meId)?.alive ? null : words.promptVote
    case "president":
      return president ? words.promptDiscard : null
    case "chancellor":
      return view.chancellor === meId ? words.promptEnact : null
    case "veto":
      return president ? words.promptVeto : null
    case "investigate":
      return president ? words.promptInvestigate : null
    case "specialElection":
      return president ? words.promptSpecialElection : null
    case "peek":
      return president ? words.promptPeek : null
    case "execution":
      return president ? words.promptExecution : null
    case "over":
      return null
  }
}

/** The team of a place of the end screen: the members of a team share their rank */
function teamOfPlace(results: readonly { playerId: string }[], view: PlayerView, words: Vocabulary): string | undefined {
  const first = results[0]
  const party = first ? view.results?.players.find((player) => player.playerId === first.playerId)?.party : undefined
  return party ? teamName(words, party) : undefined
}

/** The announcement of an event of a move the board watched: one short fixed phrase each */
function announcementOf(event: SecretHitlerEvent, words: Vocabulary, nickname: (id: string) => string): string | null {
  switch (event.kind) {
    case "election":
      return event.elected ? words.elected : words.failed
    case "enacted":
      return event.policy.type === "liberal" ? words.enactedLiberal : words.enactedFascist
    case "chaos":
      return words.chaos
    case "vetoAnswered":
      return event.agree ? words.vetoed : null
    case "executed":
      return fill(words.executedNamed, { player: nickname(event.target) })
    default:
      return null
  }
}

function Board({ onUpdate, onLeave, held = false, onLoaded, data }: Props) {
  const t = useText()
  const api = useApi()
  const { playerColors } = useSkin()
  const { game, view, nickname } = useGame<PlayerView>()
  const catalog: ClientCatalog = useMemo(() => catalogOf(data), [data])
  const { words } = catalog
  const log = useGameLog<SecretHitlerEvent>()
  const [opening] = useState(() => game.status === "starting")
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
  const { busy, playing } = useMoveClock(timeline, held && opening)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const { send, sending } = useMoves<{ type: string } & Record<string, unknown>>(game, onUpdate)

  const meId = view.me?.id ?? null
  const phase = view.phase
  const ended = phase.kind === "over"
  const prompt = sending ? null : promptOf(view, words)
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)
  // The player of the turn for the ticker: the President, but the Chancellor while they choose; nobody during a vote, when the list of the players lights everybody the game waits for
  const active = ended || phase.kind === "vote" ? null : phase.kind === "chancellor" ? view.chancellor : view.president
  const myOffice = !ended && phase.kind !== "vote" && active === meId && game.waitingFor.includes(meId ?? "")

  // The moves this board watched come: their announcements, once per move
  const told = useRef(timeline.v)
  useEffect(() => {
    if (held || !playing || timeline.v <= told.current) return
    told.current = timeline.v
    for (const line of log) {
      if (line.v !== timeline.v) continue
      const text = announcementOf(line.event, words, nickname)
      if (text) announce(text, "round")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per version of the log
  }, [timeline.v, held, playing])

  const previous = useRef<{ phase: string; active: string | null } | null>(null)
  useEffect(() => {
    if (held) return
    const before = previous.current
    previous.current = { phase: phase.kind, active }
    if (phase.kind === "over") {
      if (before?.phase !== "over") {
        const won = !!meId && (view.results?.winners ?? []).includes(meId)
        announce(winText(words, phase.winner), meId && !won ? "defeat" : "victory", { subtitle: endingText(words, phase.how), seats: seatsFor(view.results?.winners ?? []), sound: won ? "victory" : undefined })
      }
      return
    }
    if (!before && opening) announce(words.start, "start", view.me ? { subtitle: fill(words.yourRole, { role: roleName(words, view.me.role.role) }) } : {})
    if (myOffice && (before?.phase !== phase.kind || before?.active !== active)) announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase or office, so it runs on those and on the start screen going
  }, [phase.kind, active, held])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  // The commands of the game: the engine's own debug commands, all of them with legal moves only (`packages/engine/src/debug.ts`)
  useDebugFolder(
    {
      folder: "Phases",
      tab: "GAME",
      closed: false,
      schema: ({ button }) => ({
        "START · new game": button(() => runDebugCommand("start")),
        "NEXT TURN · auto play": button(() => runDebugCommand("turn")),
        "ROUND · to the next nomination": button(() => runDebugCommand("round")),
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
      schema: ({ button }) => ({
        "Elect a government": button(() => runDebugCommand("elect")),
        "Fail an election": button(() => runDebugCommand("fail")),
        "Danger zone (3 Fascist)": button(() => runDebugCommand("dangerZone")),
        "Veto unlocked (5 Fascist)": button(() => runDebugCommand("vetoUnlocked")),
        "Last Liberal Policy next": button(() => runDebugCommand("liberalLast")),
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
      "Start announcement": button(() => announce(words.start, "start", { subtitle: fill(words.yourRole, { role: words.roleLiberal }) })),
      "Election announcement": button(() => announce(words.elected, "round")),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "End announcement": button(() => announce(winText(words, "liberal"), "victory", { subtitle: words.endLiberalPolicies, seats: seatsFor(game.players.slice(0, 3).map((player) => player.id)) })),
    }),
  })

  const history = useMemo(() => {
    const events = log.map((line) => line.event)
    const actors = actorsOf(events)
    const context = { words, nickname }
    return groupTurns(
      events.map((event, i) => ({ event, actor: actors[i] ?? null })),
      { actor: (entry) => entry.actor, render: (entry) => sentenceOf(entry.event, context) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the words; `nickname` is a new function on every render and says the same thing
  }, [log, words])

  // What the viewer alone is told: their role and what the night shows them, the result of their investigation, being investigated, being nominated
  const moments = useInfoMoments<SecretHitlerEvent>({
    log,
    held,
    paused: !!current,
    momentOf: (event) => {
      if (event.kind === "role" && event.player === meId && event.role) return { by: null, text: fill(words.momentRole, { role: roleName(words, event.role.role) }) }
      if (event.kind === "investigated" && event.president === meId && event.party) return { by: event.target, text: fill(words.momentInvestigation, { party: partyName(words, event.party as Party) }) }
      if (event.kind === "investigated" && event.target === meId) return { by: event.president, text: words.momentInvestigatedYou, place: "middle" }
      if (event.kind === "nominated" && event.chancellor === meId) return { by: event.president, text: words.momentNominatedYou }
      return null
    },
  })

  return (
    <GameHud
      onLeave={onLeave}
      ticker={<Ticker activePlayerId={active} waitingFor={ended ? undefined : game.waitingFor} prompt={ended ? null : prompt} status={!ended && <TableStatus words={words} />} history={history} />}
      overlay={
        <>
          {announcement}
          {moments}
          <StalledTurn onUpdate={onUpdate} />
          {ended && !current && !busy && <GameOver onUpdate={onUpdate} history={history} labelOf={(place) => teamOfPlace(place.results, view, words)} />}
          <DebugSlot />
        </>
      }
    >
      <Scene view={view} catalog={catalog} onAction={(action) => void send(action)} sending={sending} timeline={playing ? timeline : null} held={held} onLoaded={onLoaded} />
    </GameHud>
  )
}
