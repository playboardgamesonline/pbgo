import { defineFlow, seatAtTable } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { autoPlay } from "./autoplay"
import { type Ctx, isOver, open, waitingFor } from "./machine"
import { type Action, CLIENT_ACTIONS, type GameEvent, type State } from "./types"

/** Anybody at the table may say something about a pile at any time; `perform` checks the turn for the rest */
export const FLOW = defineFlow<State, Action, GameEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  admit: (state, { playerId }) => void seatAtTable(state.players.map(({ id }) => id), playerId),
  perform,
  autoPlay,
})
