import { defineFlow } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { autoPlay } from "./autoplay"
import { type Ctx, isOver, open, waitingFor } from "./machine"
import { nextRound } from "./round"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, type OmensEvent, type State } from "./types"

/** The moves of the game, on the flow of the kit. */
export const FLOW = defineFlow<State, Action, OmensEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  // The rules say who may move: they tell a player who is not at the table apart
  admit: () => {},
  perform,
  autoPlay,
  rounds: { between: (s) => (s.stage.kind === "scored" ? s : null), next: (ctx) => nextRound(ctx), countSeconds: COUNT_SECONDS },
})

export const { step, autoPlayStep, autoPlayFor } = FLOW
