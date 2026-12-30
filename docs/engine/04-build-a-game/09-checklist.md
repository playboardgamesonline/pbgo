# Before you hand the engine over

One line per rule, each linking to the page that owns it. A line that is not true is a task.

## The engine

- It is pure: no I/O, no clock, no UI, and no dependency but `@pbgo/engine-kit` ([What an engine never does](../01-the-game/11-the-contract.md#what-an-engine-never-does)).
- The state holds ids and numbers only: no display data, no derived value, no log ([Lean state](../01-the-game/09-state.md#lean-state)).
- Everything random comes from the seed, and the stream is carried from one step to the next ([Determinism](../01-the-game/09-state.md#determinism), [Carrying a stream](../01-the-game/09-state.md#carrying-a-stream)).
- Every order comes from an array of the state ([Every order comes from an array](../01-the-game/09-state.md#every-order-comes-from-an-array)).
- `apply` never mutates its argument ([Nothing is mutated](../01-the-game/09-state.md#nothing-is-mutated)).
- A player's mistake is an `EngineError`, a bug a plain error ([Two kinds of errors](../01-the-game/05-actions.md#two-kinds-of-errors)).
- `clientActions` is typed against the `Action` union ([What clientActions controls](../01-the-game/05-actions.md#what-clientactions-controls)).
- The error codes are the shared ones and the game's own, in one list ([Errors](../01-the-game/05-actions.md#errors)).
- `setup` refuses a table it cannot play ([Starting a game](../01-the-game/01-how-a-game-runs.md#starting-a-game)).
- `goalFor` gives the length of the game at each speed of a table, the slow one being the rulebook's ([Speed](../01-the-game/07-parameters.md#speed)), and `takeBack` the moves that can be undone ([Taking a move back](../01-the-game/13-taking-a-move-back.md)). A game with no use for one says why in `GOES_WITHOUT`.
- The engine holds no text: its options and the lines of its score name keys, and their words are written in the game's Sanity ([The words of options and scores](../01-the-game/07-parameters.md#the-words-of-options-and-scores)).

## What players see and who the game waits for

- A view shows nothing hidden to any viewer, `null` included ([Hidden information](../01-the-game/10-views.md#hidden-information)).
- The view carries `results` once the game is over ([What core reads from a view](../01-the-game/10-views.md#what-core-reads-from-a-view), [Results](../01-the-game/06-victory.md#victory-and-results)).
- A game that counts points while it goes puts them in the view as `standings`, for the list of the players ([Keeping the score](../02-components/09-score.md#keeping-the-score)); one whose players share a score, all together or by team, puts it in `sharedScores` instead; one whose score is hidden leaves it out.
- `waitingFor` lists the players the game waits for, in seat order, and nothing hidden ([`waitingFor`](../01-the-game/03-turns.md#waitingfor)).
- `autoPlayFor` completes one waiting player's step, legal and deterministic, and throws `NOT_WAITING` for anybody else ([Playing for an absent player](../01-the-game/03-turns.md#playing-for-an-absent-player)).
- A simultaneous step is resolved in the action of the last answer ([Simultaneous steps](../01-the-game/03-turns.md#simultaneous-steps)).
- The debug commands exist for development ([Debug commands](../01-the-game/11-the-contract.md#debug-commands)).

## The tests

- Every layer has its file, and `pnpm --filter @<slug>/engine test` and `typecheck` pass ([Testing the engine](07-testing.md)).
- `take-back.test.ts` checks every move that can be undone against what its player had seen ([Testing the rule](../01-the-game/13-taking-a-move-back.md#testing-the-rule)).
- `src/takeover.test.ts` is adapted to the new engine ([Testing turns](07-testing.md#testing-turns)).
- `src/conformance.test.ts` passes, with the `secretsFor` of the game ([The conformance test](07-testing.md#the-conformance-test)).
- `pnpm check:game <slug> --stage engine --tests` exits 0 ([How far a game has got](01-steps.md#how-far-a-game-has-got)).

## The binding

- `GAME` is exported and the engine is a dependency of the binding ([Exporting `GAME`](06-wiring-it-in.md#exporting-game)).
- The game's own codes, and only those, are in `ERROR_CODES`, and `src/error-codes.test.ts` passes ([Error codes](06-wiring-it-in.md#error-codes)).
- The binding's `vitest.config.ts` includes `src/**/*.test.ts`, or its tests never run; and the Studio's `package.json` has the `test` script that runs `studio-forms.test.ts`.
- `pnpm check:game <slug> --stage binding` exits 0 ([How far a game has got](01-steps.md#how-far-a-game-has-got)).
- The game is registered and still not live ([`live` and `indexable`](06-wiring-it-in.md#live-and-indexable)).
- `pnpm test` and `pnpm typecheck` pass for the whole repo.
