import { defineFlow } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { autoPlay, timeout } from "./autoplay"
import { type Ctx, isOver, open, waitingFor } from "./machine"
import { nextRound } from "./round"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, type GameEvent, type State, TIMEOUT } from "./types"

export const FLOW = defineFlow<State, Action, GameEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  // The rules say who may move: a pass can be changed by a player the game no longer waits for
  admit: () => {},
  perform,
  autoPlay,
  clockActions: { [TIMEOUT]: timeout },
  // Nobody deals: the clock of the break does, once the table has read what the round gave
  rounds: {
    between: (s) => (s.phase === "between" ? s : null),
    next: nextRound,
    countSeconds: COUNT_SECONDS,
    withoutClock: (ctx) => nextRound(ctx),
  },
})
