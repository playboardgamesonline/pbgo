import { defineFlow } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { autoPlay } from "./autoplay"
import { type Ctx, firstLeaderOf, isOver, isScored, open, waitingFor } from "./machine"
import { dealRound } from "./round"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, type SkullKingEvent, type State } from "./types"

/** The moves of the game, on the flow of the kit: what comes in is checked there, then the rules (`perform`) and the play for an absent player (`autoPlay`) work on a copy of the state. */
export const FLOW = defineFlow<State, Action, SkullKingEvent, Ctx>({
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
    between: (s) => (isScored(s) ? s : null),
    next: (ctx) => dealRound(ctx, ctx.s.round + 1, firstLeaderOf(ctx.s)),
    countSeconds: COUNT_SECONDS,
  },
})

export const { step, autoPlayStep, autoPlayFor } = FLOW
