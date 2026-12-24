# Testing the engine

An engine is tested in layers, from one rule to a whole game with absent players. Each layer below names the file to copy. Tests sit next to the code (`*.test.ts`) and run with Vitest: `pnpm --filter @<slug>/engine test` for the engine, `pnpm --filter @pbgo-game/<slug> test` for the binding, and `pnpm test` runs every package.

## The layers

| Layer | What it checks | Model |
| --- | --- | --- |
| A file per part of the rules | Each rule on its own, with the page of the rulebook it comes from | Flip 7: `catalogue.test.ts`, `scoring.test.ts`, `setup.test.ts`, `deal.test.ts`, `turns.test.ts`, `cards.test.ts`, `rounds.test.ts` |
| The definition | The id, the bounds, the options, `clientActions` and the error codes in one list | Flip 7: `game.test.ts` |
| Whole games | Every table size played to the end at random by `simulate` of the kit, with the game's `problems` and its rules written again checked after every move, and once more on the server's clock for a game that has one ([Whole games](#whole-games)) | Odin, Skyjo, Flip 7: `simulation.test.ts` |
| Determinism | The same seed gives the same game, nothing calls `Math.random` once a seed is given, `autoPlayFor` gives the same state for the same state | Courtisans: `determinism.test.ts`; Flip 7: `setup.test.ts` |
| Views and hidden information | For every viewer, `null` and a stranger included, no hidden id anywhere in the JSON of a view | Flip 7: `view.test.ts`; Courtisans: `view.test.ts`; the template: `game.test.ts` |
| The order of keys | A state given back by `reorderKeys` plays, waits and views the same | Flip 7: `game.test.ts`, `simulation.test.ts`; the template: `game.test.ts` |
| No mutation | A step on a state frozen with `deepFreeze` throws if it writes to it, and a refusal leaves the state as it was | Flip 7: `turns.test.ts`, `simulation.test.ts` |
| Junk actions | Wrong types, missing fields and strangers are refused with a code of the game's list | Flip 7: `simulation.test.ts`, `turns.test.ts` |
| Absent players | `playFor` plays each player the game waits for and refuses anybody else with `NOT_WAITING`; a table of absent players ends | Flip 7: `autoplay.test.ts`, `simulation.test.ts`; Courtisans: `autoplay.test.ts` |
| The commands | Each debug command, and that a command that rigs the draw pile changes nothing outside its moment | Flip 7: `debug.test.ts` |
| The takeover in the binding | A whole game in which players never come back, with the real voting rules of core, on the rig of core (`takeoverRig`: the table, the clock, `jsonb`, the glue of the route and a player who plays to the end alone) | The template: `src/takeover.test.ts` |
| The whole contract in the binding | The contract of an engine, played the way the server plays it, with the checks of every step | The template: `src/conformance.test.ts` |
| The error vocabulary in the binding | Every code the engine throws is a shared one or one that `ERROR_CODES` lists, and the list holds the game's own only (`thrownErrorCodes(dir)` reads the codes from the sources of the engine: each with the files that throw it, and the calls whose code is not a string literal) | The template: `src/error-codes.test.ts` |

## Rules

- Check the invariants of the rules of the game after every move, not only at the end: `problems(state)` of Flip 7's `test-utils.ts` gives one sentence for each thing that does not hold, and `[]` for a sound state. The ones every game shares are in the [conformance test](#the-conformance-test).
- Rig a state by naming the cards, never their ids: a test does not know which id a card holds. `layout()` of `test-utils.ts` builds a table from card names.
- Vary both halves of a numeric seed in a test over seeds: the deal and the card ids use different bits of it (`seedOf` of `test-utils.ts`; [Random numbers](../01-the-game/09-state.md#random-numbers)).
- Write the expected score again in the test, from the names of the faces, and compare it with the engine's, as `simulation.test.ts` does for the booklet's scoring.
- Assert a refusal by its code. A thing that throws without one is a bug of the game, and `refusal()` rethrows it.
- Test absent players in the engine with `playFor`, and in the binding with `src/takeover.test.ts`, adapted to the new engine: it is `takeoverRig` of `@pbgo/core/server/takeover-rig` given the game, the players and a `humanMove`, the one part that knows the game, and the game's own assertions.

From `games/flip-7/packages/engine/src/test-utils.ts`:

```ts
export function refusal(run: () => unknown): string {
  try {
    run()
  } catch (error) {
    const code = (error as { code?: unknown }).code
    if (typeof code === "string") return code
    throw error
  }
  throw new Error("The action was accepted")
}
```

## The conformance test

`conformanceProblems(GAME, options)` of `@pbgo/engine-kit/testing` (the `options` are a `ConformanceOptions`) plays an engine the way the server does and returns, as sentences, the rules of [the contract](../01-the-game/11-the-contract.md) that it breaks; an engine that keeps them gets `[]`. It is a test of the binding, run by `src/conformance.test.ts`, which `pnpm new-game` copies into every game:

```ts
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })
  expect(problems).toEqual([])
}, 120_000)
```

| What it plays | What it checks |
| --- | --- |
| The definition | The bounds of a table, the action types, the options (defaults inside their range, constraints naming options that exist), the presets, that the server can play for an absent player, and that no option, preset or line of score carries words |
| `setup` | A table it cannot play (nobody, too few, too many, the same id twice, an empty id) is refused with `INVALID_PLAYERS`; a seed gives the same game |
| Whole games, played with `autoPlayFor` | The smallest and the largest table and a few sizes between, eight seeds each, then each option at the extremes of what it takes at the smallest and the largest table, with ids of different lengths so that the order of the keys of an object is not the seat order |
| Every step of them | The state is plain JSON and holds no nickname; `isOver` and `waitingFor` are sound (seated players, once each, in seat order, nobody once the game is over); every view works for each seat, a spectator and a stranger, is plain JSON, holds no nickname, shows no result before the end and the results at the end; when it carries `standings`, they hold each player once, in seat order, with a finite score, the same for every viewer; the step does not write to the state it was given (every state is frozen), gives the same state twice, plays the same once `jsonb` has reordered the keys, moves the game on, ends, and never calls `Math.random` or `Date.now` |
| `progress`, when the definition has one | A number from 0 to 100 at every state, the same once `jsonb` has reordered the keys |
| The log, for a game that says what happens | `step`, `autoPlayStep` and the optional `setupStep` come together; `autoPlayStep` plays what `autoPlayFor` plays and `setupStep` sets up what `setup` sets up; each says the same every time; the entries are a list of plain data, each with an event, addressed to players of the table, with a `masked` version only when `to` says who reads the whole, holding no nickname ([Events and the log](../01-the-game/12-events-and-the-log.md)) |
| The clock, for a game that has one | `begin` goes live at a time and is harmless to call again; every play is told the time; the deadline (`nextDeadline`) is plain JSON, a finite time and a system action that no client may send, the same once `jsonb` has reordered the keys, none once the game is over; its action is played now and then in place of the players, plays the same every time, changes the state, and the deadline after it is never earlier ([Timers](../02-components/20-timers.md#in-the-engine)) |
| The results | Each player once, a finite total, ranks that follow `ranks()` (1, 2, 2, 4), lines of score with a key, finite points and a place in `scoreLines`; winners who sit at the table, have rank 1 and are all the players of rank 1, or, for a table that plays together (`coop`), every player at rank 1 with the table's score and everybody among the winners when it won, nobody when it lost |
| Junk actions, at the start and a few steps in | An unknown type, a missing type, a missing or foreign `playerId`, and each action type with nothing or with nonsense in its fields are refused with an `EngineError` whose code is shared or in `ERROR_CODES`, or else are a move; never a plain error, never a write to the state |

- `errorCodes` is the binding's `ERROR_CODES`: a refusal with any other code than these and the shared ones is a problem. `data` is the `SetupData` of a game that takes one. `playerCounts`, `seeds`, `variantSeeds` and `maxSteps` size the run.
- `secretsFor(state, viewer)` lists what a viewer must never see (`null` is anybody outside the table): the ids of the cards in the other hands, for instance. A view whose JSON holds one of them is a leak (the opaque ids of the kit are numbers and are looked for as numbers, a word or an id of the game's own as a string), and so is a log whose lines for that viewer hold one (the entries of the step, as of the state it leaves). Leave out what is already public, such as a card played in an earlier round whose id is dealt again (the template does). Two of the hidden cards are also exchanged in the `ids` of the state, and the view must not change: a view that gives the value of a hidden card, or a count or a hint worked out from it, is a leak even without the id. Without `secretsFor`, hidden information is not checked: the suite cannot know what is hidden.
- `allowTexts` lets a game that has not yet moved the words of its options and score lines to its Sanity ([The words of options and scores](../01-the-game/07-parameters.md#the-words-of-options-and-scores)) pass in the meantime.
- Each sentence comes once with its count and two places (`3 players, default options, seed 31, step 12`), and the run replays from them: the same seed gives the same game.
- `deepFreeze`, `reorderKeys`, `deepEqual` and `jsonProblems` of the same entry are the helpers it uses, for the tests of a rule.
- The suite does not know the rules of the game, so it does not replace the tests of a rule or the simulation that recomputes a score from the booklet.

## Whole games

`simulate(GAME, options)` of `@pbgo/engine-kit/testing` plays a whole game at random, and is the driver of a game's `simulation.test.ts` (every game: Courtisans, Odin, Skyjo, Flip 7, Love Letter, dnup, Skull King, Time Bomb, Hanabi and Trio; a game whose players choose with what they know, as Hanabi's and Trio's do, mixes its choosers in `randomAction`). The game gives what only it knows: a state to start from, a legal action at random, and what to check after a move.

```ts
import { simulate } from "@pbgo/engine-kit/testing"

const run = simulate<State, Action, GameEvent>(GAME, {
  state: newState(4, seedOf(7)),
  seed: 7,
  label: "4 players, seed 7",
  away: 1 / 3,
  randomAction,
  onMove: (move) => checkMove(move),
})
expect(run.problems).toEqual([])
```

| Option | Role |
| --- | --- |
| `state` | The state the game starts from: `newState(n, seed)` of the game's `test-utils.ts`, or a rigged one |
| `seed` | The seed of the choices of the run, which is not the seed of the game |
| `randomAction(state, rng, playerId)` | A legal action for one of the players the game waits for, chosen with `rng`: the choices a table makes |
| `away` | The share of the moves played for the mover, as for a player who is away (0 by default; a third in the games' tests) |
| `clock` | `{ start, perMove }`: the time of the first move and how long each takes. With it every action carries its time and the clock plays the deadlines that are due; without it no action carries a time |
| `onMove(move)` | Called after every move with `before` (frozen), `action` (null for a play for an absent player), `by`, `how` (`action`, `playedFor` or `deadline`), `after`, `events` and `at`, the words that say where in the run the move is |
| `maxMoves`, `label` | The most moves before the run gives up (20 000), and the words at the head of `at` |

It gives back the last `state`, the count of `moves`, of those `playedFor` and of the `deadlines` played, whether the game is `over`, and `problems`: what is wrong whatever the game, in sentences.

| Checked by `simulate`, for every game | |
| --- | --- |
| No move writes into the state it is given | The state is frozen before each move: a write throws |
| A stored copy plays the same move | Each action is played again on `reorderKeys(before)` |
| `autoPlayStep` and `playFor` agree | On every play for an absent player |
| No move of the run is refused | An `EngineError` on an action of `randomAction`, a play for an absent player or a deadline is a problem, and the run stops there |
| The game goes on and ends | It waits for somebody or for the clock until it is over, within `maxMoves` |

- What the rules say is the game's to check, in `onMove`: its `problems(state)`, and the move against the rulebook written again in the test, from the names of the cards.
- A game with a clock is simulated twice: without `clock`, as its unit tests play it, and with one, so that its timed steps and the break between two rounds are played to the end by the clock ([Timers](../02-components/20-timers.md)).
- A simulation says what it met as well as what it broke: a tally of the cases the rules have, each expected at least once over the games played, so that a rule no game reached is seen.

## Testing turns

- `playFor` plays for a waiting player and throws `NOT_WAITING` for anybody else, and for the same player once their step is done.
- `playOn` plays whole games: loop it over seeds and table sizes and check what must hold at the end.
- Assert `waitingFor` at each phase, and in seat order for a state whose keys `jsonb` gave back in another order.
- For the binding, `template/src/takeover.test.ts` plays a whole game in which players never come back, with the real `castVotes`, `presentPlayers` and `isStalled` of core; only its `humanMove` knows the game, so adapt it to the new engine (`pnpm --filter @pbgo-game/<slug> test`).
- For the server, `server/takeover.test.ts` tests the voting rules and `server/game-events.test.ts` the routes against an in-memory table.

From `template/packages/engine/src/demo/game.test.ts`:

```ts
const played = playFor(demo, e, "j1")
expect(() => playFor(demo, played, "j1")).toThrow(expect.objectContaining({ code: "NOT_WAITING" }))
```

- `playUntil(game, state, stop)` plays for the player the game waits for until `stop(state, plays)` is true (the end of a round, the turn of a seat), the game is over, nobody is waited for or `maxSteps` plays were made; `playOn` is the same with no condition.

## Where the patterns are shown

- The seed and the `Math.random` spy: [Determinism](../01-the-game/09-state.md#determinism).
- The order of keys: [Every order comes from an array](../01-the-game/09-state.md#every-order-comes-from-an-array).
- Freezing a state: [Nothing is mutated](../01-the-game/09-state.md#nothing-is-mutated).
- A view that hides a hand: [Hidden information](../01-the-game/10-views.md#hidden-information).
- `playFor`, `playOn` and the takeover test: [Testing turns](#testing-turns) above, and the helpers in [Turns](../01-the-game/03-turns.md).
