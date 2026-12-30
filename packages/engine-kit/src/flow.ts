import { type BreakTimerHolder, breakDeadline, isNextRound, startBreak } from "./break"
import type { Deadline, PlayerAction } from "./contract"
import { isSystemAction } from "./deadline"
import { EngineError } from "./errors"
import type { LogEntry, Step } from "./log"
import { closeStep } from "./step"

/**
 * The flow of a game played move by move: what every engine does around its own rules. An action comes in, is checked (the game is not over, the action is well formed, its player may move), is played on a private copy of the state, and the step closes
 * with what happened; an absent player is played for in the same way; and a round that ends starts the break before the next one, which the clock ends. A game gives its rules (`FlowRules`) and spreads what comes out in its definition:
 *
 * ```ts
 * export const FLOW = defineFlow<State, Action, MyEvent, Ctx>({ open, clientActions: CLIENT_ACTIONS, isOver, waitingFor, perform, autoPlay })
 * export const GAME: GameDefinition<State, Action, PlayerView, undefined, MyEvent> = { ...FLOW, id: "my-game", … }
 * ```
 */

/** An action as it was sent: its type is one of the game's and its player a name, and nothing else has been checked. Each rule reads the fields it needs and refuses what they hold. */
export type SentAction<Type extends string = string> = { type: Type; playerId: string; at?: number } & { readonly [field: string]: unknown }

/** What a step works on, for the flow: the copy of the state and what happened so far (`StepContext`) */
type Context<State, Event> = { s: State; events: LogEntry<Event>[] }

/** The types of the actions a player sends */
type ClientType<Action extends PlayerAction> = Action["type"]

/** The rounds of a game that has a break between them */
export type FlowRounds<State, Ctx> = {
  /** Where the clock of the break is kept (`break`), while the table is between two rounds: the state itself or its stage. Null while a round goes on. It is not asked once the game is over */
  between: (state: State) => BreakTimerHolder | null
  /** Starts the next round, when the clock of the break ends */
  next: (ctx: Ctx, at?: number) => void
  /** How long the board takes to show what the round gave, before the time to read it (`startBreak`): the same after every round, or worked out from the state when a round can give more to see than another */
  countSeconds: number | ((state: State) => number)
  /** How long the players have to read it then (default `ROUND_BREAK_SECONDS`): 0 for a game whose board shows the next round during the count, with nothing left to read */
  readSeconds?: number
  /** What a round that ended with no clock does at once (an action played with no time, as a test may). Left out, the game waits for the player who deals */
  withoutClock?: (ctx: Ctx) => void
}

export type FlowRules<State, Action extends PlayerAction, Event, Ctx extends Context<State, Event>> = {
  /** Opens a step: a private copy of the state, made with `openStep`, which is what saves its streams back at the end */
  open: (state: State) => Ctx
  clientActions: readonly ClientType<Action>[]
  isOver: (state: State) => boolean
  waitingFor: (state: State) => readonly string[]
  /**
   * Refuses, by throwing, a player who may not send this action now. Left out, only the players the game waits for may move (`NOT_YOUR_TURN`). A game where somebody may act out of turn, or that tells a player who is not at the table apart
   * (`seatAtTable`), says its own.
   */
  admit?: (state: State, action: SentAction<ClientType<Action>>) => void
  /** The rules: plays an action on the copy. It checks everything before it changes anything, and throws an `EngineError` for what it refuses */
  perform: (ctx: Ctx, action: SentAction<ClientType<Action>>) => void
  /** Plays the current step of a player the game waits for, who is away: legal, deterministic and complete (`GameDefinition.autoPlayFor`) */
  autoPlay: (ctx: Ctx, playerId: string, at?: number) => void
  rounds?: FlowRounds<State, Ctx>
  /** The other actions of the clock, by type: what each does. No player can send one */
  clockActions?: Readonly<Record<string, (ctx: Ctx, at?: number) => void>>
}

/** The hooks of a definition that the flow gives */
export type Flow<State, Action extends PlayerAction, Event> = {
  clientActions: readonly ClientType<Action>[]
  isOver: (state: State) => boolean
  waitingFor: (state: State) => readonly string[]
  step: (state: State, action: Action) => Step<State, Event>
  apply: (state: State, action: Action) => State
  autoPlayStep: (state: State, playerId: string, at?: number) => Step<State, Event>
  autoPlayFor: (state: State, playerId: string, at?: number) => State
  /** The end of the break between two rounds, and nothing else: a game with another clock says its own deadline and falls back on this one */
  nextDeadline: (state: State) => Deadline<Action> | null
}

/** The refusal of an action that the moment does not take: `INVALID_PHASE` */
export function refusal(what: string): EngineError {
  return new EngineError("INVALID_PHASE", `You cannot ${what} now`)
}

/** The seat of the player who sends an action, who must be at the table (`UNKNOWN_PLAYER`) */
export function seatAtTable(seats: readonly string[], playerId: string): number {
  const seat = seats.indexOf(playerId)
  if (seat < 0) throw new EngineError("UNKNOWN_PLAYER", "You are not at this table")
  return seat
}

export function defineFlow<State, Action extends PlayerAction, Event, Ctx extends Context<State, Event>>(rules: FlowRules<State, Action, Event, Ctx>): Flow<State, Action, Event> {
  const { open, clientActions, isOver, waitingFor, perform, autoPlay, rounds, clockActions = {} } = rules

  const admit =
    rules.admit ??
    ((state: State, { playerId }: SentAction) => {
      if (!waitingFor(state).includes(playerId)) throw new EngineError("NOT_YOUR_TURN", "It is not your move")
    })

  /** What came in as an action, once its shape is checked: whatever a client sends gets here */
  function sent(input: unknown): SentAction<ClientType<Action>> {
    const action = input as SentAction<ClientType<Action>> | null
    if (typeof action !== "object" || action === null || typeof action.playerId !== "string" || !clientActions.includes(action.type)) throw new EngineError("INVALID_ACTION", "Not an action")
    return action
  }

  /** What the clock plays when `input` is an action of the clock that this game has; undefined when it is not */
  function clockPlay(input: unknown): ((ctx: Ctx, at?: number) => void) | undefined {
    if (typeof input !== "object" || input === null || !isSystemAction(input as PlayerAction)) return undefined
    const action = input as PlayerAction
    if (rounds && isNextRound(action)) {
      return (ctx, at) => {
        if (!rounds.between(ctx.s)) throw refusal("start the next round")
        rounds.next(ctx, at)
      }
    }
    return Object.hasOwn(clockActions, action.type) ? clockActions[action.type] : undefined
  }

  /** A step that ended a round starts the clock of the break: the count the board plays, then the time to read it. A game that is over has none, and a break that runs already goes on */
  function rest(ctx: Ctx, at: number | undefined): void {
    if (!rounds || isOver(ctx.s)) return
    const holder = rounds.between(ctx.s)
    if (!holder || holder.break) return
    const timer = startBreak(at, typeof rounds.countSeconds === "function" ? rounds.countSeconds(ctx.s) : rounds.countSeconds, rounds.readSeconds)
    if (timer) holder.break = timer
    else rounds.withoutClock?.(ctx)
  }

  function step(state: State, input: Action): Step<State, Event> {
    if (isOver(state)) throw new EngineError("GAME_OVER", "The game is over")
    const at = typeof input === "object" && input !== null && typeof input.at === "number" ? input.at : undefined
    const play = clockPlay(input)
    const action = play ? null : sent(input)
    if (action) admit(state, action)
    const ctx = open(state)
    if (action) perform(ctx, action)
    else play!(ctx, at)
    rest(ctx, at)
    return closeStep(ctx)
  }

  function autoPlayStep(state: State, playerId: string, at?: number): Step<State, Event> {
    if (!waitingFor(state).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
    const ctx = open(state)
    autoPlay(ctx, playerId, at)
    rest(ctx, at)
    return closeStep(ctx)
  }

  return {
    clientActions,
    isOver,
    waitingFor,
    step,
    apply: (state, action) => step(state, action).state,
    autoPlayStep,
    autoPlayFor: (state, playerId, at) => autoPlayStep(state, playerId, at).state,
    nextDeadline: (state) => (rounds ? (breakDeadline(rounds.between(state)?.break) as Deadline<Action> | null) : null),
  }
}
