import { type Flow, defineFlow } from "@pbgo/engine-kit"
import { admit, perform } from "./actions"
import { autoPlay } from "./autoplay"
import { type Ctx, open, waitingFor } from "./machine"
import type { Rules } from "./rules"
import { type Action, CLIENT_ACTIONS, type EkEvent, type EkStep, type State } from "./types"

/** The moves of the game played with `rules`, on the flow of the kit: what comes in is checked there, then the rules (`perform`) and the play for an absent player (`autoPlay`) work on a copy of the state. */
export function flowOf(rules: Rules): Flow<State, Action, EkEvent> {
  return defineFlow<State, Action, EkEvent, Ctx>({
    open: (state) => open(rules, state),
    clientActions: CLIENT_ACTIONS,
    isOver: (state) => state.phase.kind === "over",
    // The player whose turn it is; in a Nope window, everyone who may still answer (the ones who passed too: who passed is hidden)
    waitingFor,
    admit,
    perform,
    autoPlay,
  })
}

/** Plays one action on `state` with `rules`: the new state and what happened, some of it for certain players only (`EkLogEntry`). `state` is never touched. */
export function step(rules: Rules, state: State, action: Action): EkStep {
  return flowOf(rules).step(state, action)
}

/** The state once `playerId`, who is absent, has been played for with `rules`. */
export function autoPlayFor(rules: Rules, state: State, playerId: string): State {
  return flowOf(rules).autoPlayFor(state, playerId)
}
