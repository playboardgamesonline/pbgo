"use client"

import { type PlayerView, ROUNDS } from "@time-bomb/engine"
import dynamic from "next/dynamic"
import { useState } from "react"
import { toast } from "sonner"
import { GameProvider, useGame } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver } from "@pbgo/core/components/game/game-over"
import { GameHud, Ticker } from "@pbgo/core/components/game/hud"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { fill } from "../../lib/words"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance) until the screen goes */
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
      {fill(words.round, { number: view.round, rounds: ROUNDS })} · {fill(words.cutsLeft, { count: left })}
      {view.me && (
        <div className="mt-1.5 text-xs tracking-[0.12em] text-foreground/70">
          {words.yourWires} · {fill(words.wireCounts, { safe: view.me.left.safe, defusing: view.me.left.defusing, bomb: view.me.left.bomb })}
        </div>
      )}
    </>
  )
}

function Board({ onUpdate, onLeave, held = false, onLoaded, data }: Props) {
  const api = useApi()
  const { game, view } = useGame<PlayerView>()
  // What the server sends is the catalog of Sanity; a board shown with none (the admin's preview) reads every word as missing
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const { words } = catalog
  const [sending, setSending] = useState(false)
  const meId = view.me?.id ?? null
  const ended = view.phase.kind === "over"
  const myTurn = !!meId && view.phase.kind === "cut" && view.holder === meId
  // What the viewer has to do, said in the ticker under whose turn it is, since the table writes no sentence: the holder of the wire cutters cuts a wire of another player
  const prompt = myTurn && !sending ? words.cutPrompt : null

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

  return (
    <GameHud
      onLeave={onLeave}
      ticker={<Ticker activePlayerId={ended ? null : view.holder} waitingFor={ended ? undefined : game.waitingFor} prompt={ended ? null : prompt} status={!ended && <RoundStatus catalog={catalog} />} history={[]} />}
      overlay={
        <>
          <StalledTurn onUpdate={onUpdate} />
          {ended && <GameOver onUpdate={onUpdate} />}
          <DebugSlot />
        </>
      }
    >
      <Scene view={view} catalog={catalog} onCut={(target, position) => void send({ type: "cut", target, position })} sending={sending} held={held} onLoaded={onLoaded} />
    </GameHud>
  )
}
