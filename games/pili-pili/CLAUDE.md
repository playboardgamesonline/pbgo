# Pili Pili · Play Board Games Online

Pili Pili, served by `apps/web` at `/pili-pili` (live and indexable in beta since 2026-12-17, with the "Beta" badge). Created from `template/` by `pnpm new-game` (GAM-162). 2 to 8 players, ATM Gaming's multilingual edition (2025). The rules spec is `docs/games/pili-pili/rules.md`: the base game with its 36 Mission cards, and the booklet's first game (no mission, five cards) as a table option.

## Status
- Rules spec: `docs/games/pili-pili/rules.md` (draft; its open points are still marked "to validate" there)
- Engine (`engine-rules`): **written**, see "Engine" below. The owner asked for an autonomous run on 2026-12-16: the plan was written here and coded at once, with the reading the spec proposes for each open point. `pnpm check:game pili-pili --stage engine` passes every engine check
- Binding: `GAME` and `ERROR_CODES` are wired and the three tests of `src` pass (conformance, takeover, error codes)
- Board (`engine-board`): **written** on the kit (2026-12-17), see "Board" below
- Sanity: project `psdhn66g`, Studio at https://pili-pili.sanity.studio (`pnpm go-live`). Content (`game-sanity-create`, `game-assets`, 2026-12-17): the Studio's lists and `content/`, seeded with the owner's art (95 documents, 95 pictures) and published (2026-12-17); mission texts and words in the official wording of ATM Gaming's six-language booklet, rules PDFs in settings (EN/ES/DE the six-language booklet, FR the French one), see "Content" below. `pnpm check:game pili-pili --stage board` and `--only content` pass
- Still missing: the logo (game settings and platform catalog) and the catalog icon; the rules spec's open points are the proposed readings, not yet validated by the owner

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
- `apps/studio` — `pili-pili-studio`, the game's Studio: `schemaTypes/` (`constants.ts` shared with the seed, `card.ts`, `mission.ts`, `game.ts`, `texts.ts`), `studio-forms.test.ts`, `board-words.test.ts`
- `content/` — the game's Sanity content as code (`docs/content-pipeline.md`): `config.ts`, `seed.ts` (`pnpm --filter @pbgo-game/pili-pili content:seed`), `data/` (cards, missions, game, settings, texts, art slots, and their tests), `parity/engine.test.ts` (the Studio and the seed against the engine)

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
They are seeded by `content/data/texts.ts`, with Spanish and German, and `content/parity/engine.test.ts` keeps them equal to `engineTextKeys(GAME)` and `ERROR_CODES`.

### Friction (for the engine lane)
- `trickWinner` wants a suit: a suitless game passes `suitOf: () => "number"` and needs `beats` to say that a later numbered card wins a tie with a Joker (the kit keeps the first card of a tie).
- No helper for a sequential, public bet round (one bettor after the other with a rule on the last one): written with `playOrder` and an array by seat.
- `PlayerAction.at` is the only clock: a look that must start when a round is dealt in `setup` needs `begin`, and with no `at` (tests, the takeover rig) the engine needs a fallback (the look ends with the first bet).
- A log entry that tells two players which card passed between them must carry keys, not ids: the ids are then in another hand, and the contract suite (rightly) reads an id there as a leak.

### Gaps
None blocking. The board will need a way to show the look's hourglass from `view.look` and `deadlineInMs` (the kit's `Timer` does).

## Board
- Table: the kit's `Table`, a cloth lighter than the charcoal of the box (`PILI_TABLE`: the cards are black, they were lost on a black table) with nine signs of the card back drawn faintly on it; seats from `SEAT_ARCS` (2 to 8); each player a plate (under the name a row of chilis, one per Pili, through the kit's `tally`: six at the most, the others written after them, "+2", a count that only the last round can reach; the count in words while Sanity has no chili; then the bet and tricks won as its status, the Pilis of the round between rounds, "+2") and, for an opponent, a `HeldHand`; the sizes and the radius follow the number of players (`layout.ts`, kept by `layout.test.ts`: nothing overlaps, a card of the trick is 70 px wide at least at 1440 × 900); the camera fitted by `fitCamera`, with the room of the bet row at the top (`betRoom`).
- The viewer's hand: a `ScreenHand`, a little left of the middle of the screen (`anchor` -0.24, as Odin and dnup), cards sorted as the engine sends them; a press only picks a card (it rises), the place it goes to is pressed or the card is dragged there (`useHandDrag`).
- Bet: a moment, not a button (the owner's word, 2026-12-17): on the viewer's turn to bet a sentence (`promptBet`, the owner, 2026-12-28) and the row of numbers 0 to the cards dealt slide in at the top of the screen (`BetMoment` of `@pbgo/core/components/game/bet-moment`, mounted in `game.tsx`), round and borderless; a press bets at once; the bets the rules forbid stay in their place, off. Nothing on another player's turn. The words `betTitle` and `betDescription` of the window it replaced are gone from the board, the Studio and the seed (the Studio is to be deployed again, `pnpm go-live pili-pili`, for its form to lose them).
- Avatars: round (`UI_THEME.seat.shape: "disc"`, as every other live game; the template's square stamps read as letter tiles). Play: a picked card, then the lit trick (`ZoneGlow`, `Hotspot`); the Joker asks its value 0 to 56 (`askNumber`); a hidden card (Blind) is played with the Joker's strongest value should it be the Joker.
- Pass / Swap give: pick the cards, then the haloed neighbour; Partner and Swap pick: press a haloed player. Together uses the same trick and may be chosen again.
- Middle: the trick in a line, the last trick won lit until the next card, then gathered to its winner; the Mission card face up beyond it (a press holds it up, `CardFocus`, with its name and effect at its right, `CardNote`; the announcement of a round names it too), the kit's `Timer` beside it while `look` runs.
- Forehead and Cards face up: the opponents' hands turned face to the middle; the viewer's hidden cards (Three seconds, Blind, Forehead) are backs.
- Moments of information: cards passed to the viewer, picked to swap, the card a swap gave, picked as a partner.
- Card faces: `card` documents keyed `n-1`…`n-55` and `joker`, else the kit's stand-in with the number in its corners (the kit's new `corner`).

### What the board reads from Sanity
`*[_type == "card"]{ key, image }` (the game key, `n-1`…`n-55`, `joker`), `*[_type == "mission"]{ key, name, effect, image }` (keys of `MISSION_KEYS`), `game{ cardBack, missionBack, piliCounter }`, `texts{ <WORD_FIELDS> }` (`src/lib/words.ts`; `src/sanity/queries.ts` is the query). `piliCounter` is one chili (`pili.png`), drawn once per Pili under each name. The favicon is the same chili, in the shared `settings.favicon` (the icon routes `/pili-pili/icons/favicon|apple` fit it in a square); no logo yet.

### Doubtful
- A card played blind is sent with the Joker's strongest value (56, 0 with Reversed): the player cannot see whether it is the Joker.
- `pnpm check:board pili-pili` passes (2, 3 and 4 players, `check-board.config.mjs`); it presses a card and the trick, the bet being a row of buttons of the page.

## Content
- **Lists** (Studio sidebar after the shared singletons): Cards (`card`: Game key, Visual; 56 documents `card-n-1`…`card-n-55`, `card-joker`; no name: the Joker's is the `joker` word of the board), Mission cards (`mission`: Game key, Name, Effect, Visual; 36 documents `mission-<key>`). `game` in two tabs: Card backs (`cardBack`, `missionBack`, the default tab) and Pilis (`piliCounter`). `texts` replaces the shared one with a Board tab of the 42 `WORD_FIELDS`.
- **Seed** (`content/data/`): every text in the four languages: the 42 words of the board, the 8 words of the engine (`engineTextKeys(GAME)`), the 4 messages of `ERROR_CODES`, one victory phrase per language, the 36 Mission names and effects, the settings (the catalog's English description and a translation of it, credits "Ben, Martin & JB", publisher ATM Gaming). English and French of the engine's words are the plan's (below); everything else, and all of Spanish and German, is the content agent's, for the owner to read. The Mission effects are our own short words from the booklet's effects (pp. 14–19), each language from its own page.
- **Art**: the owner's cut cards (150 × 233, unretouched) from `pipeline-assets/pili-pili/art/` (`cards/`, `missions/`, `pili.png` and its copy `favicon.png`; `pili-counter.png`, the old two-chili sheet, fills no slot), copied flat for the seed (the backs as `card-back.png` and `mission-back.png`; a file also answers to the engine's key alone, `n-17.png`). 96 slots: the 95 pictures of the seed's documents and the favicon of `settings`.

## Commits
Gitmoji format: `<emoji>(pili-pili): <description>`
