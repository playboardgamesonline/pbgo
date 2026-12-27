import { defineFlow } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { autoPlay } from "./autoplay"
import { type Ctx, isBetween, isOver, open, waitingFor } from "./machine"
import { startRound } from "./round"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, type GameEvent, type State } from "./types"

/** The moves of the game, on the flow of the kit */
export const FLOW = defineFlow<State, Action, GameEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  perform,
  autoPlay,
  rounds: {
    between: (s) => (isBetween(s) ? s : null),
    next: (ctx) => startRound(ctx),
    countSeconds: COUNT_SECONDS,
    withoutClock: (ctx) => startRound(ctx),
  },
})
