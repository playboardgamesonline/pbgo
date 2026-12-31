import { defineFlow } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { autoPlay } from "./autoplay"
import { type Ctx, isOver, open, waitingFor } from "./machine"
import { countSecondsOf, nextRound } from "./round"
import { type Action, CLIENT_ACTIONS, type GameEvent, READ_SECONDS, type State } from "./types"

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
    countSeconds: countSecondsOf,
    readSeconds: READ_SECONDS,
    withoutClock: nextRound,
  },
})
