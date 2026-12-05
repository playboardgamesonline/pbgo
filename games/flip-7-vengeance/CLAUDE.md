# Flip 7: With a Vengeance · Play Board Games Online

Flip 7: With a Vengeance (Eric Olsen and Alyssa Swatek, The Op Games, 2026), served by `apps/web` at `/flip-7-vengeance` (not live: playable outside production only). Flip 7 played with a deck of its own: 108 cards, numbers up to 13, three Special Number cards, Modifier cards that lower a score and five take-that Action cards. Created from `template/` by `pnpm new-game`; the rules spec is `docs/games/flip-7-vengeance/rules.md` (Ruleset Edition 1 of the English booklet and the publisher's FAQ, validated on 2026-11-28), and Flip 7's engine (`games/flip-7/packages/engine`) is the model of this one. Full guide of a game: `template/docs/GAME_GUIDE.md`.

## Status
- Scout, catalog entry and pictures, rules spec (validated on 2026-11-28 with its 20 open points), the game's folder and Sanity project `ztuwgkfd`, the Studio forms and the seed (pull request #341, merged; the drafts written on 2026-11-29), the art (validated on 2026-12-04)
- Engine (GAM-79): planned below on 2026-12-04, approved by the owner on 2026-12-05 with every default the plan proposed (the three new readings 21 to 23, the option and the score lines, the absent player's plays, one branch and one pull request, the template's demo taken out, the gaps of the kit, which the orchestrator files for the engine lane), and written in three slices, one commit each on the branch `gam-79-flip-7-vengeance-engine`, with one pull request at the end. `pnpm check:game flip-7-vengeance --stage engine` passes
- Binding and board (`engine-board`), going live (`game-go-live`): to come. The binding already hands `GAME` to the app with its three tests (slice 1), but has no board yet: a table of this game never loads until `engine-board` draws it

## Code conventions
- **All code is in English**, the game's vocabulary included: functions, variables, types, files, folders, API routes, URLs, SQL tables and columns, storage keys, error codes, comments.
- **Multilingual by design**: only player-facing texts are in French (or another language), and a game's texts live in Sanity only (`localeString` / `localeText` fields): no copy in the code, and a text reads the language asked, then English (the default language and the fallback), then `[missing: <key>]`. Only the platform's own labels (`UI_TEXTS` and their translations in `@pbgo/studio-kit`) are in code. Never a French word in an identifier.
- Few comments, explicit names.
- Words of every game (FR → EN): partie → `game` · joueur → `player` · pseudo → `nickname` · hôte → `host` · moi → `me` · tour → `turn` · vue → `view` · état → `state` · résultats → `results` · vainqueur → `winner` · journal → `log` · règles → `rules` · réglages → `settings` · annonce → `announcement` · partage → `sharing` · tâche → `task`. This game's own words are in the Glossary below.

## Structure
- `package.json` — `@pbgo-game/flip-7-vengeance`, the binding package that `@pbgo/games` loads on demand
  - `src/index.ts` — shared by the server and the client: the engine's `GAME`, site constants (`src/lib/site.ts`), `DEFAULT_SKIN`, `SETTINGS_DEFAULTS`, `UI_THEME`, `SOUNDS`
  - `src/ui.tsx` — client components: `Logo` alone, until `engine-board` draws this game's board (`Game`, loaded lazily); `src/runtime.tsx` binds the logo alone meanwhile
  - `src/server.ts` — server only: everything of `index.ts` (no `loadSetupData`, no `loadGameData`, no `ROUTES`)
  - `src/runtime.tsx` — the game's client runtime (`styles.css`, fonts, `BindingProvider`), mounted by the `[game]` layout of apps/web for this game only
  - `src/lib/site.ts` — `SLUG`, name, keywords, author, contact, `ERROR_CODES` (the engine's own codes; no tagline, no description: those are texts, they live in Sanity)
  - `src/lib/sounds.ts`, `src/lib/skin.ts`, `src/lib/ui-theme.ts`, `src/styles.css` — the template's look ("paper & ink"), until the board's step gives the game its own from the official material
  - `src/lib/words.ts` — `WORD_FIELDS`, the words of the board (the fields of the Board tab of `texts`), and `fill`; `src/sanity/types.ts` — the types that `pnpm --filter flip-7-vengeance-studio typegen` writes (generated, offline, committed)
  - `src/components/logo.tsx` — the logo; the template's demo board left with slice 1 of the engine, drawn for the demo engine's types
  - `src/conformance.test.ts`, `src/takeover.test.ts`, `src/error-codes.test.ts` — the binding's three tests (the contract of an engine with the draw pile as the secret, absent players, the error vocabulary), adapted to this engine
- `packages/engine` — `@flip-7-vengeance/engine`, the pure TypeScript engine (no UI), tested with Vitest, re-exporting `@pbgo/engine-kit` (see "Engine")
  - `types.ts` — `State`, `Frame`, `Status`, `Action` (`CLIENT_ACTIONS`), the views (`PlayerView`, `PublicPhase`, `PublicSeat`), the events (`VengeanceEvent`), the error codes (`VENGEANCE_ERROR_CODES`)
  - `catalogue.ts` — `CARDS` (the 27 faces in the Studio's four kinds), `DECK` (108 cards), `CATALOGUE` · `scoring.ts` — `isBust`, `isFlip7`, `lineScore` · `options.ts` — `OPTIONS`
  - `machine.ts` — the step (`open`, `close`, two saved streams), the cards and the lines, who may stay, what each card can reach (`targetsOf`, `stealable`, `swappable`, `discardable`, `choiceOf`), the scores, `waitingFor` · `line.ts` — a card that comes to a line (`arrive`: the Unlucky 7, the bust, the Flip 7) and `endRound` · `effects.ts` — what the cards do once their holder has chosen (`playOn`, `takeCard`, `swapCards`, `discardCard`) · `round.ts` — the draw (`drawCard`, `receive`), `startRound` and `run`, which plays the frames
  - `actions.ts` — `hit`, `stay`, `chooseTarget`, `steal`, `swap`, `discard`, `dealRound` and `step(state, action)`, the one entry point · `setup.ts` · `autoplay.ts` · `results.ts` · `view.ts` · `debug.ts` · `game.ts` — `GAME` · `index.ts` — the exports (`@pbgo/engine-kit` too) · `test-utils.ts` — helpers of the tests (`layout` builds a rigged table from the names of the faces), not exported
- `apps/studio` — `flip-7-vengeance-studio`, Sanity Studio of the project `ztuwgkfd` (https://flip-7-vengeance.sanity.studio), built with `createStudioConfig` of `@pbgo/studio-kit`. Its own document types are Flip 7's with one more list (see Content): the four card categories `numberCard`, `specialCard`, `actionCard` and `modifierCard` (`cards.ts` builds them from one factory), the `game` singleton and `texts`, the shared Copy document with a Board tab that holds the words of the board; the lists they share with the seed (categories, card keys, English titles) are in `schemaTypes/constants.ts`. The forms follow the rules of the skill `game-sanity-create` (`.claude/skills/`), kept by `studio-forms.test.ts`, and `board-words.test.ts` keeps the Board tab equal to `WORD_FIELDS` (`pnpm --filter flip-7-vengeance-studio test`)
- `content/` — the Sanity content as versioned code (the game's data and config) and the seed script, run by the shared `@pbgo/content-kit` (see Content); `vitest.config.ts` runs its tests and those of `src`
- Everything else (the table page, chat, game over, sharing, admin, API routes) comes from `@pbgo/core` and is the same for every game. A table is opened, joined and started on the platform's page of the game, `/game/<slug>`

## Glossary (booklet → code; the French booklet's words in brackets)
round (manche) → `round` · Dealer (Donneur) → `dealer` · line, the cards in front of a player (ligne) → `lines[seat]` · hit (Encore) → `hit` · stay (Stop, stopper) → `stay`, status `stayed` · bust (sauter) → `bust`, status `busted` · active player (still in the round) → status `active` · Number card (carte Numéro) → kind `number`, faces `number-1` … `number-13` · Special Number card (carte Numéro spéciale) → kind `special` · The Zero (Le Zéro) → `zero` · Unlucky 7 (7 Porte-malheur) → `unlucky-7` · Lucky 13 (13 Porte-bonheur) → `lucky-13` · Modifier card (carte Malus) → kind `modifier`, `minus-2` … `minus-10` (`minus`) and `divide-2` (`divide`) · Action card (carte Action) → kind `action`, `effect` · Just One More! (Juste une dernière !) → `just-one-more` · Flip Four! (Quatre à la suite !) → `flip-four` · Swap (Échange) → `swap` · Steal (Vol) → `steal` · Discard (Défausse) → `discard` · play a card on a player (cibler un joueur) → `target` · cards set aside during a Flip Four (appliquées après les 4 cartes) → `held` · Flip 7 (seven Number cards) → `flip7`, 15 points more → `FLIP_7_BONUS` · draw pile (paquet, pioche) → `deck` · discard pile (cartes défaussées) → `discard` · score to reach → `targetScore`

## Engine (GAM-79)
The plan, written on 2026-12-04 from the rules spec validated on 2026-11-28, approved by the owner on 2026-12-05 with every default it proposed, and built in three slices: what follows is the engine as built. Flip 7's engine (`games/flip-7/packages/engine/src`, ruleset 3.1 of its booklet) is the model, part by part ("From Flip 7's engine" below); the files and their order are those of `docs/engine/04-build-a-game/03-writing-the-engine.md`. Ruleset Edition 1 of the English booklet and the publisher's FAQ, the base game as played: Brutal Mode, the challenge for two players or fewer and the second deck past 18 players are left out, with no room kept for them. 3 to 8 players. Turn by turn, one player at a time (the player of the turn, or the player who holds a card and chooses where it goes), nothing simultaneous. No clock. Nothing hidden but the draw pile.

### Rules as coded (booklet pages as printed, 1 to 12; FAQ: the publisher's page of this game)
- **The box** (pp. 2–3): 108 cards. Number cards 1 to 13, as many copies as the number but six 7s and twelve 13s (89); three Special Number cards, The Zero (worth 0), the Unlucky 7 (7) and the Lucky 13 (13), one each; six Modifier cards, −2, −4, −6, −8, −10 and ÷2, one each; ten Action cards, Just One More!, Flip Four!, Swap, Steal and Discard, two each. The Special Number cards are Number cards for the bust, the Flip 7 and the score
- **Setup** (p. 4): the 108 cards shuffled into one face-down draw pile, the first Dealer drawn from the seed (open point 1), every total at 0, and the first round dealt with the setup, so that the log opens with it
- **The deal** (pp. 4–5): from the player on the Dealer's left, clockwise, the Dealer last, one card face up to each player who is still active when the deal reaches them (open point 2). An Action or Modifier card dealt is resolved at once by the player who got it, then the deal goes on (pp. 5, 9, 11)
- **The turns** (pp. 3, 5): from the player on the Dealer's left, clockwise, the Dealer last, again and again, a player who has stayed or busted skipped (open point 3). A turn is one hit or one stay. A hit turns the top card of the draw pile over into the player's line. A stay takes no more cards this round and never comes back, but the line stays in the round: its cards can still be taken, swapped or discarded, Action and Modifier cards still reach it, and the cards forced on it can still make it bust or make a Flip 7 (pp. 9–11). A player with no card in front of them hits (`CANNOT_STAY`, open point 4), and so does a player whose line holds The Zero (`MUST_HIT`, p. 8)
- **A card comes to a line** (dealt, hit, forced by a Just One More or a Flip Four, stolen, swapped in): when it is the Unlucky 7, every other Number and Modifier card of the line goes to the discard pile first (p. 8); then the line is looked at for a bust, then for a Flip 7. Both lines of a Swap are looked at the same way
- **Bust** (pp. 1, 3; FAQ): a line that holds two Number cards of one number busts, however the second one came, the Unlucky 7 counting as a 7 and the Lucky 13 as a 13. A line that holds the Lucky 13 may hold one other 13, whichever came first, and busts with a third 13, or when it is left with two 13s without the Lucky 13 (p. 9, open point 7). The busted player is out of the round: no longer active, no longer a target of anything (pp. 9, 11), their line in front of them face down and out of play until the end of the round (open point 17). Nobody busts on a Modifier card (p. 12)
- **Flip 7** (pp. 1, 4; FAQ): a line that holds seven Number cards and has not busted makes a Flip 7 (the Special Number cards count, the Lucky 13 and another 13 count as two, open point 8, the Modifier cards do not), however the seventh came and whether its player is active or has stayed (open point 9): the round ends at once, and that player scores 15 more
- **The Zero** (p. 8): while it is in a line, its player must hit at each of their turns; at the end of the round it makes that round's score 0 unless the line made a Flip 7 (open point 5). Given to a player who has stayed, it keeps them out of the turns (open point 6)
- **The Unlucky 7** (p. 8; FAQ): its player does not bust on it, even with a 7 in their line, which goes with the rest, and busts on a 7 that comes after it. During a Flip Four it is resolved at once and the flips go on; the cards set aside are not in the line and stay set aside (open point 13)
- **Modifier cards** (pp. 3, 5, 11–12): resolved at once by the player who flipped it, who plays it on any player who has not busted, themselves or a player who has stayed included; the only player not busted keeps it (p. 11). It goes into that player's line (above the Number cards on the table) and counts at the end of the round; it can be swapped, discarded and stolen (pp. 10, 12)
- **Action cards** (p. 9; FAQ): resolved at once by the player who flipped it, on any player who has not busted, themselves and a player who has stayed included; the only player not busted plays it on themselves. A player who has stayed resolves an Action card that reaches them and does not become active again. A card that can be used must be used where it has an effect; one with no valid target, at any time of the round, is discarded with no effect (p. 11, open point 10). Used once, then discarded (p. 9)
- **Just One More!** (p. 10; FAQ): the player it is played on takes the next card, and the Just One More is discarded once the card is taken; an Action or Modifier card taken is resolved by that player, who chooses where it goes (open point 11); then the player stays, unless they busted, and a player who had stayed stays out. Played on the holder of The Zero, it makes them stay all the same (p. 8)
- **Flip Four!** (pp. 10–11; FAQ): the player it is played on takes the next four cards, one at a time; every card counts toward the four; a Number card goes into the line as it comes, an Action or Modifier card is set aside. The flips stop at once on a bust or a Flip 7: on a bust the cards set aside are discarded unresolved, on a Flip 7 the round ends and they go to the discard pile with the cards of the round (open point 14). After four flips with no bust, the player resolves the cards set aside one by one in the order they came, every one of them, even after a bust that one of them brings (a Just One More played on themselves, a Steal, a Swap), choosing the targets among the players who have not busted (open point 15). A player who has stayed takes the four cards the same way and stays out of the turns after them
- **Swap** (p. 10; FAQ): the player who flipped it exchanges two face-up cards of two different lines of players who have not busted, one of their own with another player's or two of two other players, any card of those lines, Special Number and Modifier cards included. Each card takes the other's place. One player can bust, or both
- **Steal** (p. 10; FAQ): played on a player who has not busted, themselves included, who takes a face-up card of the line of another player who has not busted and adds it to their own; that player chooses the card (open point 12); a number already in their line makes them bust
- **Discard** (p. 10): the player who flipped it chooses one card of the line of a player who has not busted, themselves included, any card of it, and it goes to the discard pile
- **The end of a round** (pp. 5–6): when no player is active, or at once on a Flip 7. Every player who has not busted scores, those still active at a Flip 7 as if they had stayed (open point 16): the Number cards added, halved with the ÷2 and rounded down, the other Modifier cards subtracted, never below 0, then 15 more with a Flip 7, and 0 with The Zero and no Flip 7 (pp. 6, 8, 12; the booklet's example: 48, 24, 20, 35). A busted player scores 0 (p. 1). Each score is added to the player's total (p. 4)
- **The next round** (p. 6): the cards of the round go to the discard pile, never shuffled back into the draw pile, the rest of the draw pile passes to the left and that player deals. How the deal starts: question 1 of the plan
- **The draw pile runs out** (p. 6): when a card must be taken from an empty draw pile, the whole discard pile, the cards of this round discarded so far included, is shuffled into a new one, and the lines, busted ones included, and the cards set aside stay where they are (open point 18); the cards shuffled back get new ids. A draw that finds no card anywhere ends the round as if everybody still in had stayed (Flip 7's guard: it cannot happen at 8 players)
- **The end of the game** (p. 7): at the end of a round with a total at 200 or more, the player with the most points wins; a tie for it plays on, round after round, until one player is alone at the top (open point 19); every other player loses

### What the booklet leaves open
Validated with the spec on 2026-11-28 and coded as read (the spec's open points, in its order):
1. The first Dealer is drawn from the seed; then the deck passes to the left at each round
2. The deal gives a card only to a player still active when it reaches them
3. The turns: the player on the Dealer's left first, clockwise, the Dealer last, again and again; a turn is one hit or one stay
4. A player with no card in front of them hits; any card, a lone Modifier included, lets a player stay
5. The Zero makes the round's score 0, never the total
6. The Zero given to a player who has stayed keeps them out of the turns; they score 0 for the round unless a Flip 7 comes or the Zero leaves
7. The Lucky 13 and one other 13 in a line, whichever came first; a third 13 busts, and so do two 13s left without the Lucky 13
8. The Lucky 13 and another 13 are two of the seven cards of a Flip 7
9. A Flip 7 however the seventh card came, its player active or stayed: the round ends at once
10. An Action card with no valid target, at any time of the round, is discarded with no effect; one that has a target is played where it has one
11. The card a Just One More gives, Action or Modifier, is resolved by the player who took it; then they stay, unless they busted
12. The player who takes the card of a Steal chooses it, from another line that has not busted
13. The Unlucky 7 during a Flip Four does not discard the cards set aside
14. A Flip 7 during a Flip Four ends the round; the cards set aside go to the discard pile unresolved
15. Once four cards are flipped with no bust, every card set aside is resolved in order, whatever happens to the player meanwhile
16. At a Flip 7, the players still active score as if they had stayed
17. A busted line stays in front of its player, out of play, until the end of the round, and is not shuffled into a new draw pile
18. When the draw pile runs out, the whole discard pile, this round's discards included, is shuffled into a new one
19. A tie for the most points at the end of the game plays on, round after round
20. The cards of a busted line and of the discard pile stay known to all

Validated with the plan on 2026-12-05 (the spec does not settle them; the owner took the default of each):

21. **The deal between two rounds** (the owner's direction: automatic, no Deal button, played by the system). Flip 7's `deal` of the next Dealer stays in the engine, and the Dealer's board sends it by itself a moment after the count (about 3.5 s), with no button, as Skyjo's and dnup's boards do since 2026-12-02; an absent Dealer is dealt for by the takeover. The other ways were the move that ends a round dealing the next one at once (Odin, TimeBomb), and a true system action played by the server at a deadline, which the kit does not allow yet (gap K6: switching to it is a few lines of `actions.ts` and `machine.ts`)
22. **A choice with one answer, or none**: the engine makes it, as Flip 7 does. A Modifier, a Just One More, a Flip Four or a Steal that one player only can get goes to them (the booklet's "the only player not busted keeps it" is one case), a Steal or a Discard that can reach one card only takes it, a Swap with one possible pair swaps it; a card with no answer is discarded with no effect (open point 10)
23. **When an Action card reaches the discard pile**: once its own effect is done (the French booklet: "défaussées après résolution de leur effet"; the FAQ, for the Just One More: once its card is taken). A Just One More once its card is taken, a Flip Four once its four cards are flipped (the cards set aside are then resolved as cards of their own), a Steal once its card is taken, a Swap or a Discard at once. It only shows when the draw pile runs out at that very moment: a card not yet discarded is not in the new draw pile

### Who sees what
- Every line, with its Modifier cards, the cards set aside in a Flip Four, the card a player holds while choosing where it goes, the discard pile (top first), the scores of the finished rounds and the totals: public (pp. 4–5)
- A busted line: shown with its faces and its status, the board turns it face down (p. 3, open point 20)
- The draw pile: its size and the faces it still holds (what the players could count for themselves), never the id or the place of one of its cards, to any viewer, a spectator and a stranger included. The cards shuffled back into it get new ids (`reissueIds`), so that no id seen face up is ever in the draw pile
- The log: every entry public (no `to`, no `masked`), as Flip 7's
- `waitingFor`, public: the player of the turn, the player who holds a card and chooses where it goes, the player who picks the card of a Steal, or between two rounds the next Dealer (point 21)

### From Flip 7's engine, part by part
An engine depends on `@pbgo/engine-kit` alone (`docs/engine/04-build-a-game/08-checklist.md`), so Vengeance cannot import `@flip-7/engine`: what it takes from Flip 7 it copies, file by file, and says so at the top of the file.

| File | Taken as it is | Adapted | New for Vengeance |
| --- | --- | --- | --- |
| `types.ts` | The shape of `State` (options, seats, ids, rng, deck, discard, dealer, lines, status, stack, rounds, stats), the frames `deal` and `turn`, the `PlayerView` (players, standings, dealer, deck, discard, round, rounds, target, phase, results), the list of error codes with a comment each | `Status` loses `frozen`; `flip` is a Flip Four (four cards, Modifier cards set aside too); `target` becomes `resolve`, for any Action or Modifier card held; `idsRng` saved; the events | The frames `more` (Just One More) and `steal`; the actions `steal`, `swap`, `discard`; the phases `steal`, `swap`, `discard`; the code `MUST_HIT` |
| `catalogue.ts` | `CARDS`, `DECK`, `CATALOGUE`, `cardType`, the keys being the Studio's | 27 faces in four kinds, the Studio's four categories (`number`, `special`, `action`, `modifier`), 108 cards | The kind `special` (a value and an effect) |
| `options.ts` | `targetScore`, 200 by default (question 2) | | |
| `scoring.ts` | `FLIP_7`, `FLIP_7_BONUS`, `numberValues` | `lineScore` in the booklet's order (add, ÷2 rounded down, subtract, never below 0, 15 more, The Zero); `isFlip7` counts seven Number cards where Flip 7 counts seven different values (the two 13s) | `isBust`, with the Lucky 13 |
| `machine.ts` | `open` and `close` (two saved streams now), `typeOf`, `lineOf`, `isActive`, `nextActive`, `roundScore`, `targetOf`, `rulesOf`, `totalsOf`, `isOver`, `progress`, `winnersOf`, `waitingFor`, `refuse` | `targetsOf`: any player who has not busted, per card (Flip 7: active players only) | What a Steal, a Swap and a Discard can reach |
| `round.ts` | `run`, its loop and its guard; the frames `deal` and `turn`; `startRound` | `drawCard` (new ids on a reshuffle); `receive` (a Number or Special card comes to the line; an Action or Modifier card is resolved at once, or set aside during a Flip Four); the `flip` frame (four cards, a bust discards what was set aside, the resolution goes on after a later bust); a `resolve` frame settles a card with one answer or none | The frames `more` (Just One More) and `steal` |
| `line.ts` (Flip 7's `takeNumber` and `endRound`, moved out of `round.ts` so that `effects.ts` can use them) | The bust and the Flip 7 of a line | `endRound` (the cards still in play go to the discard pile, where Flip 7 lays them in the lines and a Modifier would then count) | The Unlucky 7; the arrival of a card that moved from another line |
| `effects.ts` (Flip 7's `giveCard`) | | `playOn`: a Modifier card into the line it is played on, an Action card to its effect | `takeCard` (Steal), `swapCards` (Swap), `discardCard` (Discard) |
| `actions.ts` | `perform` and the order of its checks, `hit`, `chooseTarget`, `dealRound`, `step` | `stay` (`MUST_HIT`) | `steal`, `swap`, `discard`, checked with the kit's `cleanChoice` and `cleanChoices` (`INVALID_CHOICE`) |
| `setup.ts` | All of it, with 108 cards | The ids' stream saved (`idsRng`) | |
| `results.ts` | All of it: the four lines of score | | |
| `view.ts` | The counts of the draw pile, `standings`, `rounds`, `round`, `target` | `PublicPhase` (the choices of the new cards), `held` | |
| `autoplay.ts` | The turn (stay when allowed, else hit), the deal | The choice of a target | The cards to take, swap and discard |
| `debug.ts` | `turn`, `over`, `bustOnTop`, `flip7`, `takeCard`, `putOnTop` | `bustOnTop` and `flip7` read the Lucky 13 and the Special Number cards | A `<card>OnTop` for each card that acts |
| `game.ts`, `index.ts` | All of it | | |
| `test-utils.ts` and the tests | `seedOf`, `players`, `layout` (a table rigged by the names of the faces), `refusal`, `kinds`, `playRandomly`, the layers of the tests | `problems` (the Lucky 13, the frames, no Flip 7 left standing), the simulation's scoring written again from the faces | A test file for each card that acts |

### What both games share, and where it belongs
- The rules (hit, stay, the bust, the Flip 7, the round, the race to 200) are each game's and stay in each engine: Vengeance copies Flip 7's and adapts them, and a fix to a rule both games share is made in both
- What is no rule of either game belongs in the kit: a gap for the engine lane each (an issue, question 6), and the game copies Flip 7's version meanwhile:
  - **K1. A draw that reshuffles and says so, with new ids.** `drawWithReshuffle` does not say that it reshuffled (the `reshuffle` line of the log) and keeps the ids of the cards that go back into hiding; Flip 7 wrote its own `drawCard` around `reshuffleDiscard`. Meanwhile: Flip 7's `drawCard` with the kit's `reissueIds`
  - **K2. Rigging the draw pile for a debug command.** A card that a test accepts, moved from the draw pile, else from the discard pile, to the top of the draw pile (`takeCard`, `putOnTop` of Flip 7's `debug.ts`). Meanwhile: copied
  - **K3. The helpers of an engine's tests.** `seedOf` (written again in 9 engines), `refusal` (7), `playRandomly` (7), `kinds`: a pure entry of the kit for an engine's tests (`@pbgo/engine-kit/testing` reads the disk and is the binding's). Meanwhile: copied
  - **K4. The results of a game played in rounds to a target.** Flip 7, Skyjo and Odin write the same `results` (the totals, `ranks`, the winners from `roundsOutcome`, a detail by seat): a `roundsResults(seats, rounds, rule, detailOf)`. Meanwhile: copied
  - **K5. The faces a pile still holds**, in the order of the catalogue (Flip 7's `deckCounts`, the public count of the draw pile). Meanwhile: copied
  - **K6. A step the clock plays while nobody is waited for** (the deal between two rounds as a system action). The contract suite says "the game is not over and waits for nobody" unless the deadline falls on one of its turns to play one (`conformance.ts`), `playOn` and `playUntil` stop when nobody is waited for (so does the preview's `turns`), and the takeover rig's `finishAlone` never plays a deadline. Meanwhile: point 21
  - **K7. Phases**: the stack of frames that `run` plays until a player is needed (Flip 7, Vengeance; already on `docs/engine/03-not-built-yet.md`). Meanwhile: Flip 7's, copied and extended

### The blocks
| Thing | Engine (the kit) | Table (`@pbgo/table`) | Standing |
| --- | --- | --- | --- |
| The 108 cards and their faces | `CATALOGUE`, `issueIds`, `reissueIds`, `keyOfId`, `faceOfId`, `facesOfIds`, `CardFace` | `Card`, with the Studio's faces under the catalogue's keys (`number-7`, `lucky-13`, `steal`, `minus-4`…) | Built |
| The draw pile, hidden, its size and the faces it still holds public | `deck`, top first; `shuffle`, `reshuffleDiscard`, `removeFrom` | `Pile`, Hit written over it (`ActionLabel`) | Built (K1 for the draw) |
| The discard pile, face up | `discard`, top first | `Pile` | Built |
| The line of each player, the Number cards in a row and the Modifier cards above them | `lines[seat]`, in the order the cards came | A `Zone` over a `row` in the frame of the seat, the Modifier cards a second row (Flip 7 keeps its modifiers in the row) | Built |
| The cards set aside in a Flip Four | `held` of the `flip` frame | A row beyond the line, as Flip 7's | Built |
| Hit and stay | `hit`, `stay`, `CANNOT_STAY`, `MUST_HIT`, `canStay` in the view | The draw pile pressed; Stay a `FloorButton`, dim when the view says no | Built |
| Who gets a card: a Modifier, a Just One More, a Flip Four, a Steal | `target`, `targetsOf`, `INVALID_TARGET` | A `Hotspot` over each player who can get it | Built |
| The card to take, the card to discard, the two cards to swap | `steal { card }`, `discard { card }`, `swap { cards }`, checked with `cleanChoice` and `cleanChoices` (`INVALID_CHOICE`) | The cards that can be chosen `interactive`, the first card of a Swap `selected` until the second is pressed (the board holds the half-made choice) | Built |
| A bust, a Flip 7 | `status`, `stats` | The BUST! sticker and the +15 badge of the Studio's `game` (`Picture`, `Stamp`) | Built |
| The rounds, the totals, the race to 200 | `rounds`, `sumRounds`, `roundsOutcome` (a tie plays on), `ranks` | `standings` in the HUD, the end screen of core | Built (K4) |
| The deal between two rounds | `deal` of the next Dealer (point 21) | The Dealer's board sends it after a moment, no button (`AUTO_DEAL_DELAY`, as Skyjo) | Built; a deal by the system is K6 |
| The Dealer, whose turn it is | `dealer`, `waitingFor`, `nextSeat`, `playerAt` | `PlayerSeat` and its crown, the ticker | Built |
| What happened | The events of `step`, `noteEvent` | The history (`useGameLog`), the pace of a move from its lines (`paceOf`, `useMoveClock`) | Built |
| The machine of a round | The stack of frames that `run` plays | | Gap K7 (phases), as Flip 7 |

### State, lean: ids and numbers
```ts
type State = {
  options: OptionValues      // targetScore, resolved
  seats: string[]            // player ids, clockwise: the player on the left of seat 3 is seat 4
  ids: number[]              // opaque ids, aligned with CATALOGUE (108)
  rng: number                // saved stream: the shuffles and the first Dealer
  idsRng: number             // saved side stream: the new ids of the cards shuffled back into the draw pile
  deck: number[]             // the draw pile, top first: the one hidden thing
  discard: number[]          // the discard pile, top first, face up
  dealer: number             // the seat of the Dealer of the round going on or, between two rounds, of the next one
  lines: number[][]          // by seat: the Number, Special and Modifier cards in front of the player, in the order they came
  status: Status[]           // by seat: "active" | "stayed" | "busted"
  stack: Frame[]             // what the round is busy with; empty between two rounds and once the game is over
  rounds: number[][]         // rounds[round][seat]: the score of every finished round; the totals come from it
  stats: { busts: number; flip7: number }[] // by seat, for the end screen
}
type Frame =
  | { kind: "deal"; given: number }                       // the opening deal: `given` players dealt so far (Flip 7's)
  | { kind: "turn"; seat: number; acted: boolean }         // `seat` hits or stays (Flip 7's)
  | { kind: "resolve"; seat: number; card: number }       // `seat` holds an Action or Modifier card and chooses where it goes (Flip 7's `target`)
  | { kind: "steal"; seat: number; card: number }         // `seat` was given the Steal `card` and picks the card to take
  | { kind: "more"; seat: number; card: number | null }    // a Just One More on `seat`: `card` until its card is taken, then `seat` stays once that card is resolved
  | { kind: "flip"; seat: number; card: number | null; remaining: number; held: number[] } // a Flip Four: `card` until its four cards are flipped, `held` the cards set aside
```
Derived, never stored: the totals, who leads, whether the game is over and who won, `waitingFor`, `progress`, the score of a line, whether a line busts or makes a Flip 7, whether a player may stay, who and what each card can reach, the faces left in the draw pile. Every id is in exactly one place (the draw pile, the discard pile, a line, the `card` or `held` of a frame). A line keeps the order its cards came in: a stolen card or a Modifier card goes at its end, and a swapped card takes the place of the one it replaces. Every order comes from an array of the state. The shuffles and the first Dealer come from `rng`, carried from step to step; the ids from a side stream of the seed (`sideSeed`), saved as `idsRng` since a reshuffle draws new ones (Flip 7 never saves it).

### Actions and refusals
`CLIENT_ACTIONS` = `hit`, `stay`, `target`, `steal`, `swap`, `discard`, `deal` (`satisfies` the `Action` union):
- `hit`, `stay`: the player of the turn
- `target { target }`: the player who holds a Modifier, a Just One More, a Flip Four or a Steal names the player it is played on
- `steal { card }`: the player the Steal was played on names the card they take
- `swap { cards: [a, b] }`: the player who holds the Swap names the two cards
- `discard { card }`: the player who holds the Discard names the card
- `deal`: between two rounds, the next Dealer deals (point 21; gone if the owner picks another way)

Checked in this order, as Flip 7's `perform`: the game is not over (`GAME_OVER`), the action is well formed (`INVALID_ACTION`), the game waits for the player (`NOT_YOUR_TURN`), the action is the one the game waits for (`INVALID_ACTION`), then its own rules: a player who cannot get the card (`INVALID_TARGET`), a card that cannot be taken, swapped or discarded, or two cards of one line (`INVALID_CHOICE`, with the kit's `cleanChoice` and `cleanChoices`), a stay with nothing in front of the player (`CANNOT_STAY`) or with The Zero in the line (`MUST_HIT`). The list, a comment for each code, is `VENGEANCE_ERROR_CODES` in `types.ts`; the two of the game's own, `CANNOT_STAY` and `MUST_HIT`, are what the binding lists in `ERROR_CODES`, their messages written in Sanity. A refusal leaves the state as it was.

### Events and the view
- Events (`VengeanceEvent`, plain data, ids and faces, no word; every one public): `round` (its number, the Dealer), `draw` (who, the card, `how`: `deal`, `hit`, `flip` for a Flip Four, `more` for a Just One More), `stay` (who, what the line is worth now), `play` (an Action or Modifier card played on a player: by whom, on whom, the card), `steal` (who took, from whom, the card), `swap` (who swapped, the two cards and the two players), `remove` (a Discard: by whom, from whom, the card), `unlucky` (the Unlucky 7 came: whose line, the cards it discarded), `bust` (who, the card that did it), `flip7` (who), `discarded` (cards that go to the discard pile with no effect: an Action card with no valid target, the cards set aside of a Flip Four that busted), `reshuffle`, `end` (the scores of the round), `over` (the winners). `setupStep` opens the log with the first round
- `PlayerView`, as Flip 7's: `me` (`null` for a spectator), `players` (by seat: `id`, `cards` (the line), `held` (the cards set aside of their Flip Four), `status`, `score` (what the line is worth if the round ended now), `total`), `standings` (each seat's total, the same for every viewer), `dealer`, `deck` (`size` and the `counts` of each face it still holds), `discard` (top first), `round`, `rounds`, `target`, `phase`, `results`
- `phase`: `turn` (`player`, `canStay`), `target` (`player`, `card`, `targets`: the players who can get it, in seat order), `steal` (`player`, `card`, `cards`: the ids they may take), `swap` (`player`, `card`, `cards`: the ids that may be swapped, any two of two different lines), `discard` (`player`, `card`, `cards`), `between` (`dealer`), `over`
- `Results`: the totals, best first, players with the same total sharing a rank (1, 2, 2, 4); the winner is the one the rules name; `detail` has Flip 7's four lines, `scoreLines`: `rounds`, `bestRound`, `flip7`, `busts`
- `progress`: the best total over the score to reach, from 0 to 100, as Flip 7's

### Absent player
`autoPlayFor` plays the simplest legal step, always the same for the same state (no random number), and `NOT_WAITING` for anybody the game does not wait for:
- On a turn: they stay when they may (a card in front of them and no Zero), else they hit (Flip 7's)
- A Modifier, a Just One More or a Flip Four: on the next player clockwise who can get it, the holder last (as Flip 7 gives a Flip Three)
- A Steal: they use it themselves when they can, else it goes to the next player clockwise who can; the card they take is the first, clockwise from them and in the order of each line, that does not make them bust, else the first
- A Discard: the first card of the next line clockwise that holds one, the holder's own line last
- A Swap: the first card of each of the first two lines clockwise from the holder that hold one, the holder's own line last
- Between two rounds: they deal (point 21)

### Options and words
- `targetScore`, Flip 7's: 200 by default (the booklet), 50 to 500 in steps of 50; a lower one makes a shorter game (question 2). Nothing else: no Brutal Mode, no aid
- The engine names no text: the words of the option (`option.targetScore.label`, `option.targetScore.help`) and of the four lines of the score (`score.rounds`, `score.bestRound`, `score.flip7`, `score.busts`) are the `engineTexts` of the game's Sanity `texts`, Flip 7's words to begin with; seeding them is the next steps' (see the end of the plan)

### Tests
`pnpm --filter @flip-7-vengeance/engine test` and `typecheck` (18 files, 238 tests), in the layers of `docs/engine/04-build-a-game/06-testing.md`, each rule with its page of the booklet (or the FAQ, or the open point) in the sentence of the test: `catalogue` (pp. 2–3: 108 cards, the kinds, the copies, the keys of the Studio), `scoring` (pp. 6, 8, 12: the booklet's example 48, 24, 20, 35; ÷2 rounded down, never below 0, 15 more, The Zero with and without a Flip 7), `setup` (p. 4: the shuffle, the first Dealer from the seed, the first round dealt, `INVALID_PLAYERS` at 2 and 9), `deal` (pp. 4–5: the order, a card resolved at once, a player out before the deal reaches them), `turns` (pp. 3, 5: one hit or one stay, the order, the players out skipped, `CANNOT_STAY`, `MUST_HIT`, refusals by code on a frozen state), `bust` (pp. 1, 3, 9: the Lucky 13 either way round, a third 13, two 13s left after a Swap), `special` (pp. 8–9: The Zero, the Unlucky 7 in a line and in a Flip Four, the Lucky 13), `modifiers` (pp. 11–12), `just-one-more`, `flip-four`, `steal`, `swap`, `discard` (pp. 9–11, the FAQ and open points 9 to 15; a `bust` file of the plan is in `scoring` and `turns`), `rounds` (pp. 5–7: the two ends of a round, the players still active at a Flip 7, the next Dealer, the draw pile running out with new ids, the tie that plays on), `view` (every seat, a spectator and a stranger: no id of the draw pile in a view or in the lines of the log, `standings`), `autoplay`, `debug`, `game` (the definition, the list of the codes, `step` against `apply`, `progress`) and `simulation` (3 to 8 players to the end, random legal moves and careful ones, absent players: after every move each of the 108 ids in one place, the statuses that the lines say, no Flip 7 left standing, a stored copy of the state that plays the same, junk refused with a code of the list, and the scores of every round written again from the names of the faces). The binding runs the contract suite (`src/conformance.test.ts`, `secretsFor`: the draw pile) and the takeover (`src/takeover.test.ts`, the score to reach at 50 so that a game ends fast); `content/parity/engine.test.ts` keeps the Studio's 27 cards, their categories, keys, order and copies equal to the engine's catalogue, as Flip 7's does.

### Debug commands (`debug.ts`, for the board's panel and its sandbox, `/flip-7-vengeance/preview/play?scenario=<name>`)
Each moves cards, never makes one up, and acts between two plays, when a player has to hit or stay: `turn` (the turn played out), `over` (the game played to its end), `bustOnTop` (the next card busts the player of the turn), `flip7` (six Number cards in their line and a seventh on top), and the next card on top for each card that acts: `zeroOnTop`, `unlucky7OnTop`, `lucky13OnTop`, `justOneMoreOnTop`, `flipFourOnTop`, `swapOnTop`, `stealOnTop`, `discardOnTop`, `divideOnTop` (the ÷2)

### Slices (three commits on the one branch `gam-79-flip-7-vengeance-engine`, cut from `main`, each with its tests green; one pull request at the end, opened on the owner's yes)
1. **The box and the skeleton.** The template's demo leaves: its engine (`packages/engine/src/demo`) and its board in the binding (`src/components`), drawn for the demo's types; `src/ui.tsx` exports `Logo` alone until `engine-board` draws this game's board. The engine: `types`, `catalogue`, `options`, `scoring` (the whole of the booklet's), `machine`, `round` (the deal, the turns, the bust with the Lucky 13, the Flip 7 with the two 13s, a Modifier card played on a player, the end of a round, the next Dealer, the draw pile running out with new ids), `actions` (`hit`, `stay` with `CANNOT_STAY`, `target`, `deal`), `setup`, `results`, `view`, `autoplay`, `game` (with `step`, `progress`, `scoreLines`, `standings`), `index`, and their tests with the simulation. Reduced rules until slice 2: an Action card flipped is discarded with no effect, The Zero only scores 0, the Unlucky 7 is a plain 7. The binding: `src/conformance.test.ts` and `src/takeover.test.ts` adapted, `ERROR_CODES` with `CANNOT_STAY`; `content/parity/engine.test.ts` with its `tsconfig.json` and the typecheck of the binding. A whole game is played by the engine itself; `pnpm check:game flip-7-vengeance --stage engine` passes from here
2. **The cards that act**, a file and a test each: The Zero (`MUST_HIT`) and the Unlucky 7 (`special.ts`), Just One More, Flip Four (the cards set aside, the bust, the Flip 7, the Unlucky 7 in it, the resolution after), Steal, Swap, Discard, an Action card with no valid target; the absent player's choice for each; `MUST_HIT` in `ERROR_CODES`; the simulation over every card
3. **The debug commands, and the plan brought up to what was built**: what was coded and what the owner decided, the friction, the gaps, the next step; `pnpm check:game flip-7-vengeance --stage engine` exits 0 with `up to date` at ok
- All three are done. The code differs from the plan in its files only: the Unlucky 7 is in `line.ts` and The Zero in `machine.ts` (`stayRefusal`) and `scoring.ts`, where the plan had a `special.ts`, so that the modules stay a chain with no cycle (`machine` ← `line` ← `effects` ← `round` ← `actions`)
- The pull request says what was checked and, since there is no board yet, gives as the preview of this step a few whole games played by the engine; four were played on 2026-12-05: 3 players with random legal moves, 15 rounds, won at 209 against 208 (8 busts, 2 Just One More, 2 Flip Four, a Steal, 2 Swaps, 2 Discards, a reshuffle); 5 players, 10 rounds, won at 222 (10 busts, a Flip 7); 8 players, 13 rounds, won at 209 against 207 (21 busts, 6 Steals, 6 Swaps, 6 Discards, 2 Unlucky 7s, 2 reshuffles); 4 players all played by `autoPlayFor`, 16 rounds, won at 210. The playable preview, `/flip-7-vengeance/preview/play` with the scenarios above, comes with `engine-board`

### Friction (found while planning and building)
- Flip 7's reshuffle keeps the ids: a card seen face up goes back into the draw pile under the id it was seen with. Nothing leaks (no view shows an id of the draw pile, and the order is random), but a step that discards a card and then reshuffles writes in its log an id that is then in the draw pile, which the contract suite's `secretsFor` calls a leak. Vengeance discards far more cards during a round (the Action cards, a Discard, an Unlucky 7, a Flip Four that busts), so it gives new ids (K1); for Flip 7, an issue of its own
- The template's binding comes with a demo board drawn for the demo engine's types, so replacing the engine breaks the binding's typecheck: the engine step takes the demo board out (slice 1). The skill's "run the contract suite from the engine package while the binding does not exist" reads as a binding with no board; a game made from today's template has one, and its two tests, which slice 1 adapts in place
- The deal between two rounds as a system action is the kit's gap K6; Flip 7's engine is the base of point 21 meanwhile
- A card is chosen with the shared `INVALID_CHOICE` ("This choice isn't available") and a player with `INVALID_TARGET` ("You can't choose this player"): no code of the game's own for either
- The junk the contract suite sends uses fixed field names (`card`, `cards`, `target`…): the actions take `target`, `card` and `cards` so that it reaches them
- The template's `src/runtime.tsx` imports the demo board as well as `src/ui.tsx` does: taking the board out meant binding the logo alone there too
- `cleanChoices` gives the chosen cards back in the order of the options, so the two cards of a Swap are said in seat order, whatever the order a client sent them in (the `swap` event and `swapCards`)
- A view lists the cards a Swap may exchange without the line each is in: the board finds it in the players' lines, as the binding's takeover test does
- The kit's `playOn` and `playUntil` stop at the deal between two rounds only because the next Dealer is waited for (point 21); with a deal by the system (K6) they would stop there

### The next step needs (`engine-board`)
The binding already exports `GAME` and has its three tests green, and `ERROR_CODES` lists `CANNOT_STAY` and `MUST_HIT`: their messages are still to be seeded (`errorMessages` of `content/data/texts.ts`, French and English from the booklets' words, with the parity test of the seed against `ERROR_CODES`). The words of the option and of the four score lines in the game's Sanity (`engineTexts`, Flip 7's to begin with, with their parity against `engineTextKeys(GAME)`). The board, made from Flip 7's: the line with the Modifier cards above the Number cards, the cards set aside of a Flip Four, the choices of a player (a `Hotspot` for a player, the cards themselves for a Steal, a Swap or a Discard), the BUST! sticker and the +15 badge, the deal of point 21 sent by the Dealer's board with no button (`AUTO_DEAL_DELAY`), the words of the Board tab for the new cards, its `check-board.config.mjs`, and the debug commands above as the scenarios of its sandbox

## Assets
Pictures and sounds live in the game's Sanity project, never in the repo: `apps/web/public` holds the platform's own files only (`favicon.ico`), and `registry.test.ts` fails on any other file there, so a game has no folder in it and no `asset()`. Sources (PDF, PSD, HD visuals) go in `games/<slug>/assets/`, ignored by git.

## Admin UI
- `/gamemaster` (every game's admin, `/gamemaster/<slug>/...`) uses the PBGO platform design system (black and white, dark only, Geist, shadcn preset `beEgoY8u` adapted), scoped by the `.platform` class. The reference of every token and component is the design docs, `/docs/design` (`docs/design/` at the repo root)
- Components live in the shared package `@pbgo/ui/platform/*` (`packages/ui/src/platform`), the game's in `@pbgo/ui/game/*`. To add one: `pnpm dlx shadcn@latest add <comp>`, move it to `packages/ui/src/platform` (or `game`), replace the `@/lib/utils` imports with `../utils`, and keep it dark-only and token-only (no `dark:` variant, no colour, font or size of its own; see `docs/design/01-guidelines/01-principles.md` at the repo root)
- The board and the screens around it keep the game's theme (colors and fonts set in Admin › Visual)

## In-game UI
Ticker, announcements, takeover pill, chat, players list, menu of the game, seat label and game over are shared: same markup and logic for every game (`@pbgo/core/components/game`). The announcements, the takeover pill, the seat label and the end screen (`GameOverCard`: how it ended for the player, the podium, the scores in a table with the statistics and the history in tabs when the board gives its `history` to `<GameOver history={history} />`, "Continue" and "Rematch") are the table's: drawn in the game's own look and tuned by `UI_THEME`. The ticker, the list of the players with their scores and the chat are around the table: drawn in the game's look from its skin, with no group of `UI_THEME`; they read the view (`standings` for the scores). The menu of the game is in the social dock, the one island of the platform's look.
- Through `UI_THEME` (optional, exported by `src/index.ts`, type `UiTheme` of `@pbgo/core/lib/binding`): `motion` (`"calm"` by default, `"lively"` adds confetti, springs and the emoji burst), `announcement` (`font`, `color`, `outline`, `shadow`, `veil`, `rule`, `confetti`), `seat` (`shape`, `ring`, `font`, `name`), `gameOver` (`surface`, `border`, `radius`, `ink`, `accent`; `frame` is no longer read). CSS values, `var(--…)` works
- The look is still the template's "paper & ink" (`src/lib/ui-theme.ts`, `THEME` of `src/lib/skin.ts`, `src/styles.css`) until the board's step gives the game its own from the official material. Colours saved in the gamemaster (Sanity `settings`) override these code defaults
- Never fork or restyle one of these components, and never override their CSS from the game: ask for a field in `UiTheme` instead
- The board is drawn behind the platform's start screen (PLT-107): `BoardProps` gives it `held` (hold the opening, the camera's entrance and the first announcement, until it turns false), `onLoaded` (call it once the board is drawn and its pictures are in: the player is then ready once they have pressed the button of the screen too) and `onProgress` (how far it is, 0 to 1, for the collective bar). A board on the shared `Table` passes `held` and `onLoaded` to it, and one that loads pictures without suspending calls `onLoaded` and `onProgress` itself
- The board's own overlays use the variant `short` (`@media (max-height: 30rem)`, keyed on height) for a phone held sideways, and `useMotion()` (`@pbgo/core/lib/use-motion`) before any `motion/react` animation: reduced motion means fades only
- New player-facing labels of the shared UI are `UI_TEXTS` keys of `@pbgo/studio-kit`, written in English (`ENGLISH_ONLY_TEXTS`) until the language pass translates them, never text in a component
- A player's name on the board is the shared seat label: `SeatLabel` in the DOM, `PlayerSeat` of `@pbgo/table` on the table (it paints the same avatar with `SeatAvatarMesh`), with `imageUrl` for an account picture later (PLT-13)
- The reference is `/docs/design/in-game` (`docs/design/04-in-game/` at the repo root)

## Tech stack
- Next.js 16 (App Router, React 19), Tailwind 4, shadcn/ui, motion, sonner
- Table: three + @react-three/fiber + drei, the table and the cards are the shared `Table` and `Card` of `@pbgo/table`, leva settings (debug panel `Shift+D` or `?debug`, never on the production deployment)
- Realtime: Supabase (Postgres + Realtime broadcast), authoritative logic on the server (Next.js API routes of apps/web)
- Sanity (standalone studio `apps/studio`) for texts and media; the rules are a link to the publisher's PDF, per language, in `settings` (Gamemaster › Mechanics)
- Vitest for the engine · pnpm workspaces · Vercel

## Turns and absent players
- `waitingFor(state)`: ids of the players the game waits for, in seat order, no duplicates; here always one player, none when the game is over. **Public**: the server sends it to every viewer, so never drop a player from it when that would reveal something hidden
- `autoPlayFor(state, playerId, at?)`: completes the current step of that one player. Legal, deterministic (seeded streams only, no `Math.random` or `Date.now`), `EngineError("NOT_WAITING")` if they are not waiting. The server uses it for an absent player, and `at` is the time it plays it at
- Absent player (core): after `settings.turnTimeout` without a move, the present players vote per absent player (`POST /api/<slug>/games/<code>/takeover`, `StalledTurn`); a player is played for once every other member seen in the last 75 s voted for them. A player who leaves a game in progress is played for by the server from then on. The game has nothing else to write
- Board: `<Ticker waitingFor={game.waitingFor} prompt={…} …/>` (`prompt` is what to do now: one sentence in the game's words while the viewer has something to do, `null` when not; the table writes no sentence) and `<StalledTurn onUpdate={onUpdate} />`; a player can leave `waitingFor` without acting (someone played for them), so the board follows the view. The state is `jsonb`: never take an order from the keys of an object, take it from an array
- Details and rationale: `template/docs/GAME_GUIDE.md` (section 2), `docs/engine/01-the-game/03-turns.md`

## Supabase (realtime)
- One Supabase project for every game: table `games` with a `game` column (the slug), primary key `(game, code)`; RLS on without policies, only the server (secret key) reads and writes it
- `state` = the engine's full state (secret); clients only get `GAME.view(state, playerId)` through `GET /api/<slug>/games/<code>`
- After each write, the server broadcasts `update` on `game:<slug>:<code>`; the client refetches
- Player identity = httpOnly cookie `<slug>_player`, which holds a secret that only the server reads; the player id of the engine, the views and the table (`PlayerInfo.id`, `playerId`, `meId`) is a hash of it, public and safe to put in the state (`@pbgo/core/server/player-id`)
- Presence: the server writes a per-player last-seen timestamp (`games.seen`, throttled) on reads and writes; the takeover only counts members seen in the last 75 s
- Routes: `POST /api/<slug>/games`, `GET /api/<slug>/games/<code>`, `POST .../join|leave|options|start|ready|action|replay|takeover|tick|chat|debug`

## Sanity
- The game's project id is in the `@pbgo/games` registry (`sanityProjectId`), the dataset is `production`
- Admin writes use `SANITY_API_WRITE_TOKEN_<SLUG>` (`6-nimmt` → `SANITY_API_WRITE_TOKEN_6_NIMMT`), set in `apps/web/.env.local` and on Vercel
- The game's own content types: schemas in `apps/studio/schemaTypes`, queries in `src/sanity/`, then `pnpm --filter <slug>-studio typegen` (writes `src/sanity/types.ts`)
- Cards that come in kinds are one document type per kind (a list of its own in the Studio, `collections` of `sanity.config.ts`), never one type with a `kind` field; the `key` is the simplest name within the kind, ids are `<category>-card-<key>`. See "Language & naming" of `docs/GAME_GUIDE.md`

## Content (Sanity)
30 documents, written by the seed as drafts on 2026-11-29 at the owner's yes (GAM-77), with the hosted Studio deployed the same day; the owner publishes them in the Studio: Flip 7's model (`games/flip-7`, its Content section), with one more list for the Special Number cards.
- 27 cards in four categories, one document type and one list each, `<category>-card-<key>`: 13 `numberCard` (`1` … `13`, as many copies as the figure but six 7s and twelve 13s), 3 `specialCard` (`zero`, `unlucky-7`, `lucky-13`, one each), 5 `actionCard` (`just-one-more`, `flip-four`, `swap`, `steal`, `discard`, two each) and 6 `modifierCard` (`minus-2` … `minus-10`, `divide-2`, one each): 108 cards. The fields, in the order of the form: the English game key (a dropdown), its place in the category (`order`, read-only), a name for the cards named by words (the special numbers and the action cards), the `quantity` and last the visual. No Effect or Rule field, no `kind` (the category says it), no description under a field
- The keys are the contract the engine takes on, as Flip 7's: a number is `number-<n>` in the engine's catalogue and `<n>` in its list (`engineKeyOf`), every other card keeps its key; append only, never rename. Once the engine exists, `content/parity/engine.test.ts` (Flip 7's model) holds the seed to it
- Names: English from the English booklet, French from the French booklet (`_ASSETS/catalog/games/flip-7/_EXPANSIONS/flip-7-vengeance/rules/flip7_vengeance_regles_fr.pdf`): The Zero / Le Zéro, Unlucky 7 / 7 Porte-malheur, Lucky 13 / 13 Porte-bonheur, Just One More / Juste une dernière, Flip Four / Quatre à la suite, Swap / Échange, Steal / Vol, Discard / Défausse. Spanish and German have no source and stay empty (16 gaps, listed by `content/data/schema.test.ts`): the board reads the English
- `game` (empty until the art: Flip 7's six pictures in its three tabs, Board with the mat, the BUST! sticker and the +15 badge, Card backs, Box), `settings` (the catalog's description word for word in the four languages, the credits Eric Olsen and Alyssa Swatek, the publisher The Op Games and its link; the two rulebooks that `pnpm game-rules` put in the draft are left alone) and `texts`, whose Board tab holds Flip 7's words of the board that this game keeps: 22 of its 28, word for word in the four languages, its six of the Freeze, the Flip Three and the Second Chance left out; the new cards get their words with the board. Two of them read as Flip 7 plays, for the owner to look at: `eventStay` says the player banks their points, where here a stay banks nothing before the end of the round, and `busted` and `eventBust` say "doublon" in French, where this game's French booklet says "sauter". The words of the engine come after the engine, the victory phrases at go-live
- `pnpm --filter @pbgo-game/flip-7-vengeance content:seed --dry-run` shows what would change, `--apply` writes the drafts; nothing is published from code, the owner publishes in the Studio. The token is `SANITY_API_WRITE_TOKEN_FLIP_7_VENGEANCE`. `pnpm --filter @pbgo-game/flip-7-vengeance test` and `typecheck` cover `content/` (no network, nothing written)
- Art: 34 slots (`content/data/art-manifest.ts`, the table of `docs/content-pipeline.md`): the 27 faces under the key of the engine's catalogue (`number-7`, `lucky-13`, `steal`, `minus-4`…; `7.png` and the owner's file names, `CARD_NUMBER_07.svg` and the like, also work), then the card back, the bust sticker, the bonus badge, the box front and back, the mat and the logo, placed with an absolute `--art-dir` (step 7, `game-assets`)

## Principles
- The server is the only source of truth; each player only gets a filtered view
- The game's rules live in the engine only
- `debug` is off in production unless `DEBUG_GAMES=1`

## Commits
Gitmoji format: `<emoji>(<slug>): <description>`

Commit often, one commit per significant feature.
