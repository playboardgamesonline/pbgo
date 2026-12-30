import { type Deadline, defineFlow, seatAtTable, systemAction } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { autoPlay } from "./autoplay"
import { go, startLevel } from "./actions"
import { type Ctx, isOver, open, waitingFor } from "./machine"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, type GameEvent, GO, type State } from "./types"

/** There are no turns: anybody at the table may move at any time, and `perform` checks the moment */
export const FLOW = defineFlow<State, Action, GameEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  admit: (state, { playerId }) => void seatAtTable(state.players.map(({ id }) => id), playerId),
  perform,
  autoPlay,
  clockActions: { [GO]: go },
  rounds: {
    between: (s) => (s.phase === "cleared" ? s : null),
    next: (ctx, at) => {
      startLevel(ctx, ctx.s.level + 1)
      if (at !== undefined) ctx.s.since = at
    },
    countSeconds: COUNT_SECONDS,
    withoutClock: (ctx) => startLevel(ctx, ctx.s.level + 1),
  },
})

/** When the game needs the clock next: the end of the count before the cards, or of the break between two levels */
export const nextDeadline = (state: State): Deadline<Action> | null => (state.count ? { at: state.count.endsAt, action: systemAction(GO, state.count.endsAt) } : FLOW.nextDeadline(state))
