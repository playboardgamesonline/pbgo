import { closeStep } from "@pbgo/engine-kit"
import { FLOW } from "./flow"
import { goalOf, isOver, open, typeOf, waitingFor } from "./machine"
import type { Stage, State } from "./types"

const play = (state: State): State => FLOW.autoPlayFor(state, waitingFor(state)[0]!)

function playUntil(state: State, done: (state: State) => boolean): State {
  let s = state
  while (!isOver(s) && !done(s)) s = play(s)
  return s
}

const at = (kind: Stage["kind"]) => (state: State) => playUntil(state, (s) => s.stage.kind === kind)

/** Everybody is one challenge from the end of the game */
function matchPoint(state: State): State {
  const ctx = open(state)
  for (const player of ctx.s.players) player.wins = goalOf(ctx.s) - 1
  return closeStep(ctx).state
}

/** A challenger who laid their own skull last turns it over, and has to choose the disc they lose */
function ownSkull(state: State): State {
  const ctx = open(at("challenge")(state))
  const { stage, players } = ctx.s
  if (stage.kind !== "challenge") return ctx.s
  const { hand, stack } = players[stage.seat]!
  const top = stack.length - 1
  const isSkull = (id: number) => typeOf(ctx.s, id) === "skull"
  const [held, laid] = [hand.findIndex(isSkull), stack.findIndex(isSkull)]
  if (held >= 0) [hand[held], stack[top]] = [stack[top]!, hand[held]!]
  else if (laid >= 0) [stack[laid], stack[top]] = [stack[top]!, stack[laid]!]
  return at("discard")(closeStep(ctx).state)
}

export const debugCommands = {
  turn: (state: State) => (isOver(state) || waitingFor(state).length === 0 ? state : play(state)),
  round: (state: State) => playUntil(state, (s) => s.round !== state.round),
  placed: at("turn"),
  bidding: at("bid"),
  challenge: at("challenge"),
  ownSkull,
  matchPoint,
  over: (state: State) => playUntil(state, () => false),
}
