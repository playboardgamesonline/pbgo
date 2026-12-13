"use client"

import type { PlayerView } from "@the-crew-the-quest-for-planet-nine/engine"
import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { GameProvider, useGame } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameHud, Ticker, TurnInfo } from "@pbgo/core/components/game/hud"
import { Lens } from "@pbgo/core/components/game/lens"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { namesOf } from "../board/names"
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

function Board({ onUpdate, onLeave, held = false, onLoaded, data }: Props) {
  const api = useApi()
  const { game, view, nickname } = useGame<PlayerView>()
  // What the server sends is the catalog of Sanity; a board shown with none (the admin's preview) reads every word as missing
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const { words } = catalog
  const ended = view.phase.kind === "won"
  const names = namesOf(view, catalog, nickname)
  const [sending, setSending] = useState(false)
  // What the viewer has picked before the press that sends it (`turn.ts`): a token, a task to hand over, the first role, the radio. A pick that no longer fits the view is dropped
  const [chosen, setChosen] = useState<Picked>(NOTHING)
  const picked = validPicked(view, chosen)
  if (picked !== chosen) setChosen(picked)
  const step = stepOf(view)
  const turn = ended ? null : turnOf(view)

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
  const dealDue = step.kind === "deal" && !sending && !held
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
          history={[]}
        />
      }
      overlay={
        <>
          <Lens />
          <DebugSlot />
        </>
      }
    >
      <Scene view={view} catalog={catalog} held={held} onLoaded={onLoaded} step={step} picked={picked} busy={sending} names={names} onPress={press} />
    </GameHud>
  )
}
