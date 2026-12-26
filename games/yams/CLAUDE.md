# Yam's · Play Board Games Online

Yam's, the traditional game of 5 dice and a score sheet (the family of Yahtzee, a trademark of Hasbro, hence the French name), served by `apps/web` at `/yams` (not live: playable outside production only). Rules spec: `docs/games/yams/rules.md`.

## Code conventions
- **All code is in English**, the game's vocabulary included. Player-facing texts live in the game's Sanity project only (project `g3sxfvvg`, Studio https://yams.sanity.studio), seeded as code from `content/`.
- Game glossary (FR → EN): lancer → `roll` · garder → `keep` · case → box (`category`) · brelan → `threeKind` · carré → `fourKind` · full → `fullHouse` · petite / grande suite → `smallStraight` / `largeStraight` · Yam's → `yams` · prime des 63 → upper bonus.

## Structure
- `packages/engine` — `@yams/engine`: 1 to 8 players, 13 rounds, 3 rolls a turn (the dice not kept are rolled again), 13 boxes (`CATEGORIES`, scores in `scoring.ts`), the bonus of 35 at 63 in the upper part, the bonus Yam's of 100 (option, on), the highest total wins.
- `src/` — the binding: `lib/catalog.ts` and `sanity/` read the words from Sanity (`WORD_FIELDS` of `lib/words.ts`); `components/board/` the board on `@pbgo/table`: the kit's `Sheet` (a column for each player, the boxes the viewer can write in ringed on their turn with what each would score written faintly) and the kit's `Die` in a `DiceTray` (a press on the lit tray rolls, a press on a die keeps it, lifted); `components/game/game.tsx` the HUD, the announcements (a Yam's, the bonus, the last round) and the history.
- `apps/studio` — the Studio: `game` (a mat, optional) and `texts` (the words of the board in its Board tab). No picture is needed: the dice and the sheet are drawn by the table.
- `content/` — the seed (`pnpm --filter @pbgo-game/yams content:seed --art-dir <folder>`).

## Commands
- `pnpm --filter @yams/engine test` · `pnpm --filter @pbgo-game/yams test` · `pnpm --filter @pbgo-game/yams typecheck`
- `pnpm dev`, then http://localhost:3100/yams/preview/play?players=3 (a made-up table with the real board and engine)
