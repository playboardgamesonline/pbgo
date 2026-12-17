# Pili Pili · Play Board Games Online

Pili Pili, served by `apps/web` at `/pili-pili` (not live: playable outside production only). Created from `template/` by `pnpm new-game` (GAM-162). 2 to 8 players, ATM Gaming's multilingual edition (2025). The rules spec is `docs/games/pili-pili/rules.md`: the base game with its 36 Mission cards, and the booklet's first game (no mission, five cards) as a table option.

## Status
- Rules spec: `docs/games/pili-pili/rules.md` (draft; its open points are still marked "to validate" there)
- Engine (`engine-rules`): **written**, see "Engine" below. The owner asked for an autonomous run on 2026-12-16: the plan was written here and coded at once, with the reading the spec proposes for each open point. `pnpm check:game pili-pili --stage engine` passes every engine check; the scaffold stage fails only on the Sanity project, which `game-new` (`pnpm go-live`) has not made yet
- Binding: `GAME` and `ERROR_CODES` are wired and the three tests of `src` pass (conformance, takeover, error codes)
- Board (`engine-board`): **written** on the kit (2026-12-17), see "Board" below. `pnpm check:game pili-pili --stage board` passes every check but the Sanity project
- Next: the Sanity project and its content (`game-new`'s `pnpm go-live`, then `game-sanity-create`, which seeds the words listed under "Words" below and `WORD_FIELDS`, in the shapes of "What the board reads from Sanity")

## Structure
- `package.json` — `@pbgo-game/pili-pili`, the binding package that `@pbgo/games` loads on demand
  - `src/index.ts` — shared by the server and the client: the engine (`GAME`), the site constants, the skin, `UI_THEME`, `SOUNDS`
  - `src/lib/site.ts` — `SLUG`, name, keywords, author, contact, `ERROR_CODES` (the four own codes: `BET_TOTAL`, `BET_FORBIDDEN`, `BET_COPY`, `HIGHEST_OR_LOWEST`)
  - `src/conformance.test.ts` (the contract of an engine, with `secretsFor` written again from the spec's "Who sees what") · `src/takeover.test.ts` (three players, two never come back, at four seeds) · `src/error-codes.test.ts`
  - `src/ui.tsx`, `src/runtime.tsx`, `src/server.ts` — as the template made them
  - `src/components/game/game.tsx` — the screen around the table: ticker, announcements, moments of information, debug folders, the end screen
  - `src/components/board/` — the board on `@pbgo/table`: `scene.tsx`, `layout.ts`, `camera.ts`, `textures.ts`, `turn.ts` (the presses, tested in `turn.test.ts`), `pacing.ts`
  - `src/lib/words.ts`, `src/lib/catalog.ts`, `src/lib/history.ts`, `src/sanity/` — the board's words, the catalog that `loadGameData` (`src/server.ts`) reads from Sanity, and the sentences of the history
- `packages/engine` — `@pili-pili/engine`, the engine (pure TypeScript on `@pbgo/engine-kit`, Vitest): `catalogue.ts` (the 56 cards), `missions.ts` (the 36 Mission cards), `options.ts`, `types.ts`, `machine.ts` (`open` / `close`, the mission's rules, the bets allowed, the trick's winner, what a hand may play, the tricks and Pilis, `waitingFor`, `progress`), `round.ts` (the deal, what a mission does after the bets, the passes, a card placed, a trick taken, the swap, the score), `actions.ts` (one function per action, `step`), `autoplay.ts`, `view.ts`, `results.ts`, `setup.ts`, `debug.ts`, `game.ts`, `index.ts`, and a test file for each layer (`test-utils.ts` rigs a table from the names of the cards: `layout`, and holds the model of the booklet). `pnpm --filter @pili-pili/engine test` and `typecheck`
- `apps/studio` — `pili-pili-studio`, the template's Studio, not yet given a project

## Glossary (booklet → code)
pli → `trick` · pari / annonce → `bet` · Pili (carte piment) → `pili` (a penalty point) · Mission → `mission` · Mission Expert → `expert` · Joker → `joker` · donneur → `dealer` · manche → `round` · défausse (cartes mises de côté) → `deck` · partenaire → `partner` · échange → `swap` · passer des cartes → `pass` · numéros chauds → `hot` · regard (les secondes pour voir sa main) → `look`

## Engine

### The questions and the defaults taken (no gate: the owner's autonomous run)
1. **Rules**: the base game with the 36 Mission cards; the first game of the booklet is the option `missions: "none"`. Nothing of Pili Pili: Extra Spicy.
2. **Table**: 2 to 8 (p. 1); eight hands of seven cards are the 56 cards.
3. **Who sees what**: what a real table shows (below).
4. **Who is waited for**: the bets one after the other from the dealer; the tricks one player at a time from the leader; every player at once where a mission says so (Pass, Partner, Together, the two cards of a Swap).
5. **Time**: the look of Three seconds (3 s) and Blind (5 s) is the table's clock; the break between two rounds is the kit's (`startBreak`, 3 s of count and the 6 s to read), so the next round is dealt by itself. No other clock.
6. **The end**: after the round in which a player reaches 6 Pilis; the fewest Pilis win, shared on a tie, the others placed by their Pilis.
7. **Where the booklet is silent**: the readings the spec proposes, every one (below).
8. **Options**: `missions`: `all` (default) | `standard` | `none`. No aid.

### Rules as coded (booklet pages as printed, the cover p. 1)
- Setup: one deck of 55 numbered cards and the Joker; the Mission pile shuffled from the table's set; a random first dealer; the deal passes clockwise each round (p. 4).
- Each round: the top Mission card is turned over (none with `missions: "none"`), its number of cards dealt to each player, the rest set aside; hands are kept sorted by number, the Joker last (p. 4).
- Bets: the dealer first, then clockwise, each public as it is made; from 0 to the tricks of the round; the last bettor may not make the total equal to the tricks (p. 4). No bet of 1 / No bet of 0 forbid their number (p. 14); No copy forbids the previous bettor's bet (p. 18). The total rule gives way if it would leave no bet (no card of the box does that).
- Tricks: the dealer leads the first, the winner the next; any card may be played; the highest value wins; the Joker takes the value 0 to 56 its player gives it as it is played (p. 5).
- Penalty: one Pili per trick between the bet and the tricks won (p. 5).
- The missions (pp. 14–19), each a `kind` in `missions.ts`: `pass` (N cards chosen at once after the bets, to the next player in the arrow's direction), `pass-hand` (the whole hand, automatic), `no-bet`, `forehead`, `one-more` (each draws the top card of the cards set aside after the bets, in the order of the table from the dealer; bets 0 to 3, total ≠ 3), `face-up`, `bet-kept` (a bet won exactly gives back as many Pilis), `together` (every trick played at once; the cards are turned over in the order of the table from the leader), `reversed`, `three-seconds`, `first-last` (+1 to the winners of the first and the last trick), `blind`, `no-copy`, `partner` (each picks another player at once after the bets; one's Pilis plus the partner's own), `high-low`, `hot` (+1 per trick won that holds one of the six numbers), `swap` (after every trick but the last the winner picks a player, then both choose at once the card they give).

### What the booklet leaves open (every reading the spec's, coded as proposed)
- Arrows: clockwise = the next seat (`cw`), counter-clockwise = the seat before (`ccw`).
- One more card: bets 0 to 3, the total may not be 3.
- A Joker equal to a numbered card loses the tie, whichever came first.
- Reversed: the Joker's value is reversed too (0 the strongest).
- Highest or lowest: the Joker may always be played; the rule reads the numbered cards.
- Hot numbers: only printed numbers count (not a Joker's value); one Pili per trick, however many hot numbers it holds.
- Forehead: each player sees the others' hands, not their own, during the whole of the bets; after them their own only. A spectator sees no hand.
- Three seconds: the hand is shown for the look, hidden while the bets are made once the look is over, shown again for the tricks.
- Blind: the hand is shown for the look, then hidden to the end of the round; it stays sorted by number (the Joker last) and the player plays a card by its place (its id; the view gives the ids with no face).
- The look online (both missions): the hands are shown when the round is dealt; the table's clock hides them (`hide`, a system action). Bets may be made while the look runs. The look ends with the last bet in any case. With no time known (a test, a table started by the rig) the look ends with the first bet. The first round's clock starts in `begin`, when the table goes live.
- Swap: none after the last trick; any card may be given, the Joker too; the winner leads the next trick after the swap.
- Partner: another player only (`INVALID_TARGET` for oneself); the picks are shown once all are in.
- Bet kept, Pilis back: a total never goes under 0.
- The Mission pile is shuffled anew from the table's set when empty; the Pili supply has no limit; a tie for the fewest Pilis is a shared win; the first dealer is random.

### Who sees what
Each hand is its owner's only, but: Forehead (during the bets the others' hands to every player, not one's own), Cards face up (every hand to everybody, spectators included, once the bets are in), Three seconds and Blind (one's own hidden as above). Public: the mission, the bets as made, the trick going on and the last trick until the next card, the tricks won, the Pilis, the score sheet, who has chosen in a simultaneous step (never what). Hidden from everybody: the cards set aside, the order of the Mission pile. A card passed, drawn or swapped: its face is in the log for the two players only (`passed`, `drawn`, `swapped` carry keys, `masked` for the others).

### The blocks
| Thing | Kit block |
| --- | --- |
| Cards, opaque ids reissued each round | `issueIds`, `keyOfId`, `faceOfId`, `facesOfIds`, `shuffle`, `deal`, `removeFrom` |
| Simultaneous steps (pass, partner, together, give) | `Submissions`, `submit`, `pendingSubmissions`, `allSubmitted`, `revealSubmissions` |
| Who wins a trick | `trickWinner` (one suit for every card, the strength as rank, `beats` for the Joker's tie) |
| Turn order | `playOrder` |
| Answers | `cleanNumber` (bets, the Joker's value), `cleanChoices` (cards to pass) |
| Look clock | `startTimer`, `systemAction` |
| Break between rounds | `startBreak`, `breakDeadline`, `isNextRound` |
| Totals, ranks | `sumRounds`, `leaders`, `ranks` (`"low"`) |
| Debug | `playUntil`, `playOn` |

### State (ids and numbers)
`options`, `seats`, `ids`, `rng`, `idsRng`, `round`, `dealer`, `missions` (the pile, indexes of `MISSION_KEYS`), `mission` (index or `null`), `stage` (`bet` | `pass` | `partner` | `play` | `pick` | `give` | `scored`), `look`, `lookClock?`, `break?`, `hands`, `deck`, `bets` (by seat), `passes`, `partners`, `together`, `trick` (`{ seat, card, value? }`), `taken`, `swapWith`, `gives`, `sheet` (`{ mission, bets, tricks, pilis }` by round: `pilis` is what the round gave, after the clamp at 0).

### Actions and refusals
Client actions: `bet { amount }`, `pass { cards }`, `partner { target }`, `play { card, value? }`, `swap { target }`, `give { card }`, `deal` (between rounds with no clock). The clock's: `hide`, `nextRound`. Own codes: `BET_TOTAL`, `BET_FORBIDDEN`, `BET_COPY`, `HIGHEST_OR_LOWEST`; the rest are shared (`NOT_YOUR_TURN`, `INVALID_NUMBER`, `INVALID_CHOICE`, `INVALID_TARGET`, `UNKNOWN_CARD`, `INVALID_PHASE`…). A player may change their choice in a simultaneous step until the last one is in.

### The view the board draws (`PlayerView`)
- `phase`: `bet { player, allowed }` · `pass { count, direction }` · `partner` · `play { player }` (`null` with Together: everybody in `waitingFor`) · `pick { player }` · `give { players }` · `between { dealer, clock }` · `over`.
- `me`: `hand` (`{ id, type }`, `type: null` while a mission hides it), `playable`, `bets` (the allowed bets on one's turn), `passing`, `partner`, `chosen` (Together), `giving` (Swap).
- `players[]`: `cards`, `bet` (as made), `tricks`, `pilis`, `hand` (faces when the viewer may see that hand: Forehead, Cards face up; never one's own), `partner` (once all picked), `ready` (has chosen in the simultaneous step).
- `mission` (`{ key, kind, deal, expert, count?, direction?, forbidden?, numbers? }` or `null`), `cards` (dealt), `tricks` (to play), `dealer`, `leader`, `look` (`{ seconds }` while the look runs, `seconds: null` with no clock), `trick`, `lastTrick { plays, winner }`, `sheet`, `standings` (Pilis, the fewer the better), `results`.
- The log (`PiliPiliEvent`): `round`, `hidden`, `bet`, `passed`, `drawn`, `chose`, `partners`, `play`, `trick` (`hot`), `swap`, `swapped`, `scored`, `over`.

### Absent player (`autoplay.ts`)
No bots: autoplay only plays the seat of a player the takeover or the clock plays for. A bet: the cards of 40 or more (16 or less with Reversed) and the Joker, the nearest allowed bet; a card: the strongest while a trick is wanted (the Joker at 56, 0 with Reversed), the weakest once not (the Joker at its weakest value); cards to pass or give: the weakest while tricks are wanted, else the strongest; a partner or a player to swap with: the next seat clockwise; between rounds with no clock: the deal.

### Debug commands (`debug.ts`): the board's panel and the sandbox, `/pili-pili/preview/play?scenario=<name>`
`turn`, `bets`, `trick`, `round`, `over`, `closeToEnd` (played on to the bets of a round where a player has 4 Pilis), `jokerInHand` (the Joker to the player who bets or plays next), and one per kind of mission, which deals the round going on again with it (the next round between two rounds), whatever the option: `passOne`, `passTwo`, `passThree`, `passHand`, `noBetOne`, `noBetZero`, `forehead`, `oneMoreCard`, `faceUp`, `betKept`, `together`, `reversed`, `threeSeconds`, `firstAndLast`, `blind`, `noCopy`, `partner`, `highestOrLowest`, `hotNumbers`, `swap`, `noMission`. A mission dealt by a command has no look clock (no time is known): its look ends with the first bet.

### Tests (`packages/engine/src`)
`catalogue` (the box and the 36 cards against the spec), `setup`, `bets`, `trick`, `missions` (every mission, the score, the end, the break, the look and its clock), `view` (who sees what), `autoplay`, `debug`, `game` (the definition, the text keys, progress), `simulation` (whole games at 2 to 8 players, each set of missions, with and without clocks, every move checked against the invariants and the model of the booklet; every mission kind is met).

### Words (for `game-sanity-create`: the seed of `texts`, French the booklet's, English the base)
| Key | fr | en |
| --- | --- | --- |
| `option.missions.label` | Missions | Missions |
| `option.missions.help` | Toutes les cartes Mission, les standard seulement, ou aucune : cinq cartes à chaque manche, comme la première partie du livret. | Every Mission card, the standard ones only, or none: five cards each round, as in the booklet's first game. |
| `option.missions.choice.all` | Toutes | All |
| `option.missions.choice.standard` | Standard | Standard |
| `option.missions.choice.none` | Aucune | None |
| `score.missed` | Plis ratés | Tricks missed |
| `score.missions` | Pilis des missions | Mission Pilis |
| `score.made` | Paris réussis | Bets made |
| error `BET_TOTAL` | Le total des paris ne peut pas être égal au nombre de plis. | The bets may not add up to the number of tricks. |
| error `BET_FORBIDDEN` | La mission interdit ce pari. | The mission forbids that bet. |
| error `BET_COPY` | Vous ne pouvez pas parier comme le joueur précédent. | You can't bet the same as the player before you. |
| error `HIGHEST_OR_LOWEST` | Jouez la carte la plus haute ou la plus basse de votre main. | Play the highest or the lowest card of your hand. |
The content folder (`content/data/texts.ts` and its parity test against `engineTextKeys(GAME)` and `ERROR_CODES`) does not exist yet: the template has none, and `game-sanity-create` makes it.

### Friction (for the engine lane)
- `trickWinner` wants a suit: a suitless game passes `suitOf: () => "number"` and needs `beats` to say that a later numbered card wins a tie with a Joker (the kit keeps the first card of a tie).
- No helper for a sequential, public bet round (one bettor after the other with a rule on the last one): written with `playOrder` and an array by seat.
- `PlayerAction.at` is the only clock: a look that must start when a round is dealt in `setup` needs `begin`, and with no `at` (tests, the takeover rig) the engine needs a fallback (the look ends with the first bet).
- A log entry that tells two players which card passed between them must carry keys, not ids: the ids are then in another hand, and the contract suite (rightly) reads an id there as a leak.

### Gaps
None blocking. The board will need a way to show the look's hourglass from `view.look` and `deadlineInMs` (the kit's `Timer` does).

## Board
- Table: the kit's `Table`, the cloth in the game's `surface` colour, no motif; seats from `SEAT_ARCS` (2 to 8); each opponent a plate (Pilis as its line, the bet and tricks won as its status, minus the round's Pilis between rounds) and a `HeldHand`; the camera fitted by `fitCamera`.
- The viewer's hand: a `ScreenHand`, centred, cards sorted as the engine sends them; a press only picks a card (it rises), the place it goes to is pressed or the card is dragged there (`useHandDrag`).
- Bet: the Bet button beside the hand (`HandAction`) opens `askNumber` with only the allowed bets (the kit's new `allowed`). Play: a picked card, then the lit trick (`ZoneGlow`, `Hotspot`); the Joker asks its value 0 to 56 (`askNumber`); a hidden card (Blind) is played with the Joker's strongest value should it be the Joker.
- Pass / Swap give: pick the cards, then the haloed neighbour; Partner and Swap pick: press a haloed player. Together uses the same trick and may be chosen again.
- Middle: the trick in a line, the last trick won lit until the next card, then gathered to its winner; the Mission card face up beyond it (hint with its name and effect, `CardFocus` on a press), the kit's `Timer` beside it while `look` runs.
- Forehead and Cards face up: the opponents' hands turned face to the middle; the viewer's hidden cards (Three seconds, Blind, Forehead) are backs.
- Moments of information: cards passed to the viewer, picked to swap, the card a swap gave, picked as a partner.
- Card faces: `card` documents keyed `n-1`…`n-55` and `joker`, else the kit's stand-in with the number in its corners (the kit's new `corner`).

### What the board reads from Sanity (assumed, for `game-sanity-create`)
`*[_type == "card"]{ "key": _id, image }`, `*[_type == "mission"]{ "key": _id, name, effect, image }` (keys of `MISSION_KEYS`), `game{ cardBack, missionBack }`, `texts{ <WORD_FIELDS> }` (`src/lib/words.ts`, the list and what each says; `src/sanity/queries.ts` is the query).

### Doubtful
- A card played blind is sent with the Joker's strongest value (56, 0 with Reversed): the player cannot see whether it is the Joker.
- The Sanity shapes above are the board's guess until `game-sanity-create` makes the model.
- At 8 players the trick packs its cards tightly; no `check-board.config.mjs` yet.

## Commits
Gitmoji format: `<emoji>(pili-pili): <description>`
