# dnup · Play Board Games Online

dnup, served by `apps/web` at `/dnup` (not live: playable outside production only, once its board exists). 2 to 5 players, the 2026 edition (Asmodee), with its own rules for two players. The rules spec is `docs/games/dnup/rules.md`; the engine is written from it (GAM-129), and the plan it follows, with the owner's answers, is "Engine" below. Created from `template/` by `pnpm new-game`; the demo engine is gone, the demo board waits for the board step (see Status).

## Status
- Rules spec: `docs/games/dnup/rules.md`, validated 2026-11-29 with its six readings (the 40 cards of the owner's card sheet, the deal with each card either way up at random, where a set goes at two players, the set of the first player out of cards, what a new round keeps, the places after the winner)
- Content: the Studio's `card` list and the seed's 36 cards (GAM-125), and the owner's art placed as drafts (`game-assets`). The keys and the copies are the engine's catalogue as they are (see Content)
- Engine (GAM-129, `engine-rules`): planned below and written in the slices below, one commit each on the branch `gam-123-dnup-folder` (one pull request for the game, #346). The owner's standing answers took every default of the batch of questions (see "The questions and the defaults taken"), and gave the go for the plan and the slices
- Binding and board: the next step (`engine-board`). The engine's skeleton (slice 3) moves the binding to the new engine so that the repo's gates stay green: the binding exports `GAME`, lists the engine's own codes in `ERROR_CODES` and runs its three tests against it (the contract suite, the takeover, the codes), and `src/ui.tsx` exports `Logo` alone, as `engine-board` expects before a board exists (a table started outside production never loads). The template's demo board and its screen (`src/components/board`, `src/components/game`) stay, untouched, for the board step to start from: they are typed against the demo's engine, which goes, so the binding's `tsconfig.json` leaves the two folders out (`exclude`) until the board replaces them (a file that `src/ui.tsx` imports again is checked again at once)

## Structure
- `package.json` — `@pbgo-game/dnup`, the binding package that `@pbgo/games` loads on demand
  - `src/index.ts` — shared by the server and the client: the engine (`GAME`), the site constants (`src/lib/site.ts`: `SLUG`, name, keywords, author, contact, `ERROR_CODES`, the engine's own refusals), and the template's default look (`DEFAULT_SKIN`, `SETTINGS_DEFAULTS`, `UI_THEME`, `SOUNDS`), which the board step replaces
  - `src/ui.tsx` — `Logo` alone until the board exists · `src/runtime.tsx` — client runtime (styles, `BindingProvider`) · `src/server.ts` — server side, no loader yet
  - `src/conformance.test.ts` (the contract of an engine, played the way the server plays it, with `secretsFor` the cards in the other hands) · `src/takeover.test.ts` (absent players, and the votes to play for them, on the rig of core) · `src/error-codes.test.ts` (the codes the engine refuses with, against `ERROR_CODES`)
  - `src/components/board`, `src/components/game` — the template's demo board and its screen, not wired (see Status)
- `packages/engine` — `@dnup/engine`, the engine (pure TypeScript on the engine-kit helpers, Vitest), written in the slices of "Engine": `types.ts`, `catalogue.ts`, `options.ts`, `machine.ts`, `round.ts`, `actions.ts`, `moves.ts`, `setup.ts`, `results.ts`, `view.ts`, `autoplay.ts`, `debug.ts`, `game.ts`, `index.ts` and a test file for each part (`test-utils.ts` rigs a table from the values of the cards). `pnpm --filter @dnup/engine test` and `typecheck`
- `apps/studio` — `dnup-studio`, Sanity Studio of the project `mw8i8v45` (https://dnup.sanity.studio), built with `createStudioConfig` of `@pbgo/studio-kit` (shared singletons `settings`, `interface`, `audio`, `texts`, no rules document). Its own document types (`card`, the `game` pictures in tabs) are in `schemaTypes/`, the lists they share with the seed (the 36 keys of the cards with their titles, `faceOf` that reads a key, the four actions) in `schemaTypes/constants.ts`. The forms follow the rules of the skill `game-sanity-create`, kept for the whole Studio by `studio-forms.test.ts` (`pnpm --filter dnup-studio test`)
- `content/` — the Sanity content as versioned code (the game's data and config) and the seed script, run by the shared `@pbgo/content-kit` (see Content); `content/parity/engine.test.ts`, with its own `tsconfig.json`, holds the Studio and the seed equal to the engine's catalogue; `vitest.config.ts` runs the tests of `content` and of `src`

## Content (Sanity)
38 documents, written as drafts (GAM-125): the owner publishes them in the Studio.
- 36 `card` documents, `card-2-4` to `card-3-10-d5`: one for each different card of the 40, in the order of the owner's card sheet (the rules spec, Components). The fields, in the order of the Studio form: the English game key (`key`, a dropdown of the 36 keys, listed as the sheet draws the card: `3/4 · 4 dots`, `1/5 ★`), its place in the sheet (`order`, read-only, which sorts the list), the copies (`quantity`: 2 for 2/4, 2/5, 1/6 and 1/7, 1 for every other card) and last the visual (`image`). The key is the card: its two values as the sheet draws them, the top one first, then `d2`, `d4` or `d5` for its setup symbol of 2, 4 or 5 dots, or `star` for the ★ (`2-4`, `3-4-d4`, `7-6-d5`, `1-5-star`); `faceOf(key)` reads it back. Append only, never rename: the engine is to use the same keys
- A card has no name (it is named by its values, so nothing is translated), no Effect or Rule field and no field of its own for its values, its setup symbol or its star: the key says them, and what they do is the engine's. No category: the setup symbols are not named on the table, and nothing else groups the cards
- `game`, pictures only, in three tabs: Board (the optional mat), Card backs (the back every card shares), Actions (the pictograms of the four actions of a turn, A play a set, B add 1 card to a set, C take a set, D rotate the hand: `actionPlay`, `actionAdd`, `actionTake`, `actionRotate`). `settings`, the credits only: a game by Kei Kajino, publisher Asmodee and www.asmodee.com, as the four rulebooks print them (p. 2); the draft that `pnpm game-rules` made, with the four rulebooks, only got its gaps filled. No illustrator line (`settings` has no field for one; the rulebooks name Gilles-Romain Fonteny) and no description (go-live)
- No list for the 5 Player Aid cards and the 16 letter tokens: the engine counts the tokens and the Play Areas of two players are places of the table, and the owner's folders hold no picture of either; the board step adds a picture field if it draws one. Nothing in `texts` or `audio` yet: the words of the board (the names of the actions, the letter tokens, the Play Areas…) come with the board, from the four rulebooks (English, French, Spanish, German), each a later pass of `game-sanity-create`

| Setup symbol | Cards (two copies of the four marked ×2) | Cards in all |
| --- | --- | --- |
| none | 2/4 ×2, 3/4, 1/5 ★, 2/5 ×2, 3/5, 1/6 ×2, 2/6, 3/6, 4/6, 1/7 ×2, 3/7, 4/7, 5/7, 7/6, 1/8, 3/8, 4/8, 5/8, 1/9, 2/9, 3/9, 2/10 | 26 |
| 2 dots (`d2`) | 4/5, 3/6, 2/8, 1/10 | 4 |
| 4 dots (`d4`) | 3/4, 3/5, 2/6, 2/7, 1/8, 1/9 | 6 |
| 5 dots (`d5`) | 7/6, 5/8, 4/9, 3/10 | 4 |

- `pnpm --filter @pbgo-game/dnup content:seed --dry-run` shows what would change, `--apply` writes the drafts. Nothing is published from code. The token is `SANITY_API_WRITE_TOKEN_DNUP`. `pnpm --filter @pbgo-game/dnup test` and `typecheck` cover `content/` (no network, nothing written): `content/data/data.test.ts` holds the 36 cards to the rows of the rules spec, the 40 copies, the 26, 30, 36 and 40 cards of two to five players and the owner's file names
- To do with the engine: a `content/parity/engine.test.ts` (Flip 7's is the model) that holds the keys and the quantities equal to the engine's catalogue, and the `typecheck` script of `package.json` gains `tsc --noEmit -p content/parity`

## Pictures
The owner's art is in `~/Companies/PBGO/_ASSETS/catalog/games/dnup/` and goes in with the seed's 44 slots at the next step (`game-assets`; the slots and their file names are in `docs/content-pipeline.md`, "dnup slots"). The names of the owner's files fill their slots as they are: `cards/` (`CARD_2_4.svg` to `CARD_3_10_D5.svg`, the 36 faces, and `CARD_BACK.svg`), `icons/` (`ICON_ACTION_A.svg` to `ICON_ACTION_D.svg`, the four pictograms, and `ICON_01.svg`, the favicon of dnup.game, the shared `settings.favicon`) and `brand/` (`LOGO_DNUP_1080.png`, the shared `settings.logo`).
- A face is an SVG that holds a picture of 192 by 296, the size of a card on the sheet, drawn as the sheet draws the card: its top value in a tab at the top left with the small reminder of the bottom value under it, the same two the other way up at the bottom right, both values drawn large across the middle, and the dots of its setup symbol on both long sides. The values are printed, so the board draws none: it turns a face 180° when the bottom value is the active one. The back is one picture for every card
- Not in this Studio: the box, the cover and the backgrounds (the catalog entry's pictures), the card sheet `visuals/DN_cards.webp` (the list of the cards, read for the spec) and the icon sheet `visuals/dn_icons.png` (the four pictograms in one picture: the single files are in `icons/`)


## Glossary (rulebook → code; the French of the publisher's French rulebook in brackets)
card (carte) → a card, an opaque id in the state, its face a key of `CARDS` (`2-4`, `3-4-d4`, `1-5-star`) · the two numbers of a card as the sheet draws them → `top`, `bottom` · active value (valeur active), the number at the top as the card is held → `value` (`activeValue`) · inactive value (valeur inactive), reminder of the inactive value (rappel de la valeur inactive) → the other number · a card held the other way up from the sheet, its bottom number active → `turned` · rotate (retourner), 180 degrees → `turned` flips · setup symbol (symbole de mise en place), 2, 4 or 5 dots → `setup`: `d2`, `d4`, `d5`, or `none` · the ★ symbol → `star` · set (série) → a set, the cards in front of a player, in the order they came · value of a set (valeur) → `value` · size (taille) → its number of cards · play area (zone), at two players → `area`: 0 for Play Area 1, 1 for Play Area 2; one area, 0, at three to five players · conflict, beat (a set of the same size and a higher value) → `rivalOf`, the event `beaten` · discard (défausser), the common discard pile face down → `discard` · action A play (jouer) → `play` · B add (ajouter) → `add` · C take (prendre) → `take` · D rotate (retourner) → `rotate` · golden rule (règle d'or): cards from the table into a hand are rotated → `intoHand` · opponent (adversaire) → the `target` of B and C · the players who play the last cards from their hand, first and second → `finishers`, the event `finish` · letter token (jeton Lettre) → `won`, by seat: the letter tokens at three to five players, the rounds won at two · round (manche) → `round` · deal the next round → `deal` · the player who holds the star card begins → the `first` of the event `round` · one set of turns (1 tour de table) → how long the set of the first player out of cards stays · Player Aid card (carte Aide de jeu) → none in the state: at two players its two cards mark the areas, a picture of the board

## Engine (GAM-129)
Written from the validated spec in `packages/engine/src`, with the files and the order of `docs/engine/04-build-a-game/03-writing-the-engine.md`. Love Letter's engine is the model for a game of rounds and turns with private entries in the log, Flip 7's for the tests. Time: none. Options: none. Aids: none. 2 to 5 players.

### The questions and the defaults taken
The batch of `engine-rules` (step 2). The owner's standing answers, relayed by the orchestrator on 2026-11-30: take the recommended defaults, grounded in the validated spec, and go on to the slices; the two-player game is part of the base game.
1. **Which rules.** The 2026 edition (Asmodee): the rulebook of two pages, the owner's English copy, read with the French, Spanish and German rulebooks of the same edition (the words of the seed come from them). The base game for 2 to 5 players with its own rules for two (two Play Areas each, two turns in a row, rounds won instead of letter tokens). The rulebook names no variant and no expansion: none is coded and no room is kept for one. **Default taken.**
2. **The table.** 2 to 5 seats, the rulebook's. **Default taken.**
3. **Who sees what.** Only what players see at a real table (see "Who sees what"). **Default taken.**
4. **Who is waited for.** One player at a time: the player of the turn (at two players a turn is for one Play Area, two turns in a row), between two rounds the winner of the round, who deals, nobody once the game is over. Nothing is simultaneous. **Default taken.**
5. **Time.** No clock. **Default taken.**
6. **The end.** At three to five players the first to hold 4 letter tokens wins at once, in the middle of a round if need be; at two players the first to win 2 rounds. Every other player loses (see readings 6). No draw, no table that plays together. **Default taken.**
7. **Where the rulebook is silent.** The six readings validated with the spec, and three more (7 to 9 below), each with the reading taken. **Defaults taken, to validate.**
8. **Options and aids.** None: the tokens and the rounds that win are the rules', and no aid (a hint of what can be played) until the game is playable and the owner asks. **Default taken.**

### Rules as coded (rulebook pages: p. 1 is the front of the sheet, p. 2 its back)
- **The box** (p. 1, the owner's card sheet): 40 cards, 36 faces, each with two numbers from 1 to 10 and a setup symbol (none, 2, 4 or 5 dots) or the star of the 1/5. Copies: 2/4, 2/5, 1/6 and 1/7 twice, every other card once. The keys are the Studio's 36, as they are, append only, in the order of the sheet
- **The cards of a table** (pp. 1–2): five players use the 40; four take out the cards with 5 dots (36); three those with 4 or 5 dots (30); two those with 2, 4 or 5 dots (26). They stay out for the whole game
- **A round** (pp. 1–2): the cards of the table are shuffled and all dealt, 13, 10, 9 or 8 to each player, each card either way up at random (reading 2); a player keeps each card the way up it came. The player who holds the 1/5 with the star begins (p. 1); at two players with one turn only, for their Play Area 2 (p. 2). Then clockwise
- **A turn** (p. 1): 1, the set in front of the player (played on their previous turn) goes to the discard, face down (reading 7: the engine does it as the turn comes to them); 2, exactly one of four actions, chosen freely: A play a set in front of oneself, B add 1 card to a set in front of an opponent, C take a set in front of an opponent, D rotate every card of one's hand. A player who holds cards can always rotate, so a turn always has an action. Then the player on the left
- **Cards** (pp. 1–2): the number at the top as a card is held is its value; a card never turns in a hand but by D and the golden rule, and turning it swaps its two numbers. The setup symbol only says whether the card is in the game; the star only who begins
- **A set** (p. 1): one or more cards of one active value; its value is that value, its size its number of cards. It lies face up, each card the way up it was held
- **Sets of the same size** (pp. 1–2): the table never holds two sets of one size. A set that would have the size of another set on the table must have a strictly higher value (the FAQ: an equal value is not enough), and the other set leaves the table: back into its owner's hand, each card rotated, or to the discard when its owner has played their last cards (p. 2). A set of a size that no other set has can always be played, whatever its value (p. 1, the example of a 1-card set of 7 and a 3-card set of 6)
- **The golden rule** (p. 1): cards that go from the table into a hand are rotated 180 degrees: a set taken (C) and a set sent back by a higher one
- **A, play a set** (p. 1): from the hand, in front of oneself, under the rule of sets of the same size; not every card of the value needs to be played. At two players it goes to the Play Area of the turn (reading 3)
- **B, add 1 card** (p. 2): exactly one card, whose active value is the value of a set in front of an opponent; the grown set follows the rule of sets of the same size (example: a 3 added to a 1-card set of 3 against a 2-card set of 5 is refused; a 5 added to a 1-card set of 5 sends a 2-card set of 3 back, and its two cards become a 4 and a 6). The card belongs to that set from then on
- **C, take a set** (p. 2): a set in front of an opponent into one's hand, each card rotated (example: three 2s become a 5, a 7 and a 9)
- **D, rotate the hand** (p. 2): every card of the hand, active and inactive values swapped
- **The discard pile** (p. 1): one pile for all, face down; nothing brings a card back during the round
- **Out of cards, three to five players** (p. 2): a player who plays the last cards from their hand (A or B, the two actions that play cards; the hand is judged once the action is done) takes no more turns in the round. The first wins 2 letter tokens; their last set stays in front of them for one set of turns, a set like any other until then (reading 4), and is discarded when their turn would have come, the turn going on to the next player. The second wins 1 letter token and the round ends at once
- **Two players** (p. 2): the cards with 2, 4 or 5 dots are out; each player has two Play Areas with one set at most in each; a player takes two turns in a row, the first for Play Area 1 and the second for Play Area 2, each discarding the set of its area then taking one action; the star holder begins with one turn only, for Play Area 2. A player's two sets follow the rule of sets of the same size between themselves too: a set a player plays or grows sends back their own lower set of the same size. B and C reach only the other player's sets. A player who plays the last cards from their hand wins the round at once, but not when their action sent their own set back into their hand (the FAQ)
- **The end** (p. 2): three to five players, the first to hold 4 letter tokens or more wins at once, in the middle of a round if need be (the tokens of a round come one player at a time, so two players never reach 4 together); two players, the first to win 2 rounds. Otherwise a new round is dealt (reading 5). The 16 letter tokens of the box are a supply: the engine counts tokens with no limit (they can run short only at the award that wins the game, and a player who reaches 4 wins whatever is left)

### What the rulebook leaves open
Validated with the spec (2026-11-29), coded as read:
1. The 40 cards are those of the owner's card sheet, as the components of the spec list them
2. Every card of the table is dealt, each either way up at random, and its player cannot choose
3. At two players a set played with A goes to the Play Area of the turn, and stays until its player's next turn for that area
4. The set of the first player out of cards is a set in front of an opponent like any other until it is discarded: a higher set that beats it discards it, a card can be added to it (B), it can be taken (C), its cards rotated. It is discarded when the turn would come to its player, and the turn goes on to the next player
5. A new round keeps only the letter tokens, and at two players the rounds won: every card of the table is gathered, shuffled and dealt again, the cards taken out at setup stay out, every player is back in, and the player who now holds the star card begins
6. The game ends at once with the winner's 4th letter token. Every other player loses; the end screen ranks them by their letter tokens, players with as many sharing a place, and the round is not played on to break a tie. At two players the other player is second

Taken with this plan (the rulebook says nothing about them; the owner's standing answer took the default, to validate):
7. The discard of step 1 is the engine's: as the turn comes to a player, the set in front of them (at two players, the one of the Play Area of the turn) goes to the discard at once, and the player is asked for one action. Step 1 has no choice in it (p. 1), and the table the player looks at is the one their action meets
8. Between two rounds the table waits for the winner of the round (the first player who played their last cards, at two players the player who won it) to deal the next one (`deal`), so that the finished round stays on the table, as Flip 7, Skyjo and Love Letter do. An absent winner is dealt for. The rulebook names no dealer (p. 1), and who deals changes nothing
9. A player arranges their hand as they like at any time (p. 1): that is the board's, never a move. The engine keeps the cards of a hand in the order they came and has no action for their order, which tells nothing to anybody

### Who sees what
- A hand: its owner only, as faces with their way up. The others get how many cards it holds, never its values nor which way its cards are turned
- The sets on the table: everyone, each card with both its values and its way up (p. 1)
- The discard pile: face down, its size only, though each of its cards was on the table before (p. 1)
- The moves: a set played, a card added, a set taken or sent back with its cards, a hand rotated, a set discarded, all public; once in a hand, cards are hidden again, under new ids (the golden rule sends cards from the table into hiding: `reissueIds`, so nobody follows a card by its id). The new ids go to the hand's owner alone, in a private entry of the log (`to` and `masked`)
- The cards taken out at setup: public, their symbols set them; the holder of the star card: public, as they begin the round (p. 1); the letter tokens and the rounds won: public
- `waitingFor` is public and names the player of the turn; the Play Area of the turn is public too

### The blocks
| Thing | Engine (the kit) | Table (`@pbgo/table`) | Standing |
| --- | --- | --- | --- |
| The 40 cards with two values each | `CARDS`, `DECK`, `CATALOGUE`, opaque `ids` (`issueIds`) | `Card` with the face of Sanity | Built |
| The way up of a card (its active value) | `turned`, aligned with the catalogue; the view's faces carry it with the active value (`Face`: `CardFace` and `turned` and `value`) | `Card` with its face turned half a turn (the face is printed both ways, so a pose or a texture turned by 180 degrees) | Built: the kit knows no way up of a card, the game keeps it (see Friction) |
| The hand, private | `hands[seat]`; faces to their owner, a count to the others | `ScreenHand` and a `Zone` for the viewer, `HeldHand` for the others | Built; arranging the hand by hand is the board's (reading 9) |
| A set in front of a player, one or two areas | `areas[seat][area]` | a `Zone` framed on the seat (`row`), two at two players | Built |
| The rule of sets of the same size, the golden rule | the game's own (`rivalOf`, `intoHand`, `reissueIds`) | | Built |
| Choosing cards of one value to play (A) | `play { cards }`, the sizes it may play in `me.moves.play` | `Card` states `interactive` and `selected` in the hand, a `FloorButton` | Built |
| Choosing a set (B, C) | `add { card, target, area }`, `take { target, area }`; `me.moves.add` and `me.moves.take` | `Hotspot` over a set, `Card` states | Built |
| Rotating the hand (D) | `rotate` | a `FloorButton`, the cards turned | Built |
| The discard pile, face down | `discard`, its size in the view | `Pile` | Built |
| Letter tokens, rounds won, the score | `won[seat]`, `standings` | `Piece` and `Stack`, or a `Counter`, the `Seat` line | Built; no picture of a token in the owner's folders (a plain piece meanwhile) |
| Who is waited for, and for which area | `waitingFor`, `phase.area` | the crown; the area of the turn lit (`Aura`, `LightBand`) | Built |
| The deal between two rounds | `deal` | a `FloorButton` | Built |
| The legal moves of the player of the turn | `me.moves` of the view, the game's own form | | Built in the game (the kit has none: see Friction) |

### State, lean: ids and numbers
```ts
type State = {
  options: OptionValues      // none
  seats: string[]            // player ids, clockwise
  ids: number[]              // opaque ids, aligned with CATALOGUE (40)
  turned: boolean[]          // aligned with CATALOGUE: the card is held with its bottom number active
  rng: number                // saved stream: the shuffles and the ways up of a deal
  idsRng: number             // side stream: the new ids of the cards that go from the table into a hand
  round: number              // the round going on, the last one between two rounds
  hands: number[][]          // by seat, in the order the cards came
  areas: number[][][]        // by seat and area: the set in front of the player, [] for none; one area at three to five players, two at two
  discard: number[]          // top first, face down
  turn: { seat: number; area: number }  // the turn going on; between two rounds, the last one
  finishers: number[]        // the seats that played the last cards from their hand this round, in that order
  won: number[]              // by seat: letter tokens (three to five players), rounds won (two)
}
```
Derived, never stored: whether the round is over (two finishers, one at two players), whether the game is (a seat at 4 tokens or 2 rounds), the value and size of a set, who deals, `waitingFor`, `progress`, the legal moves. Every card of the table is in exactly one place (a hand, a set, the discard), the cards taken out at setup in none; the table never holds two sets of one size; the ids change only for the cards that go from the table into a hand. Every order comes from an array.

### How a game goes
- `setup` seeds the two streams, issues the ids and deals round 1 (`setupStep`: the log opens with the round). `startRound` gathers the cards of the table, shuffles them, turns each either way up, deals them all and gives the turn to the star holder (at two players for their area 2)
- A turn starts (`startTurn`) by discarding the set of the area of the turn, then waits for one action of its player. After the action (`endTurn`): a hand left empty makes its player a finisher (2 or 1 letter tokens, or the round at two players), and the round or the game may end; otherwise the turn passes: at two players area 1 → area 2 of the same player, area 2 → area 1 of the other; at three to five the next seat clockwise that holds cards, and a finisher passed on the way has their set discarded
- A round ends with its second finisher (its first at two players): the table stays as it is and waits for the winner of the round to `deal`. The game ends as soon as a seat holds 4 letter tokens or 2 rounds, nobody is waited for
- Every action but C plays or turns cards and every round gives tokens, so with players who play the game ends; the simulation plays it to the end at every size

### Actions and refusals
`CLIENT_ACTIONS` = `play`, `add`, `take`, `rotate`, `deal` (`satisfies` the `Action` union). `play { cards }` (ids of the hand), `add { card, target, area? }`, `take { target, area? }` (`target` a player id, `area` 0 when left out), `rotate`, `deal`. Checked in this order: the game is not over (`GAME_OVER`), the action is well formed (`INVALID_ACTION`), the game waits for the player (`NOT_YOUR_TURN`), the stage takes it (`INVALID_PHASE`: a deal on a turn, an action between two rounds), then the rule. The codes are `DNUP_ERROR_CODES`: the shared ones (`INVALID_PLAYERS`, `GAME_OVER`, `NOT_YOUR_TURN`, `NOT_WAITING`, `INVALID_ACTION`, `INVALID_PHASE`, `UNKNOWN_CARD`: a card not in the hand, `INVALID_TARGET`: no set of an opponent at that place) and the game's own, which the binding lists in `ERROR_CODES` and whose messages are the rulebook's sentences in the seed:
- `MIXED_VALUES`: the cards played do not share one active value (p. 1, "A set consists of one or more cards of the same active value")
- `SET_TOO_LOW`: a set of the same size and a value as high or higher is on the table (p. 1, action A)
- `VALUE_MISMATCH`: the card added does not have the value of the set (p. 2, action B)
- `ADD_TOO_LOW`: the grown set meets a set of its new size and a value as high or higher (p. 2, action B)

### Events and the view
- Events, plain data (`DnupEvent`): `round` (number, the star holder who begins), `discard` (whose set, which area, its cards), `play`, `add`, `take` (the cards as they lay; the new ids for the taker only), `rotate`, `beaten` (whose set, which area, its cards, back to the hand with the new ids for its owner only, or to the discard), `finish` (who, first or second, what it won), `end` (the round and its finishers), `over` (the winners). A card is a `Face`: its id, its key, its way up and its active value
- `PlayerView`: `me` (`null` for a spectator; else the hand as faces and, on their turn, `moves`: the sizes of a set of each value of the hand that can be played, the sets of the opponents a card of the hand can be added to with those cards, the sets that can be taken), `players` (by seat: how many cards in hand, the set of each area as faces, `won`, and the place they finished this round), `standings` (letter tokens or rounds won, by seat), `discard` (its size), `round`, `areas` (1 or 2), `target` (4 tokens or 2 rounds), `phase` (`turn` with the player and the area, `between` with the dealer and the finishers, or `over`) and `results`
- `Results`: the winner is rank 1, the others are ranked by what they won, sharing a rank on a tie (reading 6); `total` is the letter tokens or the rounds won; `detail` has one line, `tokens` (three to five players) or `rounds` (two), listed in `scoreLines`. No word is written in the engine: the two `score.<line>` texts are in the seed

### Absent player
`autoPlayFor` plays a whole turn, never a click: the set that sheds the most cards from the hand (net of an own set it would send back, at two players), the larger set and then the higher value when two shed as many; else a card added to an opponent's set when one can be; else it rotates the hand. It never takes a set. Between two rounds it deals. Deterministic, no random number. `NOT_WAITING` when the game is not waiting for them.

### Tests (planned)
`pnpm --filter @dnup/engine test` and `typecheck`, in the layers of `docs/engine/04-build-a-game/06-testing.md`, each rule with its rulebook page in the sentence of the test: `catalogue`, `setup` (the cards out by symbol, the deal, the way up, the star holder, the streams), `sets` (the rule of sets of the same size, the golden rule, the booklet's examples of A and B), `actions` (A to D and every refusal by its code), `rounds` (the finishers, the set that stays one set of turns, the tokens, the end of a round, the deal, the end of the game, the results), `two-players` (the areas, the two turns in a row, the star holder's one turn, the own sets in conflict, the round won), `view` (every viewer, `null` and a stranger included, and the log as each reads it), `autoplay`, `debug`, `game` (the definition, `progress`, the log, `step` against `apply`) and `simulation` (2 to 5 players to the end, with absent players, every move against a small model of the rulebook written from the values of the cards, junk actions refused by code, a stored copy that replays, no view that shows a hidden id, every move the view offers accepted). The contract suite runs from the binding (`src/conformance.test.ts`, one copy), with `secretsFor` the ids of the other hands.

### Debug commands (`debug.ts`, for the board's panel)
`turn` (the current turn played out, or the next round dealt), `round` (the round played to its end), `over` (the game to its end), `firstOut` (played on until a player is out of cards, their set left on the table), and the rigs, which act only on a turn and move cards without making one up: `lastCard` (the player of the turn holds one card), `beatable` (the next opponent lays a set of one that the player of the turn can beat), `nearWin` (the first seat one letter token, or one round, short of winning).

### Slices (one commit each on `gam-123-dnup-folder`, naming GAM-129)
1. **The plan**: these notes
2. **The box**: `catalogue.ts`, `options.ts` (none), `catalogue.test.ts`; `content/parity/engine.test.ts` with its `tsconfig.json` (the keys, their order and the copies of the Studio and the seed equal the engine's, 40 cards, no option) and `tsc --noEmit -p content/parity` in `typecheck`. The demo still runs
3. **The skeleton**: `types`, `machine`, `setup`, `round`, `actions` (A and D), `moves`, `results`, `view`, `autoplay`, `game`, `index`: a whole game played by the engine itself at every size, with the rule of sets of the same size and the golden rule on a set sent back, the finishers, the set that stays one set of turns, letter tokens and rounds won, the deal of the next round, the end. The demo goes; the binding is moved to the new engine (`ERROR_CODES`, `secretsFor`, the takeover's `humanMove`) and `Game` is unplugged until the board. The contract suite green from here
4. **The rest of the rules**: B (add) and C (take), the new ids of the cards that go into a hand, the set of the first player out of cards as a target, every refusal by its code, and the simulation on every rule
5. **Hand over**: the debug commands, the seed's `texts` (the two score lines and the four messages, in four languages from the four rulebooks), these notes brought up to what was built, `pnpm check:game dnup --stage engine` at 0

### Friction (found while planning)
- A game made from today's template carries the demo's board, typed against the demo's engine: the engine cannot be replaced without breaking the binding's typecheck until the board step. Meanwhile `src/ui.tsx` exports `Logo` alone (as `engine-board` expects before a board exists) and the binding's `tsconfig.json` leaves the two demo folders out; the board step takes the `exclude` away
- The kit has no way up of a card (a card held end for end, whose two numbers swap): the game keeps `turned` and widens `CardFace` with it
- The kit has no declared form of the legal moves of a seat (`docs/engine/03-not-built-yet.md`): the view carries the game's own (`me.moves`), and the simulation checks that every move it offers is accepted
- The turn of a place, not a player: at two players a turn is for one Play Area; the kit's turn helpers and the platform name a player only, so the game keeps `turn.area` and says it in its view

### The next step needs
The binding (`engine-board`, step 3: most of it is done, see Status) and the board, with the words of the board in the game's Sanity; the seed's `texts` written to the game's Sanity (`--apply`, then the owner publishes).

## Making it playable
Follow `template/CLAUDE.md` ("Adapting to a new game"): the engine is written (GAM-129); add the board (`engine-board`: `Game` in `src/ui.tsx`, loaded lazily, the demo folders replaced and the `exclude` of `tsconfig.json` taken away), put the words in the game's Sanity, then set `live` (and `indexable`) in `packages/games/src/registry.ts` (`game-go-live`).

## Commits
Gitmoji format: `<emoji>(dnup): <description>`
