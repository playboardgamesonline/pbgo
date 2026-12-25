# Changing the kit

`@pbgo/engine-kit`, `@pbgo/core` and `@pbgo/table` are shared: an edit there reaches every live game with the next deployment, the tables being played included. This page is what to do before and after such an edit, and what catches a mistake.

## Before

- **Know who uses it.** `pnpm check:kit <name or file>` says which boards an edit of `@pbgo/table` changes ([Composing a board](05-composing-a-board.md)). For the engine kit, `grep` the name in `games/*/packages/engine/src`.
- **Give a new behaviour a name of its own.** An option whose default is what the kit does today changes no game; the games that want it ask for it, one at a time.
- **Never change what a stream draws.** An engine that draws one number more, or in another order, plays another game from the same seed: the states in progress stay valid, and the tests that replay a seed do not.
- **Never rename a stored field**, in the kit as in a game ([The tables in progress](../01-the-game/09-state.md#the-tables-in-progress)).

## After

| What could break | What says so |
| --- | --- |
| A rule of the contract, or a hidden card that a view gives away | `src/conformance.test.ts` of every game ([The conformance test](07-testing.md#the-conformance-test)) |
| A rule of a game | The tests and the simulation of its engine, `pnpm --filter @<slug>/engine test` |
| A table in progress | `packages/games/src/stored-states.test.ts` |
| A board that leaves the kit, or writes again what the kit has | `packages/games/src/boards.test.ts` |
| What a player sees | Nothing but a look: `/<slug>/preview/play` of a few of the boards that `check:kit` names, and `pnpm check:board <slug>` for a change of the seats, the hand or the camera |

On a pull request the tests run for the packages the change reaches and everything that depends on them, so an edit of the kit runs the tests of every game.

## The version

An edit of the kit moves the version of the engine and says what it brought, in the same pull request ([Versions](../07-versions.md)).

## Moving the games to a new piece

One game first, the one that asks the most of the piece, then the others. A piece that replaces code of the games is finished when no game holds the former code: two ways to do one thing are two places to correct.
