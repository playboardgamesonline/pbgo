# Rami · Play Board Games Online

Rami, the French rummy of two decks and four jokers (the "Rami 51" of family evenings), served by `apps/web` at `/rami` (not live: playable outside production only). Rules spec: `docs/games/rami/rules.md`.

## Code conventions
- **All code is in English**, the game's vocabulary included. Player-facing texts live in the game's Sanity project only (project `eym06cb6`, Studio https://pbgo-rami.sanity.studio), seeded as code from `content/`.
- Game glossary (FR → EN): pioche → `stock` · défausse → `discard` · combinaison → `meld` · suite → run · brelan / carré → set · ouvrir (51 points) → open (`opened`, `OPENING`) · poser → `meld` · compléter → `layOff` · récupérer le joker → `joker: true` on `layOff` · finir → go out · manche → `round`.

## Structure
- `packages/engine` — `@rami/engine`: 2 to 6 players, 108 cards (`FULL_DECK`: card ids are unique per copy, `hearts-5-b`; `face` is the picture, shared by the two decks), 13 cards each, a turn = draw (stock or top of the discard pile) then meld, lay off and discard. Melds are read in `melds.ts` (`meldOf`, `extended`, `jokerFor`, `partitionMelds` for the board), the opening is 51 points laid at once, a joker of the table is taken back with the card it stands for, the discard pile becomes the stock once a round and the next empty stock ends the round with nobody out. Penalties: the cards left in hand (ace 11, faces 10, joker 20), 100 for a player who never opened; the game ends when a total reaches the option `target`, the lowest total wins. `autoplay.ts` plays an absent player greedily (its melds, its lay-offs, a discard outside its melds).
- `src/` — the binding: `lib/catalog.ts` and `sanity/` read the faces (the 52 `card` documents, the two jokers and the back of the `game` document) and the words (`WORD_FIELDS` of `lib/words.ts`); `components/board/` the board on `@pbgo/table`: the stock and the discard pile on the left, the melds in rows on their right (`meldLayout`), the hand on the screen; the viewer picks cards, then presses the lit area of the melds (3 cards or more), a meld (1 card) or the discard pile (1 card). `components/game/game.tsx` the HUD (round, cards left in the stock), the announcements (an opening, a player out, an empty stock) and the history.
- `apps/studio` — the Studio: `game` (back, two jokers, a mat), `card` (the 52 faces), `texts` (the words of the board in its Board tab).
- `content/` — the seed (`pnpm --filter @pbgo-game/rami content:seed --art-dir <folder>`): the faces are Byron Knoll's public-domain Vector Playing Cards, rendered 500 px wide, its two jokers are the deck's own, the back is BdRGames' CC0 "Playing cards back side" (OpenGameArt), design 2 in blue.

## Commands
- `pnpm --filter @rami/engine test` · `pnpm --filter @pbgo-game/rami test` · `pnpm --filter @pbgo-game/rami typecheck`
- `pnpm dev`, then http://localhost:3100/rami/preview/play?players=3 (`&scenario=opening` gives the first player an opening to lay)
