# Odin · Play Board Games Online

Odin, served by `apps/web` at `/odin`. Not playable yet: the engine is being written (GAM-110) and the binding does not export it, so its home page says "coming soon" and its table pages answer 404. Listed nowhere until `live` is set in the registry. 2 to 6 players, the base game of Helvetiq (2024). The rules spec is `docs/games/odin/rules.md`.

## Status
- Rules spec: `docs/games/odin/rules.md`, validated 2026-11-29 with its seven open points: the base game for 2 to 6 players, 54 cards, two colours out at two players, played to 15 points. The other game lengths and the expansions (Thor's Hammer, Grumpy Goat) are out of scope; the engine keeps the room the spec asks for them and codes neither
- Content: the Studio's `color` and `card` lists and the seed of 62 drafts are in the repo (GAM-106). The keys of the colours and the ids of the cards are the engine's catalogue as they are (see Engine)
- Engine (GAM-110): planned below, written in the slices of the plan

## Structure
- `package.json` — `@pbgo-game/odin`, the binding package that `@pbgo/games` loads on demand
  - `src/lib/site.ts` — `SLUG`, name, keywords, genres, author, contact (no tagline, no description: a game's texts live in Sanity only)
  - `src/index.ts` — the binding shared by the server and the client: site constants and the default look (logo, icon, share image and colors), replaced by what is set in `/gamemaster/odin`
  - `src/ui.tsx` — `Logo` · `src/runtime.tsx` — client runtime (styles, `BindingProvider`) · `src/server.ts` — server side (`SEO`)
- `packages/engine` — `@odin/engine`, the engine (pure TypeScript on `@pbgo/engine-kit`, Vitest)
- `apps/studio` — `odin-studio`, Sanity Studio of the project `xkfqz8gl` (https://odin-online.sanity.studio)
- `content/` — the Sanity content as versioned code and its seed, run by `@pbgo/content-kit` (`docs/content-pipeline.md`, "What Odin gets")

## Glossary (booklet → code; the French in brackets is the French rulebook's)
card → a card id in the state, a `Face` (`{ id, type }`, `type` a key `card-<colour>-<n>`) in a view · number (valeur) → `number` (1 to 9) · colour (couleur) → `color` (`black`, `blue`, `green`, `orange`, `pink`, `red`) · hand, the cards a player holds (main) → `hands[seat]` · hand, one deal of the game (manche) → a **deal** in the code: `deal` (its number), `scores[deal][seat]`, the action `deal` that deals the next one · round (tour) → a round: from a lead in the empty middle until all players but one pass in a row · turn (tour de jeu) → `turn`, the seat that plays now · first player of a round → the leader, who **leads** (`lead` of the log) · starting player of a hand → `starter` · middle of the table (centre de la table) → `middle` · set (combinaison) → a set: one card, or several of one number or of one colour · value → `setValue` · play → `play` · pick up (récupérer) → `pick` · pass (passer) → `pass` · discard (défausser) → `discard` · set aside (mettre de côté) → `aside` · remove two colours (enlever 2 couleurs) → the colours `out` of the game · points → `scores`, totals · 15 points → `TARGET_SCORE`

## Engine (GAM-110)
Planned from the validated spec and both rulebooks (the owner's English and French copies, one page each, read in full: `~/Companies/PBGO/assets/odin/rules.pdf`, `_ASSETS/catalog/games/odin/rules/ODIN_Rules_FR.pdf`). The owner asked for the whole pipeline to run on its own: the skill's batch of questions was answered with the defaults below, relayed by the orchestrator, and the go for the plan and the slices is given. The files and their order are those of `docs/engine/04-build-a-game/03-writing-the-engine.md`; Love Letter's engine is the model for the machinery of a step and the log, Skyjo's for points over several deals where the fewest win.

### The questions and the defaults taken
1. **Which rules.** Helvetiq's base game (2024; the rulebook prints no version), the English rulebook for the rules and the French one for the words. The other game lengths (10, 20, one hand) and the two expansions are later work: the room the spec asks for is kept (see "Room for the expansions"), nothing of them is coded
2. **The table.** 2 to 6 players, the booklet's
3. **Who sees what.** What a real table sees, as the spec says (see "Who sees what")
4. **Who is waited for.** One player at a time, clockwise; nothing is simultaneous. Between two deals, the starting player of the next deal (see open point 9)
5. **Time.** No clock
6. **The end.** 15 points: the game ends at the end of a deal after which a player has 15 points or more; the fewest points win and a tie shares the win; the others are placed by their points, a tie sharing a place (1, 2, 2, 4)
7. **Where the booklet is silent.** The spec's seven open points, validated (1 to 7 below), and four of the engine's own, taken as defaults (8 to 11): none changes a rule
8. **Options and aids.** None: no option (15 points is the rules'), no aid

### Rules as coded (rulebook p. 1, the only page)
- **The box**: 54 cards, numbers 1 to 9 in six colours, one card of each number in each colour. The rulebook names no colour: the keys are the colours of the owner's card files, as the Studio has them (`black`, `blue`, `green`, `orange`, `pink`, `red`), and a card's key is the id of its Sanity document, `card-<colour>-<n>`
- **Setup and the deal**: the cards in play are shuffled and 9 are dealt to each player; the rest is set aside face down, out of play for the deal (27 at three players, 18 at four, 9 at five, none at six). At two players two colours are out of the game, drawn at random at setup: 36 cards in play, 18 set aside each deal. A first player is drawn at random, and play goes clockwise
- **A round**: the leader plays one card face up in the empty middle; with a hand all of one number or all of one colour they may play the whole hand instead, which ends the deal. Then each player in turn, the leader included when the turn comes back, plays on the set in the middle or passes
- **Playing on the middle**: as many cards as the set in the middle or one more; one card, or several of one number or of one colour, whatever the set in the middle is; a value strictly higher. The value of one card is its number, of several the highest number their numbers make as digits (2 and 8 are 82; 2, 4 and 9 are 942; three 5s are 555). Then the player picks up one card of the set they played on (the only one, or the one they choose, the rest discarded), never one they just played; a play that empties the hand picks nothing up
- **Passing**: allowed whether or not the player could play, refused to the leader; for that turn only
- **The end of a round**: when all the players but one have passed in a row since the last set was placed, the set in the middle is discarded, nobody picks from it, and the player who placed it leads the next round. At two players one pass ends it
- **The end of a deal**: at once when a player has no card left (a whole hand led, or a play that empties the hand). Each player scores a point for each card left in hand; the player who emptied their hand scores none. The next deal gathers every card in play (the cards set aside included, the colours out left out), shuffles them and deals 9 each, and the player to the left of the one who started the deal before starts it
- **The end of the game**: after a deal that leaves a player at 15 points or more; the fewest points win

### What the booklet leaves open
Validated with the spec on 2026-11-29, coded as read:
1. The score that ends the game: 15 points, always (the other lengths are a later option)
2. Two players: two colours out for the whole game, drawn from the seed at setup; everyone sees which two; the same four colours play every deal
3. The cards set aside: used for nothing during the deal, face down and seen by nobody; they go back into the deck for the next deal. None at six players
4. The first play of a deal follows the rule of every round: one card, or the whole hand when it is all of one colour (nine cards cannot share a number)
5. The card picked up: everybody sees which one, then it is hidden in the hand like the others
6. The discarded cards: face down and out of play until the next deal; nobody looks through them, everyone sees how many there are
7. Places: by the points, the fewest first; equal points share a place; the players of the first place are the winners and everyone else loses

The engine's own, taken as defaults (the booklet says nothing, and none changes a rule):

8. The first player of the game is drawn from the seed (the booklet: "choose a first player at random")
9. Between two deals the table waits for the starting player of the next deal to press Deal (`deal`), as Flip 7, Skyjo and Love Letter wait, so that the finished deal stays on the table: the cards left in each hand and the points. An absent player is dealt for
10. The card picked up is named with the play: `play` carries the cards and, when the set in the middle has several cards, the one to take (`pick`); a single card is taken without being named. The board holds the half-made choice, as Courtisans' does
11. A hand is kept in the order it was dealt, the cards picked up at its end; the board sorts it as it likes. The set in the middle is kept highest number first, the way its value reads

### Who sees what
- Hands: their owner only, as faces; the others get a count. The end of a deal shows no hand: the points are the counts
- The middle: the set in it, face up, with its value and who placed it
- The card picked up: public as it leaves the middle (the log names it), then a card of the hand like the others. The log names it by its key and never by its id, since it lies in a hidden hand after the move (Love Letter's rule for a private entry, see Friction)
- The discard and the cards set aside: their counts, never a card. The discard holds cards everybody saw; the cards set aside nobody saw
- The colours out at two players, the points of every deal, who passed since the set in the middle was placed: public
- Nothing is private in the log: every event is for everybody

### The blocks
| Thing | Engine (the kit) | Table (`@pbgo/table`) | Standing |
| --- | --- | --- | --- |
| 54 unique cards, a face each | `CATALOGUE`, `ids` (`issueIds`), `faceOfId` | `Card` painted with the face of Sanity (`card-<colour>-<n>`) | Built |
| The deal, a shuffle of the cards in play | `shuffle`, `deal` | the cards dealt from the middle, `Pile` | Built |
| A hand of up to nine cards, private | `hands[seat]`; a count in the others' views | `ScreenHand` for the viewer, `HeldHand` for the others | Built |
| Choosing several cards of the hand, and one of the middle | `play { cards, pick }`, checked by the game's own rules (`sets.ts`) | `Card` states (`interactive`, `selected`) | Built |
| The set in the middle, face up, and its value | `middle`; `setValue` | `Zone` over `row`; `TableText` | Built |
| Pass, Deal | the actions `pass`, `deal` | `FloorButton` | Built |
| The cards set aside, the discard | `aside`, `discard`: counts in the view | `Pile` with its count | Built |
| The points over several deals, the fewest win | `scores[deal][seat]`, `sumRounds`, `roundsOutcome` (`low`, `shared`), `ranks`, `standings` | `Seat` score line, the HUD's list | Built |
| The two colours out at two players | derived from the cards in play; `out` in the view | words of the board (the colour names are the `color` documents) | Built |
| What the player of the turn can play | `legalPlays` (the game's own), `canPlay` and `wholeHand` in the view | the board lights what can be chosen | "The legal actions of a seat" is on Not built yet: each game says it in its view, so this one does |

No gap blocks a rule: every rule rests on the kit or on the game's own pure functions.

### State, lean: ids and numbers
```ts
type State = {
  options: OptionValues  // none
  seats: string[]        // player ids, clockwise
  ids: number[]          // opaque ids, aligned with CATALOGUE (54)
  rng: number            // saved stream: the first player, the colours out, the shuffles
  starter: number        // the seat that started the deal going on, or the last one between two deals
  turn: number           // the seat that plays now; between two deals, the one that deals the next (the starter's left)
  hands: number[][]      // by seat, in the order dealt, the cards picked up at the end
  middle: number[]       // the set in the middle, highest number first; [] when a round starts
  passes: number         // the passes in a row since the set in the middle was placed
  discard: number[]      // discarded this deal, face down
  aside: number[]        // set aside at the deal, face down
  scores: number[][]     // scores[deal][seat]: the points of each finished deal
}
```
Derived, never stored: the phase (between two deals when a hand is empty, a lead when the middle is empty, else a play on the middle; over when a total reaches 15), who placed the set in the middle (`turn - passes - 1` round the table; between two deals the player whose hand is empty), who passed, the totals, `isOver`, `progress`, `waitingFor`, the colours out (those of no card in play), the number of the deal, the value of a set. Every card in play is in exactly one place (a hand, the middle, the discard, the cards set aside); the cards of the colours out are in none. No id ever changes: an id is only ever shown with its face.

### How a game goes
- `setupStep` refuses a table of the wrong size (`INVALID_PLAYERS`), draws the first player, the two colours out at two players, and deals the first deal; the log opens with it
- `play { cards, pick? }` is checked in this order: the game is not over (`GAME_OVER`), the action is well formed (`INVALID_ACTION`), the game waits for the player (`NOT_YOUR_TURN`), a deal is being played (`INVALID_PHASE`), the cards are different and in the hand (`INVALID_ACTION`, `UNKNOWN_CARD`); on a lead, one card or the whole hand of one number or one colour (`LEAD_ONE_CARD`); on the middle, the count (`WRONG_COUNT`), the shape (`NOT_A_SET`) and the value (`TOO_LOW`), then the card picked up (`INVALID_CHOICE`: one of the set in the middle, and none when nothing is picked up)
- `pass` is refused to the leader (`CANNOT_PASS`); the pass that makes all players but one pass in a row ends the round
- A deal ends in the move that empties a hand: the points are written, the next starter is the starter's left, and the game is over when a total reaches 15; else `deal` (by the next starter) deals the next one
- Every round strictly raises the value in the middle and every lead takes a card out of a hand for good, so a round and a deal always end; every deal gives every player but one a point at least, so a game always ends

### Actions and refusals
`CLIENT_ACTIONS` = `play`, `pass`, `deal` (`satisfies` the `Action` union). `ODIN_ERROR_CODES`: the shared ones (`INVALID_PLAYERS`, `GAME_OVER`, `NOT_YOUR_TURN`, `NOT_WAITING`, `INVALID_ACTION`, `INVALID_PHASE`, `UNKNOWN_CARD`, `INVALID_CHOICE`) and five of the game's own, which the binding will list in `ERROR_CODES` with their messages in Sanity: `LEAD_ONE_CARD` (a round starts with one card, or the whole hand when it is all of one number or one colour), `CANNOT_PASS` (the leader plays), `WRONG_COUNT` (as many cards as the set in the middle, or one more), `NOT_A_SET` (several cards are of one number or of one colour), `TOO_LOW` (the value must be higher than the set in the middle)

### Events and the view
- Events, plain data and all public: `out` (the colours out at two players), `deal` (its number, the starter, the cards set aside), `lead` (the cards, their value), `play` (the cards, their value, the value beaten, the card picked up by its key or none), `pass`, `cleared` (the round is over, the set in the middle is discarded, who leads next), `end` (the deal is over: who emptied their hand, the points of each seat), `over` (the winners)
- `PlayerView`: `me` (`null` for a spectator; else the hand as faces, `canPlay` and `wholeHand` on their turn), `players` (by seat: `cards` held, `passed`, `total`), `standings` (the totals), `middle` (the faces, the value, who placed it; `null` when a round starts), `deal`, `starter`, `target` (15), `out`, `aside` and `discard` (counts), `scores` (every finished deal), `phase` (`lead`, `follow`, `between` or `over`) and `results`
- `Results`: the totals, the ranks of `ranks(totals, "low")`, the winners of `roundsOutcome`; two lines of score (`scoreLines`: `hands`, the deals played, and `ended`, the deals the player ended by playing their last card). No word in the engine: `score.hands` and `score.ended` are seeded in the game's `texts`

### Absent player
`autoPlayFor` plays a whole turn: between two deals it deals; on a lead it plays the whole hand when it is one set, else the card of the lowest number; on the middle it plays the legal set of the most cards, the lowest value among them, and picks up the card of the highest number, or passes when nothing beats the middle. Deterministic, no random number; `NOT_WAITING` for anybody else

### Debug commands
`turn` (the player waited for is played for), `round` (to the end of the round), `hand` (to the end of the deal), `over` (to the end of the game), and two rigs that move cards without making one up: `wholeHand` (on a lead, the leader holds a hand of one colour, the cards swapped with the other hands and the cards set aside) and `lastCard` (the player of the turn holds one card, the others discarded)

### Room for the expansions
The spec asks for room, not code. What an expansion card would change lives in one place each: the box is data (`CATALOGUE`), and the deal sets aside what is left after nine cards each, so a 55th card leaves one aside at six players; what a set is, its value and what beats it are the functions of `sets.ts`; the points of a hand left are `handPoints` of `scoring.ts`. An expansion would be a boolean option of the group `extension` keyed by its catalog slug (`odin-thors-hammer`, `odin-grumpy-goat`); none is declared now

### Slices (each a commit on the branch of the game, `gam-104-odin-folder`, for its one pull request; the owner chose one pull request per game)
1. **The box**: the engine package gets `@pbgo/engine-kit` and a `test` script with no `--passWithNoTests`; `catalogue.ts` (the colours, the numbers, the 54 cards), `sets.ts` (a set, its value, what beats it, the legal plays), `scoring.ts`, `options.ts`; the binding gets `@odin/engine` as a dev dependency and `content/parity` (the Studio and the seed held equal to the catalogue), `pnpm install` for the lockfile
2. **The skeleton**: `types`, `machine`, `deal` (the flow of a deal), `actions`, `setup`, `results`, `view`, `autoplay`, `game`: a whole game played by the engine itself, the colours out at two players, `standings`, `progress`, `GAME` exported, and the contract suite (`conformance.test.ts` in the engine package until the binding takes it over), green from here
3. **The rules, one part each**: the whole hand led, the refusals by code, the pick-up, the passes and the end of a round, the end of a deal and its points, the next deal, the end of the game; a test file for each part, the page in the sentence of each test
4. **Hand over**: the debug commands, the simulation (whole games at every size, the booklet's rules written again from the names of the cards), the words of the score lines in the game's `texts` seed (English and French, Spanish and German empty) with their parity, this plan brought up to what was built, `pnpm check:game odin --stage engine` at 0

### Friction (found while planning)
- The card picked up goes into a hidden hand, so the contract suite's `secretsFor`, which knows the state and not who saw what, would read its id in the public log as a leak: the log names it by its key, which the suite does not look for (Love Letter met the same with its private reveals)
- Drawing two colours or a first player at random is `shuffle` or `Math.floor(rng() * n)` by hand: the kit has no helper to pick at random (Skyjo said so first)
- `roundsOutcome` with `{ target: 15, wins: "low", tie: "shared" }` and `ranks(totals, "low")` say this game's end exactly: no friction there

## Commits
Gitmoji format: `<emoji>(odin): <description>`
