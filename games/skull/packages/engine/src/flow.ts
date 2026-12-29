import { defineFlow } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { autoPlay } from "./autoplay"
import { type Ctx, isOver, open, waitingFor } from "./machine"
import { nextRound } from "./round"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, type GameEvent, type State } from "./types"

export const FLOW = defineFlow<State, Action, GameEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  perform,
  autoPlay,
  // The table reads how the challenge ended, then the clock starts the next round: nobody presses anything
  rounds: {
    between: ({ stage }) => (stage.kind === "between" ? stage : null),
    next: nextRound,
    countSeconds: COUNT_SECONDS,
    withoutClock: nextRound,
  },
})
