import { defineFlow } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { autoPlay, timeout } from "./autoplay"
import { type Ctx, isOver, open, waitingFor } from "./machine"
import { type Action, CLIENT_ACTIONS, type GameEvent, type State, TIMEOUT } from "./types"

export const FLOW = defineFlow<State, Action, GameEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  perform,
  autoPlay,
  clockActions: { [TIMEOUT]: timeout },
})
