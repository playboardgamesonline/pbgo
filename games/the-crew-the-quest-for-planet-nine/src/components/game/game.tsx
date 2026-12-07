"use client"

import type { PlayerView } from "@the-crew-the-quest-for-planet-nine/engine"
import dynamic from "next/dynamic"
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

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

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
  const { game, view } = useGame<PlayerView>()
  // What the server sends is the catalog of Sanity; a board shown with none (the admin's preview) reads every word as missing
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const ended = view.phase.kind === "won"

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
      ticker={<Ticker activePlayerId={null} waitingFor={ended ? undefined : game.waitingFor} status={!ended && <MissionStatus catalog={catalog} />} history={[]} />}
      overlay={
        <>
          <Lens />
          <DebugSlot />
        </>
      }
    >
      <Scene view={view} catalog={catalog} held={held} onLoaded={onLoaded} />
    </GameHud>
  )
}
