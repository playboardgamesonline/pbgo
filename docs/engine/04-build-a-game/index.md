# Build a game

A game is an engine package (the rules), a binding package (what hands the engine, the look and the board to the app), a board (the 3D scene, inside the binding) and a Studio with its content. The rules code is the engine lane's work; the binding, the board, the Studio and the content are the game lane's, with the skills `game-new` and `game-sanity-create` (`.claude/skills/README.md`). `pnpm new-game` creates the packages from `template/`, with the demo game "La Plus Haute" in place of the rules, and the Sanity project that goes with them.

The pages before these describe the pieces a game is made of; these say in which order to put them together.

## Pages

- [From the rules to a playable game](01-steps.md): the steps in order, each with the page that explains it.
- [The files of a game](02-files-of-a-game.md): the tree of `games/<slug>/`, its packages and what `pnpm new-game` copies.
- [Writing the engine](03-writing-the-engine.md): the files of an engine in the order to write them, and the rule each one keeps.
- [Before the board](04-before-the-board.md): the game looked at on a real table, the list of what lies on it, and the owner's yes before the scene is written.
- [Composing a board](05-composing-a-board.md): the files of a board, what the game supplies, lazy loading.
- [Wiring the engine into the app](06-wiring-it-in.md): the binding, `GAME`, the error codes, the data, the registry, `live` and `indexable`.
- [Testing the engine](07-testing.md): the layers of tests, each with the file to copy.
- [Tuning](08-tuning.md): the settings objects and the debug panel.
- [Before you hand the engine over](09-checklist.md): one line per rule, each linking to its page.
- [The moments of a game](10-moments.md): what a player sees, hears and feels at each moment of a game, and the kit piece that gives it.
- [What every game does](11-what-every-game-does.md): the look, the table, the interactions and the moments every game of the platform shares, the brief asked before a board, and the live game to model a new one on.
- [Changing the kit](12-changing-the-kit.md): what to check before and after an edit that reaches every game.
- [Examples](../05-examples/index.md): real engines to read beside these pages.
