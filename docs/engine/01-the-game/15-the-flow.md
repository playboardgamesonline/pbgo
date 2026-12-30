# The flow of a move

Every engine does the same things around its own rules: an action comes in, is checked, is played on a private copy of the state, and the step closes with what happened; an absent player is played for the same way; a round that ends starts the break before the next one. `defineFlow` of `@pbgo/engine-kit` (`packages/engine-kit/src/flow.ts`) does all of that, and a game gives it its rules.

## What a game gives

A game's `flow.ts` declares one flow, and `game.ts` spreads it in the definition. From `games/skyjo/packages/engine/src/flow.ts`:

```ts
export const FLOW = defineFlow<State, Action, SkyjoEvent, Ctx>({
  open,
  clientActions: CLIENT_ACTIONS,
  isOver,
  waitingFor,
  perform,
  autoPlay,
  rounds: {
    between: (s) => (s.stage.kind === "between" ? s.stage : null),
    next: (ctx) => startRound(ctx),
    countSeconds: COUNT_SECONDS,
  },
})
```

| Field | Required | What it is |
| --- | --- | --- |
| `open` | yes | `(state) => ctx`: opens a step, with `openStep` of the kit, which is what saves the streams back when the step closes ([Carrying a stream](09-state.md#carrying-a-stream)) |
| `clientActions`, `isOver`, `waitingFor` | yes | The members of the definition of the same names ([The contract](11-the-contract.md#the-fields)) |
| `perform` | yes | `(ctx, action) => void`: the rules. It checks everything before it changes anything and throws an `EngineError` for what it refuses |
| `autoPlay` | yes | `(ctx, playerId, at?) => void`: plays the current step of a player the game waits for ([Playing for an absent player](03-turns.md#playing-for-an-absent-player)) |
| `admit` | no | `(state, action) => void`: refuses, by throwing, a player who may not send this action now. Left out, only the players the game waits for may move (`NOT_YOUR_TURN`) |
| `rounds` | no | The break between two rounds: `between` says where its clock is kept while the table is between two rounds (null while a round goes on), `next` starts the next round, `countSeconds` is how long the board takes to show the count (a number, or `(state) => number` when a round can give more to see than another), `readSeconds` is the time to read it (6 s when left out, 0 for a board that shows the next round by itself), and `withoutClock` is what a round that ended with no time does at once |
| `clockActions` | no | The other actions of the clock, by type: what each does ([Timers](../02-components/20-timers.md#in-the-engine)) |

## What the flow gives

`defineFlow` returns `step`, `apply`, `autoPlayStep`, `autoPlayFor`, `nextDeadline`, `waitingFor`, `isOver` and `clientActions`: the members of a `GameDefinition` that say how a move is played.

- `nextDeadline` is the end of the break, and null for a game with none. A game with another clock gives its own and falls back on `FLOW.nextDeadline`.
- A game that needs `step` or `autoPlayFor` elsewhere (its debug commands, its tests) takes them from the flow.

## The order of the checks

1. The game is not over: `GAME_OVER` for any action.
2. An action of the clock (its type is one of the game's and its player is `SYSTEM_PLAYER`) is played, and nothing below is asked of it. A player who sends its type is refused in step 3.
3. The action is well formed: an object whose `type` is one of `clientActions` and whose `playerId` is a text, else `INVALID_ACTION`.
4. Its player may send it: `admit`.
5. The rule itself, in `perform`.

`perform` receives a `SentAction`: `type` and `playerId` are checked, and every other field is `unknown` until the rule that reads it has checked it. `cleanNumber`, `cleanChoice` and `cleanText` do so for a number, an option and a text ([Bets and choices](../02-components/12-bets-and-choices.md)).

## Who may move

| The game | `admit` |
| --- | --- |
| One player at a time, or several who each owe an answer | Left out |
| Somebody may act out of turn (a hand put in order in Hanabi) | `() => {}`, and `perform` asks who the player is, with `seatAtTable(seats, playerId)`, which refuses a stranger with `UNKNOWN_PLAYER` |
| A window where anybody may react | Its own checks, as `admit` of Exploding Kittens |

`refusal("deal")` gives the `INVALID_PHASE` error of an action that the moment does not take.
