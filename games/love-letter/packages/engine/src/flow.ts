import { defineFlow } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { autoPlay } from "./autoplay"
import { type Ctx, isOver, open, waitingFor } from "./machine"
import { startRound } from "./round"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, type LoveLetterEvent, type State } from "./types"

/** The moves of the game, on the flow of the kit: what comes in is checked there, then the rules (`perform`) and the play for an absent player (`autoPlay`) work on a copy of the state. */
export const FLOW = defineFlow<State, Action, LoveLetterEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  perform,
  autoPlay,
  // The break between two rounds ends with its clock, which deals the next one: nobody presses anything
  rounds: {
    between: (s) => (s.stage.kind === "between" ? s.stage : null),
    next: (ctx) => startRound(ctx),
    countSeconds: COUNT_SECONDS,
  },
})

export const { step, autoPlayStep, autoPlayFor } = FLOW
