import { defineFlow } from "@pbgo/engine-kit"
import { hide, perform, show } from "./actions"
import { autoPlay } from "./autoplay"
import { type Ctx, isOver, nextDealerOf, open, waitingFor } from "./machine"
import { dealRound } from "./round"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, HIDE, type PiliPiliEvent, SHOW, type State } from "./types"

/** The moves of the game, on the flow of the kit: what comes in is checked there, then the rules (`perform`) and the play for an absent player (`autoPlay`) work on a copy of the state. */
export const FLOW = defineFlow<State, Action, PiliPiliEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  // The rules say who may move: they tell a player who is not at the table apart
  admit: () => {},
  perform,
  autoPlay,
  // The break between two rounds ends with its clock, which deals the next one: nobody presses anything
  rounds: {
    between: (s) => (s.stage === "scored" ? s : null),
    next: (ctx, at) => dealRound(ctx, ctx.s.round + 1, nextDealerOf(ctx.s), at),
    countSeconds: COUNT_SECONDS,
  },
  clockActions: { [SHOW]: show, [HIDE]: hide },
})

export const { step, autoPlayStep, autoPlayFor } = FLOW
