# Hearts · Play Board Games Online

Hearts (Dame de pique), the traditional trick-avoiding game of the 52-card deck, served by `apps/web` at `/hearts` (not live: playable outside production only). Rules spec: `docs/games/hearts/rules.md`.

## Code conventions
- **All code is in English**, the game's vocabulary included. Player-facing texts live in the game's Sanity project only (project `hb6z3ilj`, Studio https://hearts.sanity.studio), seeded as code from `content/`.
- Game glossary (FR → EN): manche → `round` · pli → `trick` · main → `hand` · passe → `pass` (`passCards`) · cœurs ouverts → `heartsBroken` · grand chelem → shooting the moon (`moonShot`) · dame de pique → queen of spades (`spades-12`).

## Structure
- `packages/engine` — `@hearts/engine`: 3 to 6 players, the cards of the deck taken out so that every hand is even (3: 2♦; 5: 2♦ 2♠; 6: 2♦ 2♠ 3♦ 3♠), the pass of 3 cards (left, right, across at four, hold; left, right, hold otherwise), the 2♣ leads, no points on the first trick, hearts led once broken, the moon (option), the game ends after the round that takes a total to the target (option, 100 by default), the fewest points win.
- `src/` — the binding: `lib/catalog.ts` and `sanity/` read the faces, the back and the words from Sanity (`WORD_FIELDS` of `lib/words.ts`); `components/board/` the board on `@pbgo/table` (the pass: pick 3 cards, then press the player who receives them; a card picked, then the trick; or a card dragged onto the trick); `components/game/game.tsx` the HUD, the announcements and the history.
- `apps/studio` — the Studio: `game` (the back), `texts` (the words of the board in its Board tab), the 52 `card` documents.
- `content/` — the seed (`pnpm --filter @pbgo-game/hearts content:seed --art-dir <folder>`). The art: the faces are Byron Knoll's public-domain "Vector Playing Cards" (github.com/notpeter/Vector-Playing-Cards), each SVG rendered 500 px wide; the back is BdRGames' CC0 "Playing cards back side" (OpenGameArt), design 2 in red. Never draw a card for a game: only existing visuals. A copy of the 53 files is in the project files, `pipeline-assets/hearts/art/`.

## Commands
- `pnpm --filter @hearts/engine test` · `pnpm --filter @pbgo-game/hearts test` · `pnpm --filter @pbgo-game/hearts typecheck`
- `pnpm dev`, then http://localhost:3100/hearts/preview/play?players=4 (a made-up table with the real board and engine)
