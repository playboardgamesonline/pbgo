# Belote · Play Board Games Online

Belote, the French trick-taking game of the 32-card deck for 4 players in 2 teams, served by `apps/web` at `/belote` (not live: playable outside production only). Rules spec: `docs/games/belote/rules.md`.

## Code conventions
- **All code is in English**, the game's vocabulary included. Player-facing texts live in the game's Sanity project only (project `0zsi9yjo`, Studio https://belote.sanity.studio), seeded as code from `content/`.
- Game glossary (FR → EN): donne → `round` · pli → `trick` · atout → `trump` · preneur → `taker` · prendre / passer → `bid` (`take: true / false`) · carte retournée → `turned` · talon → `stock` · belote et rebelote → `belote` · dix de der → the last trick (`LAST_TRICK`) · capot → `CAPOT` · dedans → a contract lost (`made: false`).

## Structure
- `packages/engine` — `@belote/engine`: exactly 4 players, partners across (seats 0 and 2, 1 and 3); 5 cards each and one turned up; the bidding in 2 turns (take the turned card's suit or pass, then name another suit or pass; all pass twice: the next dealer deals again); the taker gets the turned card and 2 more, the others 3; the tricks by the rules of the French federation (follow, overtrump on a trump lead, trump when the partner is not winning, overtrump, else undertrump); 162 points a round (152 in the cards, 10 for the last trick), 252 for a capot, 20 for belote and rebelote (automatic, kept by the holder's team); the taker's team must score more than the other, else the other scores 162 and its belote; the game ends after the round that takes a team to the target (option, 1000 by default), the higher total wins. No announcements (tierce, carré…) in this version.
- `src/` — the binding: `lib/catalog.ts` and `sanity/` read the faces, the back and the words from Sanity (`WORD_FIELDS` of `lib/words.ts`); `components/board/` the board on `@pbgo/table` (the card turned up and the stock in the middle while the players bid; the window of the bid opens on the viewer's turn and the card turned up opens it again; a card picked, then the trick; or a card dragged onto the trick); `components/game/game.tsx` the HUD, the announcements (the contract, belote, rebelote, a new deal, the round scored) and the history.
- `apps/studio` — the Studio: `game` (the back), `texts` (the words of the board in its Board tab), the 32 `card` documents.
- `content/` — the seed (`pnpm --filter @pbgo-game/belote content:seed --art-dir <folder>`). The art is Hearts' (7 to the ace of each suit): Byron Knoll's public-domain "Vector Playing Cards" and BdRGames' CC0 back (OpenGameArt), design 2 in blue, in the project files, `pipeline-assets/hearts/art/`.

## Commands
- `pnpm --filter @belote/engine test` · `pnpm --filter @pbgo-game/belote test` · `pnpm --filter @pbgo-game/belote typecheck`
- `pnpm dev`, then http://localhost:3100/belote/preview/play?players=4 (a made-up table with the real board and engine)
