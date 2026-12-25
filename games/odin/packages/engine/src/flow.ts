import { defineFlow } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { autoPlay } from "./autoplay"
import { startDeal } from "./deal"
import { type Ctx, enderOf, isOver, open, waitingFor } from "./machine"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, type OdinEvent, type State } from "./types"

/** The moves of the game, on the flow of the kit: what comes in is checked there, then the rules (`perform`) and the play for an absent player (`autoPlay`) work on a copy of the state. */
export const FLOW = defineFlow<State, Action, OdinEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  perform,
  autoPlay,
  // The break between two rounds ends with its clock, which deals the next one: nobody presses anything
  rounds: {
    between: (s) => (enderOf(s) !== null ? s : null),
    next: (ctx) => startDeal(ctx, ctx.s.turn),
    countSeconds: COUNT_SECONDS,
    // A deal that ended with no clock is followed by the next one at once
    withoutClock: (ctx) => startDeal(ctx, ctx.s.turn),
  },
})

export const { step, autoPlayStep, autoPlayFor } = FLOW
