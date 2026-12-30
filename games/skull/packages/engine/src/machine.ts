import { type StepContext, cardOf, openStep, playerAt } from "@pbgo/engine-kit"
import { DISCS_EACH, type Disc, type DiscType, GOAL, type GameEvent, type Moves, type PlayerState, type State } from "./types"

export type Ctx = StepContext<State, GameEvent>

export const open = (state: State): Ctx => openStep<State, GameEvent>(state)

export const seatsOf = (state: State): string[] => state.players.map(({ id }) => id)
export const isOver = (state: State): boolean => state.stage.kind === "over"

/** The challenges that win this game: those of the speed of the table, or the rulebook's */
export const goalOf = (state: Pick<State, "goal">): number => state.goal ?? GOAL

/** Every disc a player still owns */
export const discsOf = (player: PlayerState): number[] => [...player.hand, ...player.stack]
export const isOut = (player: PlayerState): boolean => discsOf(player).length === 0
export const aliveSeats = (state: State): number[] => state.players.flatMap((player, seat) => (isOut(player) ? [] : [seat]))

export const typeOf = (state: State, id: number): DiscType => (cardOf(state.ids, id) % DISCS_EACH === 0 ? "skull" : "flower")
export const discOf = (state: State, id: number): Disc => ({ id, type: typeOf(state, id) })

export const onTable = (state: State): number => state.players.reduce((n, { stack }) => n + stack.length, 0)
export const flippedOf = (state: State): number => state.players.reduce((n, { up }) => n + up, 0)

/** The seats that hold the game up, in seat order */
function waitingSeats({ stage, players }: State): number[] {
  switch (stage.kind) {
    case "place":
      return players.flatMap((player, seat) => (!isOut(player) && player.stack.length === 0 ? [seat] : []))
    case "between":
    case "over":
      return []
    default:
      return [stage.seat]
  }
}

export const waitingFor = (state: State): string[] => waitingSeats(state).map((seat) => playerAt(seatsOf(state), seat))

/** Whose top disc a challenger may turn over: their own while one is face down, then anybody's */
export function flippable(state: State, challenger: number): number[] {
  const covered = state.players.flatMap(({ stack, up }, seat) => (stack.length > up ? [seat] : []))
  return covered.includes(challenger) ? [challenger] : covered
}

/** What a player may do now: the rules check an action against it and the view gives it to the board */
export function movesOf(state: State, seat: number): Moves | null {
  if (!waitingSeats(state).includes(seat)) return null
  const { stage } = state
  const player = state.players[seat]!
  const none: Moves = { place: false, bid: null, pass: false, flip: [], discard: false, starter: [] }
  const named = (seats: number[]) => seats.map((each) => state.players[each]!.id)
  switch (stage.kind) {
    case "place":
      return { ...none, place: true }
    case "turn":
      return { ...none, place: player.hand.length > 0, bid: { min: 1, max: onTable(state) } }
    case "bid":
      return { ...none, bid: { min: stage.bid + 1, max: onTable(state) }, pass: true }
    case "challenge":
      return { ...none, flip: named(flippable(state, seat)) }
    case "discard":
      return { ...none, discard: true }
    case "starter":
      return { ...none, starter: named(aliveSeats(state)) }
    default:
      return null
  }
}

/** How far the game has come: the nearest of its two ends, the last challenge to win or one player left */
export function progress(state: State): number {
  if (isOver(state)) return 100
  const lost = state.players.length * DISCS_EACH - state.players.reduce((n, player) => n + discsOf(player).length, 0)
  return 100 * Math.max(Math.max(...state.players.map(({ wins }) => wins)) / goalOf(state), lost / ((state.players.length - 1) * DISCS_EACH))
}
