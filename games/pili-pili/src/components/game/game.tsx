"use client"

import type { PiliPiliEvent, PlayerView } from "@pili-pili/engine"
import { useMemo } from "react"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { GameOver } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker } from "@pbgo/core/components/game/hud"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import type { PublicGame } from "@pbgo/core/lib/game-types"

/**
 * A placeholder of the board, while the engine is new: the screen around the table (the ticker, the players and their Pilis, the end screen) and no table. The board on `@pbgo/table` is the next step
 * (`engine-board`), which replaces this file and adds `src/components/board`.
 */
type Props = {
  game: PublicGame<PlayerView>
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  onLoaded?: () => void
  deadlineAt?: number | null
}

export function Game(props: Props) {
  const view = props.game.view
  if (!view) return null
  return (
    <GameProvider game={props.game} view={view}>
      <Table {...props} />
    </GameProvider>
  )
}

function Table({ onUpdate, onLeave }: Props) {
  const { game, view } = useGame<PlayerView>()
  const log = useGameLog<PiliPiliEvent>()
  const ended = view.phase.kind === "over"
  const history = useMemo(
    () =>
      groupTurns(
        log.map((line) => line.event),
        { actor: (e) => ("by" in e ? e.by : null), closes: (e) => e.kind === "trick", render: () => null },
      ),
    [log],
  )
  return (
    <GameHud
      onLeave={onLeave}
      ticker={<Ticker activePlayerId={null} waitingFor={ended ? undefined : game.waitingFor} prompt={null} history={history} />}
      overlay={
        <>
          <StalledTurn onUpdate={onUpdate} />
          {ended && <GameOver onUpdate={onUpdate} history={history} />}
          <DebugSlot />
        </>
      }
    >
      {null}
    </GameHud>
  )
}
