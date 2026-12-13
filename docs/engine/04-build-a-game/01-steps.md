# From the rules to a playable game

The engineering path of a new game, in the order it is walked. Each step links to the page that explains it and names the skill that does the job (`.claude/skills/README.md`, "A game from A to Z"); `pnpm check:game <slug>` says how far a game has got, and with `--stage` it is the gate before the next step ([How far a game has got](#how-far-a-game-has-got)).

1. **Read the rulebook and write the plan** (skill `engine-rules`, step 2) in the game's `CLAUDE.md`: the rules the engine codes, the cases the rulebook leaves open, what each player may see ([Hidden information](../01-the-game/10-views.md#hidden-information)) and the glossary of the game's words with the English names the code gives them.
2. **Create the game** with the skill `game-new` (`pnpm new-game <slug>` for the code, `pnpm go-live <slug>` for the Sanity project and its Studio, `pnpm game-rules` for the rulebook PDFs, `pnpm setup-env` for the environment) or `pnpm new-game <slug>` alone (the code). Both register it as not live: [The files of a game](02-files-of-a-game.md), [The registry](06-wiring-it-in.md#the-registry).
3. **Write the engine and its tests** (skill `engine-rules`) in `games/<slug>/packages/engine/src`, in place of the demo game: [Writing the engine](03-writing-the-engine.md), [Testing the engine](07-testing.md).
4. **Hand the engine to the app** (skill `engine-board`): export `GAME` from the binding and list the engine's error codes: [Wiring the engine into the app](06-wiring-it-in.md).
5. **Look at a real table** (skill `engine-board`): the photos of the game being played, the list of what lies on the table, a sketch, and the owner's yes: [Before the board](04-before-the-board.md).
6. **Draw the board** (skill `engine-board`) with the tools of `@pbgo/table`: [Components](../02-components/index.md), [Composing a board](05-composing-a-board.md). Adapt `src/takeover.test.ts` to the new engine, and check the board in a real browser with `pnpm check:board <slug>` (it reads the game's `check-board.config.mjs`; `docs/scripts.md`). A card with a power tells it above the hand: its `effect` in Sanity goes to the `hint` of its card ([Card hints](../02-components/35-card-hints.md)).
7. **Fill the content in Sanity**: the fields of the Studio, the seed (`docs/content-pipeline.md`) and the rulebook links are the skills' work (`game-sanity-create`, which `game-new` leads into; `pnpm game-rules` for a rulebook added later).
8. **Go live** (skill `game-go-live`): `pnpm go-live <slug>` is the Sanity side only and `game-new` already ran it; `live` and `indexable` stay false until they are set in `GAMES` ([`live` and `indexable`](06-wiring-it-in.md#live-and-indexable)).

When the engine is done, [Before you hand the engine over](09-checklist.md) lists what to check.

## How far a game has got

`pnpm check:game <slug>` reads the repo and reports six stages. Each check is `ok`, `warn` (look at it) or `fail`; with `--stage <stage>` the command exits 1 while a check up to that stage fails, so it is the gate between two steps, and `pnpm check:game --all` shows every game of the registry and what stops it.

| Stage | What it checks | The skill that does it |
| --- | --- | --- |
| `scaffold` | The game is in the registry with a Sanity project, and its packages and notes are there | `game-new` |
| `engine` | The engine is the game's own and exports `GAME`, calls no clock, I/O or UI, is up to date with the contract (`standings` in the view, `progress`, no word of its own, the contract suite run), and has the layers of tests | `engine-rules` |
| `binding` | The binding exports `GAME`, has its three tests (conformance, takeover, error codes), and its `vitest.config.ts` runs them | `engine-board` |
| `board` | There is a board, three.js is only in its folder and `src/ui.tsx` loads it lazily; a card whose Studio form has an `effect` tells it through a `hint`; hex colours are counted, and the game's `check-board.config.mjs` (what `pnpm check:board` presses and rigs) is looked for | `engine-board` |
| `content` | The Studio has its guard of forms, the content is seeded as code, `CLAUDE.md` holds the plan | `game-sanity-create`, `game-go-live` |
| `live` | `live` and `indexable` are both set | `game-go-live` |

What a machine cannot see, the words of the rules, the look, a table played with two seats, a translation, is in the skills.

## What the commands create

| Command | What it creates |
| --- | --- |
| `pnpm new-game <slug> [--name "<Game Name>"]` | `games/<slug>` from `template/`, registered in `packages/games`, not live |
| `pnpm go-live <slug> [--new-project]` | The game's Sanity project, its public dataset and CORS, a write token in `apps/web/.env.local`, the deployed Studio and the project id in the registry; it can be run again. It asks Sanity about an id that is already in the registry and stops on one that is no project of the login (nothing is made): `--new-project` then makes the project anew and writes its id over the old one |
| `pnpm game-rules <slug> --rules [<lang>=]<file.pdf>` | The rulebook PDFs in the draft of the game's settings |
| `pnpm setup-env` | The pending Supabase migrations, `apps/web/.env.local` and the Vercel variables |

## Rules

- The skill `game-new` checks first (`pnpm setup-env --check`), lists what leaves the machine (a Sanity project, Supabase migrations, Vercel variables) and asks before it runs `go-live` and `setup-env`. They are hard to undo, so they wait for a yes.
- A slug is lowercase words joined by dashes and is not a route of the app: `RESERVED_SLUGS` of `packages/games/src/slug.ts`, kept by `slug.test.ts`.
- Nothing is published from code: the seed writes drafts and the content is published in the Studio.
