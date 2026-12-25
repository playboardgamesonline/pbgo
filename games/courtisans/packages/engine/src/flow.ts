import { defineFlow } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { playTurn } from "./autoplay"
import { type Ctx, isOver, open, waitingFor } from "./machine"
import { type Action, CLIENT_ACTIONS, type CourtisansEvent, type State } from "./types"

/** The moves of the game, on the flow of the kit: what comes in is checked there, then the rules (`perform`) and the play for an absent player (`playTurn`) work on a copy of the state. */
export const FLOW = defineFlow<State, Action, CourtisansEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  // The rules say who may move: they tell a player who is not at the table apart
  admit: () => {},
  perform,
  autoPlay: playTurn,
})

export const { step, autoPlayStep, autoPlayFor } = FLOW
