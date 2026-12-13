# The Crew: The Quest for Planet Nine · Play Board Games Online

The Crew: The Quest for Planet Nine, served by `apps/web` at `/the-crew-the-quest-for-planet-nine` (not live: playable outside production only). Created from `template/` by `pnpm new-game`. The engine, `packages/engine`, is the game's own (GAM-44, planned and built below), and so is the board, drawn on `@pbgo/table` (GAM-45, planned and built below, "Board"): the binding exports `GAME`, and `Game` for the browser. Full guide: `template/docs/GAME_GUIDE.md`. 2 to 5 players, the base game of the English edition (KOSMOS, 2020, second edition) with its 50 missions; the rules spec is `docs/games/the-crew-the-quest-for-planet-nine/rules.md` (validated 2026-11-17, with its 26 open points).

## Status
- Rules spec: validated on 2026-11-17 with its open points (`docs/games/the-crew-the-quest-for-planet-nine/rules.md`)
- Folder (GAM-41) and the Studio's forms with the seed of its content (GAM-42): written; the documents are drafts the owner publishes
- Engine (GAM-44): planned below on 2026-12-06 and written in its five slices, one local commit each, on the branch `gam-41-the-crew-the-quest-for-planet-nine-folder` (the owner asked for the whole of `/add-game` to run on its own: the plan's defaults are taken without a stop, and the readings it adds to the spec's are marked "to validate"): the whole game, its 50 missions at two to five players, with its debug commands and a simulation of every mission at every table size. `pnpm check:game the-crew-the-quest-for-planet-nine --stage engine` passes
- Board (`engine-board`, GAM-45): planned on 2026-12-07 below ("Board"), every default of the skill taken (the owner's word: the whole of `/add-game` on its own), and built in its slices by 2026-12-13, one local commit each on the same branch, rebased on `main` once #402 and #415 had changed the kit ("Slices" below): the static table, what a player presses, what happens to others, and the edges. `pnpm check:game the-crew-the-quest-for-planet-nine --stage board` passes and `pnpm check:board` has played it at two, three and five seats ("Checked" below). Until the owner publishes the drafts, a board reads `[missing: …]` for every word and draws every card as the kit's paper

## Code conventions
- **All code is in English**, the game's vocabulary included: functions, variables, types, files, folders, API routes, URLs, SQL tables and columns, storage keys, error codes, comments.
- **Multilingual by design**: only player-facing texts are in French (or another language), and a game's texts live in Sanity only (`localeString` / `localeText` fields): no copy in the code, and a text reads the language asked, then English (the default language and the fallback), then `[missing: <key>]`. Only the platform's own labels (`UI_TEXTS` and their translations in `@pbgo/studio-kit`) are in code. Never a French word in an identifier.
- Few comments, explicit names.
- Game glossary (FR → EN), to extend for each new game:
  - partie → `game` · joueur → `player` · pseudo → `nickname` · hôte → `host` · moi → `me`
  - manche → `round` · tour → `turn` · pli → `trick` · main → `hand` · paquet/pioche → `deck` · carte → `card`
  - vue → `view` · état → `state` · résultats → `results` · vainqueur → `winner` · journal → `log`
  - règles → `rules` · réglages → `settings` · annonce → `announcement` · partage → `sharing` · tâche → `task`
  - The Crew's own words: see "Glossary (booklet → code)" below

## Structure
- `package.json` — `@pbgo-game/the-crew-the-quest-for-planet-nine`, the binding package that `@pbgo/games` loads on demand
  - `src/index.ts` — shared by the server and the client: engine `GAME`, site constants (`src/lib/site.ts`); optional `SOUNDS`, `DEFAULT_SKIN`, `UI_THEME`, `SETTINGS_DEFAULTS`, `ERROR_CODES`, `REACTIONS`, `STUDIO_URL`
  - `src/ui.tsx` — client components: `Logo`, and `Game`, the board, loaded with the first game (the home page does not pull in three.js)
  - `src/server.ts` — server only: everything of `index.ts` plus the optional `loadSetupData` (data given to `GAME.setup`), `loadGameData` (`data` prop of the board: here the board's catalog, `src/sanity/catalog-client.ts`), `ROUTES` (the game's own API routes, `/api/<slug>/games/<code>/<route>`), `SEO`
  - `src/runtime.tsx` — the game's client runtime (`styles.css`, fonts, `BindingProvider`), mounted by the `[game]` layout of apps/web for this game only
  - `src/components/game/game.tsx` — the screen of a table: core's HUD around the board (the ticker with what to do, the mission and the attempt, the history and the break after a lost attempt), the announcements, the vote to play for a player who does not play, the end screen and the board's folders of the debug panel; the table itself, `Scene`, is loaded apart
  - `src/components/board/` — the table: `scene.tsx` (every member on the axis of their chair, the middle, the viewer's hand, what flies and when), `layout.ts` (every pose, at three to five chairs), `camera.ts` (`fitFor`), `textures.ts` (the pictures of Sanity and the stand-ins), `turn.ts` (what the viewer can press and what the ticker says to do, plain data), `names.ts` (the spoken names of the cards, the tasks and the members), `pacing.ts` (how long each event of a move plays out), each with its tests
  - `src/lib/catalog.ts` (what the board shows from Sanity, `ClientCatalog`, and `MISSING_CATALOG` for a board given none), `src/lib/words.ts` (the board's words, `WORD_FIELDS`, and `fill`), `src/lib/history.ts` (a sentence of the ticker's history for each event of the log, and who did it)
  - `src/sanity/` — the board's catalog: its query (`queries.ts`), read through the public API and cached 60 s (`catalog.ts`), then made into the board's catalog in the language asked (`catalog-client.ts`); `types.ts`, the types of the Studio's schema (`pnpm --filter the-crew-the-quest-for-planet-nine-studio typegen`)
  - `src/lib/site.ts` — `SLUG`, name, keywords, author, contact, `ERROR_CODES` (the engine's own codes; no tagline, no description: those are texts, they live in Sanity)
  - `src/lib/sounds.ts` — `SOUNDS`: the shared effects (`SHARED_EFFECTS` of core) as they are, the files being the owner's, uploaded in Gamemaster › Audio (`docs/engine/02-components/28-sounds.md`)
  - `src/conformance.test.ts` (the contract suite of the kit, with the game's `secretsFor`), `src/takeover.test.ts` (absent players played for, on the rig of core), `src/error-codes.test.ts` (the codes the engine throws against `ERROR_CODES`)
- `packages/engine` — `@the-crew-the-quest-for-planet-nine/engine`, pure TypeScript engine (no UI), tested with Vitest; re-exports `@pbgo/engine-kit` (every helper is documented in `packages/engine-kit/README.md`). Its files and what each keeps are in "Engine" below
- `apps/studio` — `the-crew-the-quest-for-planet-nine-studio`, Sanity Studio of the project `x7wvowjt` (https://the-crew-the-quest-for-planet-nine.sanity.studio), built with `createStudioConfig` of `@pbgo/studio-kit` (shared singletons `settings`, `interface`, `audio`, `texts`, no rules document). Its own document types (`color`, `colorCard`, `rocketCard`, `taskCard`, `taskToken`, the `game` pictures in tabs) are in `schemaTypes/`, the lists they share with the seed and the engine (the keys of the colors and of the task tokens, the values of the cards) in `schemaTypes/constants.ts`. The forms follow the rules of the skill `game-sanity-create` (`.claude/skills/`), kept for the whole Studio by `studio-forms.test.ts` (`pnpm --filter the-crew-the-quest-for-planet-nine-studio test`)
- `content/` — the Sanity content as versioned code (the game's data and config) and the seed script, run by the shared `@pbgo/content-kit` (see Content); `content/parity/engine.test.ts` holds the Studio and the seed to the engine; `vitest.config.ts` runs its tests and those of `src`
- `check-board.config.mjs` — the game's part of `pnpm check:board` ("Checked" below): how its seats play, the situations the windows are photographed in, what the viewer presses and where, and the cases the debug commands rig
- Everything else (the table page, chat, game over, sharing, admin, API routes) comes from `@pbgo/core` and is the same for every game. A table is opened, joined and started on the platform's page of the game, `/game/<slug>` (`/template` shows it; in development every game has one, live or not)

## Content (Sanity)
93 documents, written as drafts (GAM-42; `texts` with the engine, GAM-44, and its words of the board with the board, GAM-45): the owner publishes them in the Studio. Five lists, the category first, in the words of the rulebook (pp. 2–3):
- 4 `color` documents, `color-pink`, `color-blue`, `color-green` and `color-yellow`: the category of the color cards and of the task cards, in the rulebook's order. The fields: the English game key (`key`), the name (`name`, localized), the colour of its cards (`color`, a hex code: the disc of the color in the rulebook's text, GAM-45, "Board", The look) and last the pictogram (`pictogram`, the symbol each color has on its cards, p. 3: a looped arrow for blue, a triangle for green, a square for pink, a cross for yellow). The rockets are not a color, and which suit is trump is the engine's
- 36 `colorCard` documents, `color-card-pink-1` to `color-card-yellow-9`: one per card, 1 to 9 in each color. The fields: the value (`value`, a dropdown of 1 to 9), the color (`color`, a dropdown of the four keys, never a reference) and last the visual (`image`). No name, no quantity
- 4 `rocketCard` documents, `rocket-card-1` to `rocket-card-4`: the fifth suit, a list of its own (the box names the rocket cards apart, p. 2). The fields: the value (`value`, a dropdown of 1 to 4), the colour (`color`, a hex code: the black disc of the rocket, p. 5, GAM-45) and the visual (`image`). That the rockets are trumps and that the rocket 4 makes the commander are the engine's
- 36 `taskCard` documents, `task-card-pink-1` to `task-card-yellow-9`: the small cards, each a small version of a color card (p. 8), with the fields of a color card. The playing card a task asks for is read from its value and its color by the engine
- 10 `taskToken` documents, `task-token-number-1` to `task-token-number-5`, `task-token-omega`, `task-token-arrow-1` to `task-token-arrow-4` (p. 14). The fields: the English game key (`key`, a dropdown listed as the rules spec names the tokens: Number 1 to 5, Ω, Arrow 1 (one chevron) to Arrow 4) and the visual (`image`). No name (a token prints a figure or a sign) and no order field: the order a token puts on a task is the engine's
- `game`, pictures only, in four tabs: Board (the optional mat: the box has none), Card backs (`cardBack`, the back the 40 playing cards share, and `taskCardBack`, the back of the task cards), Reminder cards (`reminderCard`, p. 7) and Tokens (`radioTokenGreen` and `radioTokenRed`, the two sides of the radio communication token; `distressTokenActive` and `distressTokenInactive`, the two sides of the distress signal token; `commanderToken`). `settings`: the catalog's description word for word in its one language, English, the credits (the author, "Author: Thomas Sing", p. 22, the same in every language) and the publisher, KOSMOS with https://www.kosmos.de/en (the platform catalog's address; the credits also name Thames & Kosmos, LLC for the English edition); the draft that `pnpm game-rules` made, with the English rulebook, only got its gaps filled. No title (go-live writes it) and no illustrator line (`settings` has no field for one; the rulebook names Marco Armbruster)
- `texts` (GAM-44): the words the engine names by key, the option `mission` (`option.mission.label`, `option.mission.help`) and the lines of the score (`score.attempts`, `score.distress`), and the messages of the game's own error codes (`ERROR_CODES` of `src/lib/site.ts`), in English and in French drafts for the owner to read, Spanish and German left empty (`content/data/texts.ts`). The words of the board (GAM-45) are three tabs of the same document, 125 keys written the same way (`BOARD_WORDS` of `content/data/texts.ts`, kept equal to the board's `WORD_FIELDS` of `src/lib/words.ts` and to the Studio's fields, in one order, by `content/data/board-words.test.ts`, which also holds their placeholders, their apostrophes and their length): Board (the mission and the attempt, JARVIS, the commander, the spoken names of a card, a rocket and a task card), Board · turns (what the ticker says to do at each step, the buttons beside the hand, what a screen reader says of what can be pressed) and Board · history (the announcements, a sentence for each event of the log, the reasons an attempt is lost). The victory phrases come with go-live; nothing in `audio`
- No list for the reminder cards and the radio communication, distress signal and commander tokens (alike, or one of a kind: they are pictures of `game`), no list of the 50 missions (the engine's data, from the rules spec) and no Effect or Rule field anywhere: the rules are the publisher's PDF linked in `settings`. The keys are the stable ids of the engine, the seed and the art: append only, never rename

| List | Key | English | French (draft) | Spanish, German |
| --- | --- | --- | --- | --- |
| Colors | `pink`, `blue`, `green`, `yellow` | Pink, Blue, Green, Yellow | Rose, Bleu, Vert, Jaune | empty |

- Names: the English ones are the rulebook's (p. 3). The French names of the four colors are drafts of the content agent, for the owner to read: the owner's material has no French rulebook. Spanish and German have no source and stay empty on purpose: 8 gaps, which `content/data/schema.test.ts` states, and the board shows the English until someone fills them in the Studio. The description has French, Spanish and German gaps too (the catalog's is English only): a page shows the English meanwhile
- `pnpm --filter @pbgo-game/the-crew-the-quest-for-planet-nine content:seed --dry-run` shows what would change, `--apply` writes the drafts. Nothing is published from code. The token is `SANITY_API_WRITE_TOKEN_THE_CREW_THE_QUEST_FOR_PLANET_NINE`. `pnpm --filter @pbgo-game/the-crew-the-quest-for-planet-nine test` and `typecheck` cover `content/` (no network, nothing written): `content/data/data.test.ts` holds the colors, the cards and the tokens to the rows of the rules spec (the 40 playing cards dealt whole at two to five players), the names, the settings and the art slots
- `content/parity/engine.test.ts` holds the keys of the colors and of the task tokens and the values of the cards and the rockets equal to the engine's catalogue, and the engine's words and own error codes equal to the seed of `texts`; the `typecheck` script of `package.json` runs `tsc --noEmit -p content/parity`

## Glossary (booklet → code)
| Booklet | Code |
| --- | --- |
| Playing card (color card, rocket card) | `card`, a key of `CATALOGUE` (`pink-7`, `rocket-4`), an opaque id in the state |
| Color: pink, blue, green, yellow | `Color`: `pink`, `blue`, `green`, `yellow` (`COLORS`) |
| Rocket card, the fifth suit, trump | `rocket` (`TRUMP`), `RocketValue` 1 to 4 |
| Suit, following suit | `suit` (`suitOf`), `led`, `playable` |
| Value | `value` (`VALUES`, 1 to 9) |
| Crew, crew member | `crew`, `member` (a seat index, JARVIS is member 2 at two players) |
| Commander | `commander` (a member, the holder of `rocket-4`) |
| Attempt | `attempt` (its number, from 1) |
| Mission | `mission` (`MISSIONS`, `missionOf`) |
| Task, task card | `task` (`TASK_KEYS`, the key of the playing card it asks for) |
| Task token: number token, Ω, arrow | `token` (`TOKENS`): `number-1` … `number-5`, `omega`, `arrow-1` … `arrow-4` |
| Fulfilled | `done`, `fulfilled` |
| Radio communication | `radio`, the action `communicate`; the place of the token `top`, `middle`, `bottom` (`Place`) |
| Dead zone, disruption | `deadZone`, `radioFrom` (the first trick before which the crew may communicate) |
| Distress signal | `distress`, the pass `give` to the `left` or the `right` (`Side`) |
| Commander's decision, commander's distribution | `deal: "decision"`, `deal: "distribution"` of a mission; the answers `answer`, the commander's `pick` |
| Handing over a task (five players) | `handover` |
| Golden border | `gold` |
| JARVIS, its rows | `jarvis`, `up` (face up) and `down` (face down) |
| Trick won with a card | the winning card, `winnerOf` |
| The crew decides together | a joint decision: `propose`, `accept`, `refuse`, `skip` |
| Lost, completed | `lost` (with its `reason`), `won` |

## Engine (GAM-44)
Planned on 2026-12-06 from the validated rules spec, which is the source: its rules are the rules as coded, its open points the readings (validated 2026-11-17), its components the box. The rulebook PDF was read for what the spec leaves to the board (the order of a turn, who sees what). The owner asked for the whole of `/add-game` to run on its own, so this plan was not held for a go: the defaults below are taken, and what the plan adds to the spec is marked "to validate".

### Rules as coded (booklet pages as printed, 22 pages; the missions from the fan-made sheet v1c, as the spec reads it)
- **One game is one mission** (spec, "What a game is on the platform"): the option `mission`, 1 to 50, mission 1 by default; the crew plays attempts until the mission is completed, which wins the game for every crew member. The score is the number of attempts, one more when the distress signal was sent (pp. 10, 13).
- **An attempt is dealt** (pp. 8, 19–20): the 40 playing cards are shuffled and dealt, 10 each at four players, 8 each at five, 13 each at three with the 40th card to a crew member drawn at random (open point 3, it stays unplayed after the 13th trick). At two players the rocket 4 is set aside, the 39 other cards shuffled, 7 laid face down and 7 face up on them (JARVIS, open point "its rows"), the rocket 4 shuffled into the 25 left, and 13 dealt to each player. Every card gets a new opaque id at each attempt (`issueIds`): an id seen in one attempt says nothing in the next. The holder of the rocket 4 is the commander (p. 8), always a player.
- **The task cards** (pp. 8, 15): the mission's number of task cards is drawn from the 36 shuffled and laid in a row; its tokens go on the first cards, in the order the mission lists them, one token a card. The task asks for the playing card of the same color and value.
- **The opening of an attempt**, in this order, each step only in the missions that have it: at two players the commander seats JARVIS after themselves or after the other player (open point "where it sits"); in missions 23 and 40 the commander may swap two tokens (23) or shift one token onto a task card that has none (40), once, before the first task is taken; then the tasks are given out: taken in turn (pp. 8–9: the commander first, then clockwise, one at a time, until none is left; the commander takes JARVIS's), or the commander's decision (pp. 17–18: the cards face down, the answers, then the commander picks another crew member, who takes them all, turned up), or the commander's distribution (p. 18: one card turned up at a time, the answers, then the commander gives it to any member, themselves included, keeping the end even, open point "an even distribution"), or, in missions 5, 33 and 41, the answers and the commander's pick of another member (open point "missions 5, 33 and 41"); in mission 11 the commander names the member with no radio, themselves or JARVIS included; at five players in a gold mission with tasks the crew may hand one task over (pp. 18–19, open point "handing over a task"); the crew may send the distress signal, or pass again if it was sent in an earlier attempt (pp. 12–13, open points "after the first attempt", "passing a card"), and every player then gives one card that is not a rocket, all at once; in mission 46 the holder of the pink 9 is announced (open point "the pink nine"); in mission 50 the crew decides the two roles (open point "the roles"). Then the commander leads the first trick (p. 10).
- **Tricks** (pp. 3–4, 10): the leader plays any card; the others, in clockwise order, follow the suit of the lead when they hold it, else play any card; the highest rocket wins, else the highest card of the suit led. The winner leads the next trick. An attempt has 13 tricks at two and three players, 10 at four, 8 at five. JARVIS (pp. 19–20): its next card is played by the commander, from its face-up cards only, following suit with its face-up cards only; a face-down card under a card played is turned up once the trick is complete (open point "its rows").
- **Tasks** (p. 10): a task is fulfilled when its owner wins the trick that holds its card; a trick may fulfil several. Another member winning that trick loses the attempt at once.
- **Task tokens** (pp. 14–16, open point "tasks with tokens won in the same trick"): a task is in order when every task that comes before it is fulfilled, in an earlier trick or in the same one. Before a number task come the tasks of lower numbers; before every other task (no token, an arrow, Ω) come all the number tasks; before Ω every other task; before arrow k the arrow k − 1. A task fulfilled out of order loses the attempt at once.
- **Radio communication** (pp. 5–7): once per attempt, before a trick and never during one, after the tasks are given out: a player lays a color card of their hand, the highest, the only or the lowest of its color in their hand, and the token goes on it at the top, in the middle or at the bottom (open point "the only card": an only card goes in the middle). The card stays in the hand and is played as usual; the token is red once it is played. The token never moves. JARVIS has no radio (open point "a crew member in the special rules"). Dead zone (p. 17): the card is laid the same way and the token is red at once, with no place. Disruption N (p. 17): nobody communicates before trick N. Mission 11: the member named by the commander does not communicate in this attempt.
- **The window before a trick** (open point "communication before a trick"): every player who may still communicate in this attempt says whether they do, in any order; the window closes once each of them has said they have nothing more to do, and a communication opens it again for the others; then the leader plays.
- **The end of an attempt** (p. 10, open point "when an attempt ends"): a loss rule met loses it at once; every task fulfilled and every goal reached (a trick won with a color 1 in mission 9, two in mission 26, a trick won by each rocket in 13, in the order 1 to 4 in 44) wins it at once; after the last trick, a mission of limits or roles (5, 16, 29, 33, 34, 41, 46, 50) is won if they were kept, and a task or goal still open loses it. An attempt that can no longer succeed is played to its end.
- **The special rules of the missions** (the spec's open points, one each): 5 the named member wins no trick; 9 and 26 one and two tricks won with color 1s; 12 right after the first trick every member draws a random card from the hand of the member on their right, all at once, a rocket included, at two players the two players from each other; 13 and 44 each rocket wins a trick (44: in the order 1, 2, 3, 4, a rocket that wins out of order loses at once); 16 and 17 a trick won by a 9 loses at once; 29 and 34 after every trick no member has two tricks more than another, and in 34 the commander wins the first and the last trick; 33 the named member wins exactly one trick, not with a rocket; 41 the named member wins the first and the last trick and no other, neither with a rocket; 46 the member on the left of the holder of the pink 9 wins every trick that holds a pink card; 48 the Ω task is fulfilled in the last trick; 50 one member wins the first four tricks and no other, another the last trick and no other, and the tricks between are won by neither.
- **The crew decides together** (open point "how a joint decision is taken"): one player proposes, every other player accepts or refuses; the choice is made once all have accepted, and a refusal drops it. At two players the two players decide.

### What the booklet leaves open
The spec's 26 open points are validated and coded as they read. The plan adds these readings, each the default taken while the owner was not asked (to validate):
1. **Between two attempts.** A lost attempt rests on the table for the kit's break (`startBreak`: a count of 3 seconds, then the time to read it) and the clock deals the next one (`nextRound`); with no clock, the commander of the lost attempt deals it (`deal`). The spec says the mission starts again with a new deal (p. 10) and nothing of a pause.
2. **The order of the opening.** The spec orders the tasks, the handover, the distress signal and the first communication; the plan puts mission 11's naming right after the tasks, mission 46's announcement after the pass, and mission 50's roles last, before the first trick.
3. **Who answers, and in what order.** In the commander's decision, the commander's distribution and missions 5, 33 and 41, every member but the commander answers, one at a time in clockwise order from the commander's left; the commander answers for JARVIS. The answers are public and bind nobody (spec).
4. **The leader in the window.** The leader's card counts as their own "nothing more": a leader who is the last one the window waits for plays at once. A player who has said "nothing more" may still communicate while the window is open, which opens it again for the others.
5. **Mission 12's draw.** The card is drawn from the cards held in the hand: a communicated card lies on the table and is never drawn.
6. **A joint decision, on the table.** While no choice is proposed, every player says whether they propose one (`propose`) or not (`skip`); when every player has passed, nothing is decided: no handover, no pass in this attempt. A refusal drops the proposal and every player may propose again.
7. **Mission 50's roles cannot be passed**: the crew has to agree on them before the first trick.
8. **A communication names the card only**: the place of the token follows from the hand (the only card of its color in the middle, the highest on top, the lowest at the bottom), so a player never names a place.
9. **The commander's distribution turns up the next card itself**, in the order the cards were laid, once the last one is given.

### Who sees what
- A player sees their own hand, and nobody sees another hand: the cards in it are secret, the count is public. At three players the card left after the last trick stays hidden.
- Public: the commander, the mission, the attempt, the side of the distress signal token and the side of this attempt's pass, the task cards in front of their owners with their tokens (a fulfilled task is turned face down: the view says `done`), the answers, the proposals and who accepted, the members the commander named, the communicated card with the place of its token (none in a dead zone), the radio tokens (green, red), the trick going on, the last trick won until the next one is won (open point "which won trick"), how many tricks each member has won in this attempt, and why an attempt was lost.
- The task cards of the commander's decision are face down until the pick; in the commander's distribution only the cards turned up so far are seen.
- A card given with the distress signal is seen by the giver and the receiver only; a card drawn in mission 12 by the two players involved only (the log tells them, privately). JARVIS's face-up cards are seen by everybody, its face-down cards by nobody.
- `waitingFor` is public and names who the game waits for from public facts only: in the window, every player who may still communicate by the rules, whatever their hand.

### The blocks
| Thing | Engine (the kit) | Table (`@pbgo/table`) | Standing |
| --- | --- | --- | --- |
| The 40 playing cards, their faces, new ids at each attempt | `CATALOGUE`, `issueIds`, `keyOfId`, `faceOfId`, `CardFace` | `Card`, painted with the Studio's faces (`color-card-<color>-<value>`, `rocket-card-<value>`) | Built |
| The deal: equal hands, the 40th card at three, JARVIS's rows | `shuffle`, `deal` | `ScreenHand`, `HeldHand`, `Zone` over a `row` for JARVIS | Built (the extra card is dealt by hand after `deal`) |
| Tricks: the suit led, following suit, rocket trumps | `ledSuit`, `playableCards`, `trickWinner` with `trump` | `Zone` of the trick, the last trick | Built |
| JARVIS, a third hand that no player holds, played by the commander | the game's own (`jarvis` with `up` and `down`) | a `Zone` over two rows | **Gap**: the kit's turns and `playOrder` know players only (the same as Skull King's ghost); the game keeps its own crew order |
| The task cards in a row, then in front of their owners, the tokens on them | the game's own (`tasks`, `TOKENS`) | `Card` (the Studio's task faces and back), `Piece` for the tokens | Built |
| The radio communication: a card laid, its token, red or green | the game's own (`radio`) | `Card` and a `Piece` with two faces | Built |
| The window before a trick: everybody may still speak, any order, opened again | the game's own (`passed`) | the prompt of the ticker, a "nothing more" button | **Gap**: the kit's simultaneous step (`Submissions`) is answered once; a step that opens again when somebody acts is not built |
| The crew decides together (distress signal, handover, roles) | the game's own (`proposal`, `accepted`, `passed`) | buttons of the board | **Gap**: no joint decision in the kit (a proposal, its yes and no) |
| The distress pass: one card each, all at once, to a neighbor | `Submissions`, `openSubmissions`, `submit`, `pendingSubmissions` | `ScreenHand` | Built |
| The commander's questions and picks | the game's own (`answers`), `cleanChoice` | buttons of the board | Built |
| The break between two attempts | `startBreak`, `breakDeadline`, `isNextRound` | `BreakRing` of core | Built |
| The score of a table that plays together | `Results` with `coop`, `Standing` | the end screen of core | Built |
| The mission, chosen by the host | the number option `mission` | the lobby | **Gap**: the lobby sends an engine option only as the boolean of an expansion or a helper of the same key (`engineOptionsOf` of core); a number is set only as the gamemaster's default of the game |

### State, lean: ids and numbers
```ts
type State = {
  options: OptionValues      // resolved: { mission }
  seats: string[]            // player ids, clockwise; member i < seats.length is seat i, member 2 is JARVIS at two players
  ids: number[]              // opaque ids aligned with CATALOGUE (40), issued again at each attempt
  rng: number                // saved stream: shuffles, the extra card at three players, mission 12's draws
  idsRng: number             // saved side stream of the ids (`sideSeed(seed, 1)`)
  attempt: number            // 1, 2, …
  distress: boolean          // the distress signal token, active since it was sent
  break?: Timer              // the break after a lost attempt, while the clock runs
  phase: Phase               // where the attempt is: "seat" | "tokens" | "take" | "decision" | "distribution" | "question" | "silence" | "handover" | "distress" | "give" | "roles" | "tricks"
  commander: number          // the member who holds the rocket 4
  order: number[]            // the crew in clockwise order (members): seats, and JARVIS where the commander seated it
  hands: number[][]          // by seat
  jarvis: { up: (number | null)[]; down: (number | null)[] } | null   // seven columns at two players
  tasks: { card: TaskKey; token: Token | null; owner: number | null }[]   // in the order they were laid
  answers: (boolean | null)[]   // by member, the round of answers going on
  named: number[]            // 5/33/41 the member picked, 11 the member with no radio, 46 the member who wins the pink cards, 50 [first four, last]
  side: Side | null          // the side of this attempt's pass, once decided
  gifts: Submissions<number> // the cards given, by player id, while the pass is on
  proposal: { by: number; side?: Side; task?: number; to?: number; first?: number; last?: number } | null
  accepted: number[]         // the seats that accepted the proposal
  passed: number[]           // the seats that said "nothing more": in the window, or in a decision with no proposal
  radio: ({ card: number; place: Place | null } | null)[]   // by seat: the card communicated in this attempt
  trick: { member: number; card: number }[]                // the trick going on
  tricks: { member: number; card: number }[][]             // the tricks won in this attempt, as played
}
```
Derived, never stored: who wins each trick and leads the next, the tasks fulfilled, whether the attempt is won or lost and why (`verdictOf`, which judges the tricks one by one), the score, who the game waits for, `progress`, the token's colour. Every id is in one place: a hand, JARVIS's rows, the trick going on or a trick won (or set aside: none). The order of everything is an array.

### Actions and refusals
`CLIENT_ACTIONS` (`satisfies` the `Action` union): `seatJarvis { after: "commander" | "player" }`, `moveToken { from, to }` (task places), `take { task }`, `answer { yes }`, `pick { member }`, `propose { side }` or `{ task, to }` or `{ first, last }`, `accept`, `refuse`, `skip`, `give { card }`, `communicate { card }`, `play { card }`, `deal`; and the clock's `nextRound` (the kit's break), never sent by a player. Checked in this order (`perform`): the game is not over (`GAME_OVER`), the action is one of the game's (`INVALID_ACTION`), the player sits at the table (`UNKNOWN_PLAYER`), the attempt is at a step that takes it (`INVALID_PHASE`), the move is theirs (`NOT_YOUR_TURN`), then its fields and the rule. The game's own codes, listed in `ERROR_CODES` and worded in Sanity: `MUST_FOLLOW_SUIT`, `CANNOT_COMMUNICATE` (a rocket, or a card that is neither the highest, the only nor the lowest of its color in the hand), `RADIO_USED`, `RADIO_DISRUPTED`, `RADIO_SILENCED`, `UNEVEN_DISTRIBUTION`, `ROCKET_NOT_PASSED`. Shared ones besides: `UNKNOWN_CARD`, `INVALID_TARGET` (a member who cannot be picked or named), `INVALID_CHOICE` (a task, a token, a side that is not one), `NOT_WAITING`, `INVALID_PLAYERS`.

### Events and the view
- Events (`CrewEvent`, plain data, member numbers and keys, no word): `attempt` (its number, the commander, the member with the extra card, and the task cards it lays out, each `null` while it lies face down: the history names the tasks of any attempt by them), `seat`, `tokens` (swapped, shifted or kept), `take`, `answer`, `turnUp`, `assign` (with the task cards given), `named`, then `proposal`, `accepted`, `refused`, `decided` and `passed` (nothing decided) of a joint decision (`handover`, `distress` or `roles`: mission 50's roles are the `decided` of `roles`, with its `first` and `last`), `handover`, `distress`, `give` (to the giver and the receiver; the others read it without the card), `pinkNine`, `communicate`, `play`, `turned` (JARVIS's cards turned up), `trick`, `fulfilled`, `draw` (mission 12, to the two players; masked), `lost` (the reason and the trick), `won`
- `PlayerView`: `options`, `mission`, `attempt`, `distress`, `side`, `commander`, `tricksPerAttempt`, `me` (`null` for a spectator: the member, the hand, the cards playable now, the cards they may communicate with the place of the token, the card they gave in the pass going on, `gift`), `members` (by member: the player or JARVIS, the cards held, the tricks won, the radio, JARVIS's rows: its face-up cards, and whether a face-down card lies under each), `order`, `tasks` (the card `null` while face down, the token, the owner, `done`), `answers`, `named`, `proposal`, `phase` (what the attempt waits for), `trick`, `lastTrick`, `outcome` (won, or lost with its reason), `standings` (the score so far, attempts and the distress signal, the same for every seat), `results`
- `Results`, played together (`coop`): won by every player, rank 1, `total` the score, `detail` the lines `attempts` and `distress` (`scoreLines`, worded `score.attempts` and `score.distress` in the game's Sanity). The game ends only when the mission is completed, so there is no lost game: a table that gives up leaves it
- `progress`: the share of the tasks fulfilled in the attempt going on, or, in a mission with no task, of its tricks played

### Absent player
`autoPlayFor` plays a plain legal move, the same every time, with no strategy (the owner's word: no seat is played by an AI): JARVIS after the commander, no token moved, the first task left, the answer no, the first member the pick allows in clockwise order from the commander's left, no proposal (and the first two members of the crew for mission 50's roles), a proposal accepted, the first card that is not a rocket given, nothing to communicate, the first card the rules let them play, the deal of the next attempt. `NOT_WAITING` for anybody the game does not wait for.

### Options and words
- One option, `mission`: a number from 1 to 50, 1 by default (`group: "parameter"`). Its words are `option.mission.label` and `option.mission.help`; the score lines are `score.attempts` and `score.distress`. The seed of `texts` (`content/data/texts.ts`) writes them in English and in French (drafts, for the owner to read), with the messages of the game's own error codes; `content/parity/engine.test.ts` holds them to `engineTextKeys(GAME)` and to `ERROR_CODES`
- No variant: the Challenge for Three and the missions of one's own are out (spec, "Not in this spec")

### Tests
`pnpm --filter @the-crew-the-quest-for-planet-nine/engine test` and `typecheck`. The layers of `docs/engine/04-build-a-game/07-testing.md`, each rule with its page in the sentence of the test: `catalogue` and `missions` (the box, the 50 missions), `setup` (the deal at two to five players, the commander, the tasks laid, `INVALID_PLAYERS`), `game` (the definition, an attempt played by hand, refusals by code, a frozen state, the key order of a stored state), `tasks` (taking, fulfilling, the order of the tokens), `tricks` (following suit, rockets, JARVIS), `radio` (the window, the place of a token, the dead zone, the disruption, mission 11), `decisions` (the distress signal and its pass, the handover, the roles), `commander` (the decision, the distribution, the questions, the tokens moved, JARVIS seated), `specials` (every mission's special rule), `attempts` (lost, the break, the next attempt, won, the score), `view` (no viewer sees a hidden card, face-down tasks included), `autoplay` (`playFor`, `NOT_WAITING`), `debug` (each command on a frozen state: the situation it reaches at two to five players, a state that holds together, nothing changed when it cannot reach it), `simulation` (about eleven seconds: every mission at every table size played at random by the rules for two hundred moves, some players away a third of the time; after every move the invariants, `problems` of `test-utils.ts` (every card in one place, the hands, JARVIS's rows, the tasks and their tokens, the decisions, the radio, the tricks in order), and the move against the booklet written again from the names of the faces (the suit followed, the winner of each trick, the communication and its place, the pass and the draws, the deal, the tasks given out evenly, the verdict judged trick by trick with each mission's special rule, the score); junk actions on the first state of each situation, refused with a code of the game's list or else leaving a sound state, and meeting every code of the game but `INVALID_PLAYERS` (`setup`'s); whole games to the end for the missions random play completes, 1, 2, 3, 5, 13, 20 and 33 at every size, and attempts lost and dealt again on the server's clock; every step, event, action and reason of a loss is met, but the Ω loss of mission 48, which random play does not reach (the tasks before it come first) and `specials.test.ts` plays from a rigged state). The binding runs the contract suite (`src/conformance.test.ts`) and the takeover (`src/takeover.test.ts`).

### Debug commands (`debug.ts`, for the board's panel and its sandbox)
`GAME.debug`, development only: the buttons of the panel and the scenarios of the sandbox (`/the-crew-the-quest-for-planet-nine/preview/play?scenario=opening`, once the board is drawn). Each plays moves by the rules (the plain moves of `autoPlayFor`; for `lost`, cards drawn among the legal ones from a seeded stream), never moves a card by hand and never writes into the state it is given; it acts on the attempt going on, or on the next one, dealt, when it is lost, and leaves a state the rules could have reached. It changes nothing when it cannot reach its situation, or once the mission is completed. Its moves carry no time: an attempt a command loses waits for its commander's `deal`, with no break. Two names differ from the plan, a default taken (to validate): `opening` for `tasks`, since it plays the whole opening, and `lost`, which plays until the attempt is lost rather than until it ends.
- `turn`: one move, for the first player the game waits for, or the clock's `nextRound` during the break
- `over`: the mission played to its end by the plain moves, attempt after attempt; unchanged when they do not complete it in a hundred attempts (mission 1 and the missions of few tasks end; many missions of several tasks or limits do not)
- `opening`: the opening played to the first trick (JARVIS seated, the tasks given out, no distress signal, no handover, mission 50's roles agreed); the window before the first trick then waits, or its lead
- `trick`: the trick going on played to its end, the opening first
- `lost`: the attempt played until it is lost, twenty seeded runs at most; the commander's `deal` then waits
- `communicate`: the game played up to the first window where a player may communicate, and the first of them in seat order communicates the first card they may (a disruption waits for its trick, a dead zone lays the card with no place, mission 11's named member is skipped)
- `distress`: the opening played up to the distress signal, the left side proposed by the first player the decision waits for and accepted by the others; the pass then waits for a card of each player (in a later attempt, the pass agreed again)

### Slices (local commits on `gam-41-the-crew-the-quest-for-planet-nine-folder`, each with its tests green; no push, no pull request: the owner's word): all five written
1. **The plan**: this section
2. **The box and the skeleton**: the catalogue, the 50 missions as data, the option, the deal at two to five players with JARVIS seated, tasks taken in turn, tricks, fulfilment and the order of the tokens, attempts lost and won, the break, the results, the view, the absent player; the demo engine and the demo board removed; the binding's `ERROR_CODES`, contract suite, takeover test and `ui.tsx`; the seed of `texts` with its parity test. The contract suite is green from here
3. **Communication and the crew's decisions**: the window, the radio, the dead zone, the disruption; the distress signal and its pass, the handover at five players, mission 50's roles
4. **The commander and the special rules**: the decision, the distribution, the questions of 5, 33 and 41, mission 11's naming, the tokens of 23 and 40, and the special rules of every mission
5. **Debug commands, the simulation over every mission, and these notes brought up to what was built**

### Friction (found while planning and building)
- The lobby cannot set a number option of the engine: it sends one only as the boolean of an expansion or a helper of the same key (`engineOptionsOf` of core). Until a lobby takes a number, a table plays the mission the gamemaster sets as the game's default (Setup › Mechanics), mission 1 unless changed
- The contract suite plays every variant of every option to its end with `autoPlayFor`, and a mission that random play cannot complete (50, 44…) never ends: the binding's suite runs the default mission only (`variantSeeds: 0`), and the engine's simulation plays every mission for two hundred moves without asking it to end (the missions random play completes are played to their end besides)
- JARVIS is a hand that no player holds, played by a player: the kit's turns, `playOrder` and `TrickPlay` know players only (`TrickPlay.playerId` is a string: the game hands the member as a string and reads it back), as for Skull King's ghost
- A window that opens again when a player acts, and a decision that a player proposes and the others accept, are not in the kit; the game keeps `passed`, `proposal` and `accepted` itself
- The window costs one press per player who may still communicate before every trick (the validated reading): the board should make "nothing more" one press, and may offer to pass for the rest of the attempt
- `deal` of the kit gives equal hands: the 40th card at three players is given by hand
- The junk the contract suite sends uses fixed field names: `member`, `yes`, `side`, `first` and `last` are reached by the game's own simulation junk only
- The distress signal is a joint decision at the start of every attempt: with nobody proposing it, every player presses "no" before each attempt (reading 6). The board should make it one press, and may offer to leave it for the rest of the game
- The kit's `simulate` stops at `maxMoves` only and notes a game it does not finish as a problem ("did not end"): the simulation's sweep, which does not ask a mission to end, drops that one line
- The kit's `playUntil` and `playOn` stop when nobody is waited for, which the break between two attempts is: the debug commands play with their own loop, which plays the clock's `nextRound` once the break is due (`breakDeadline`)
- With plain moves and no strategy, `over` completes few missions of several tasks: it gives up after a hundred attempts and changes nothing, so the sandbox's end screen is reached with mission 1 or another mission of few tasks

### Gaps (proposed as issues; nothing is written in Linear, the orchestrator asks the owner)
- Core: a lobby control for a number option of the engine (the mission)
- Engine lane: a joint decision step (a proposal, its yes and no), a step that opens again when someone acts (the window), and a third hand played by a player (JARVIS, Skull King's ghost)
- Engine kit: `simulate` and `playUntil` that go through a break (the clock's deadline) and stop on a condition of the game, which the debug commands and the simulation write for themselves

### The next step needs
- `engine-board`: the binding's board (`src/components/board`, `Game` in `src/ui.tsx`), drawn on `@pbgo/table`: the hands, JARVIS's two rows, the task cards and their tokens, the radio, the trick and the last trick, the commander's and the crew's choices, the prompt of the window, the distress signal's "no" in one press; the game's `check-board.config.mjs`, whose frames are the debug commands (`opening`, `trick`, `communicate`, `distress`, `lost`, `over` with mission 1). Done: "Board" below (GAM-45)
- `game-sanity-create`: the words of the option and of the score lines (`option.mission.label`, `option.mission.help`, `score.attempts`, `score.distress`) and the messages of the game's own codes, seeded in `texts` by this step as drafts; the words of the board came with the board (GAM-45, seeded as drafts too), and Spanish and German are left to it

## Board (`engine-board`)
The plan of `engine-board`, step 2, written from the engine's view and the rulebook, before the scene. The owner asked for the whole of `/add-game` to run on its own (relayed by the orchestrator): every question of the skill takes its default, the plan is kept here and the work goes on without a stop. Each slice is a local commit on `gam-41-the-crew-the-quest-for-planet-nine-folder` (no push, no pull request: the owner's word). The owner approves the look from what is written here, never from a screenshot.

### The questions and the defaults taken
1. **Art**: the game's Sanity holds the logo and the favicon only, as drafts (read on 2026-12-06: `SOURCES.md` of the game's art folder lists 2 of its 101 slots filled). No file of the 40 playing cards, the 36 task cards, their backs, the tokens or the pictograms exists yet, so every card and token is a plain stand-in drawn with the kit's own pieces: the card body of `@pbgo/table` painted with its colour (from Sanity), its value and its key (`[missing: color-card-pink-7]`), and the pictogram of its color only when Sanity has the picture. Nothing is drawn, cropped or traced by the code: each picture takes its slot of the seed when the owner hands it over (`game-assets`) and the board reads it as it is
2. **Colours and fonts**: the settings' theme and the skin, each a colour read on official material (The look below), set as the binding's defaults for the owner to keep or change in `/gamemaster/the-crew-the-quest-for-planet-nine`; no hex in the board. The four colors of the cards and the black of the rockets are the game's Sanity: a `color` field on `color` and on `rocketCard` (as Hanabi's `suit` has one), seeded with the values read on the rulebook. The rulebook's fonts (City, Vista Sans Narrow) are commercial and the owner has no file of them: the board keeps the platform's lettering, and a font stays a choice of the Studio (Visual)
3. **What the table shows**: the kit's look of today (the felt and the cards' body and motion of every card table, `FELT_MAT`, `CARD_BODY` and `CARD_MOTION` of the kit since #402, which Skyjo piloted in #399; the seat angles of the template, `SEAT_ARCS`, #397), no mat (the box has none), and the zones below. 2 to 5 players: 3 chairs (2 players and JARVIS, or 3 players) to 5, checked at 2, 3 and 5 from the first slice
4. **What is written**: the Board tab of `texts`, by key, English first, French drafts for the owner to read, Spanish and German empty; one sentence for each event of the log
5. **Aids and sounds**: none. The reminder cards and the logbook are not drawn

### The table
- References (links only, nothing copied): the publisher's press kit, `~/Companies/PBGO/_ASSETS/catalog/games/the-crew/691868_TheCrew_Images_140920/` (`691868_The_Crew_Contents.jpg`: the cards, the task cards, the tokens and the reminder cards laid out; `691868_The_Crew_3DBox.png`, `691868_The_Crew_BoxBack.jpg`), and the rulebook (`rules.pdf`): p. 2 (the game materials), p. 6 (a communicated card and the three places of its token), p. 9 (the task cards laid in a row in the middle, at four players), pp. 14–15 (the tokens on the task cards), p. 20 (JARVIS's double row of 14 cards at two players). BoardGameGeek's gallery was not consulted (the step runs without the web)
- What a player has in front of them: their task cards, each with its token, turned over once fulfilled; their radio communication token, and once they communicate the card laid face up with the token on it; the tricks they won, stacked face down
- What lies in the middle: the task cards while they are given out, in a row; then the trick, a card from each member in turn
- What a player holds: their hand, 13 cards at two and three players, 10 at four, 8 at five. At two players JARVIS holds nothing: its 14 cards lie in seven columns, a face-up card on a face-down one

| Element | Count | Whose | Where | Drawn with | Seen by | Pressed |
| --- | --- | --- | --- | --- | --- | --- |
| Playing cards: 36 color cards (pink, blue, green, yellow, 1 to 9) and 4 rocket cards (1 to 4) | 40, all dealt at each attempt | each member | in the hand; one at a time into the trick in the middle; the tricks won in front of their winner | `ScreenHand` (the viewer), `HeldHand` (the others), `Card` in a `Zone` | the hand its owner; the trick everybody; a trick won nobody (a back) | a card of the hand: played, given in the distress pass, or communicated; a card that does nothing when pressed is zoomed |
| JARVIS's rows (two players) | 14: 7 face down, 7 face up on them | JARVIS | where a hand stands at its chair | `Card` in a `Zone`, the face-down card a hair behind the face-up one | the face-up cards everybody, the face-down ones nobody | the commander, on JARVIS's turn: a face-up card it may play |
| Task cards (small cards) | 36 in the box, the mission's (0 to 10) on the table | the table, then their owner | in the middle while given out (face down in the commander's decision, and in the distribution until turned up), then in front of their owner, face down once fulfilled | `Card` (the Studio's task faces and their back) | everybody | a task left to take; a task card whose token the commander moves (missions 23, 40); a task to hand over (five players) |
| Task tokens | 10 in the box (1 to 5, Ω, one to four chevrons), as the mission lists them | on a task card | on its task card, which they never leave but in missions 23 and 40 | `Piece` (`square`) with the Studio's pictures of the tokens | everybody | nothing: its task card is pressed |
| Radio communication tokens | 5, one each (a player) | each player | on the card communicated, at its top, middle or bottom, green side up; red once the card is played (it stays in front of the player), red beside the card in a dead zone | `Piece` (`disc`), its two sides the Studio's `radioTokenGreen` and `radioTokenRed` | everybody | nothing |
| Commander token | 1 | the commander | — | not drawn: the plate of the commander says it ("Commander") | everybody | nothing |
| Distress signal token | 1 | the table | — | not drawn: it only keeps count for the score; the ticker says it when it is active | everybody | nothing |
| Reminder cards | 5 | each player | — | not drawn: an aid | — | — |
| Rulebook / logbook | 1 | — | — | not on the table: the mission is the option of the table, the ticker says it | — | — |

No mat: the box has none. The sketch, a top view at the smallest and the largest table:

```text
Two players (three chairs: the viewer, the other player, JARVIS where the commander seated it)

        JARVIS: [▣][▣][▣][▣][▣][▣][▣]          Bob: ▥▥▥ (held, backs)
        tricks ▯▯▯  tasks ▭▭                    tricks ▯▯▯  radio ▯°  tasks ▭▭
        plate: JARVIS                           plate: Bob · Commander
                         ┌──────── the middle ─────────┐
                         │ the task cards while given   │
                         │ out (rows of five), then the │
                         │ trick: a card toward each    │
                         │ chair, the last trick won    │
                         └──────────────────────────────┘
                          plate: Anne
                          tasks ▭▭  radio ▯°  tricks ▯▯▯
  ┌──┬──┬──┬──┬──┬──┐ (yes) (no) (✕)
  │  │  │  │  │  │  │  the viewer's hand, held at the bottom left, its actions beside it

Five players: four opponents round the far side of the ring (SEAT_ARCS: from the viewer's left to their right), each the same line from the middle outward: plate, own space (tasks, radio, tricks), held hand.
```

### The zones
Every member is one line along the axis of their chair, which faces the middle: from the middle outward the plate, their own space and their hand. The chairs go round in the crew's order (`view.order`, clockwise from the viewer, the turn passing to the viewer's left); at two players JARVIS has a chair of its own where the commander seated it.

| Zone | Block | A player can press there |
| --- | --- | --- |
| The plate of each member: the avatar with the turn crown, the name, and "Commander" on the info line of the commander. What a member answered, was named for (missions 5, 11, 33, 41), their role in mission 50, the pink 9 and what they propose in a decision of the crew are the ticker's: its prompt while the step goes on, its history after (a plate has one line, and a status there would say one of them) | `PlayerSeat` (`Seat` for JARVIS, crowned on its turn) | nothing |
| Their own space, between the plate and the hand: their task cards in a row, each with its token, face down once fulfilled; their radio card face up with its token at its top, middle or bottom (the red token alone once the card is played, red beside the card in a dead zone); the tricks they won, a row of backs counted by their edges | `Card`, `Zone`, `Piece` | a face-up card is zoomed; in a handover (five players) a task card of a member, to hand it over |
| An opponent's hand: a small fan of backs that stands | `HeldHand` | nothing |
| JARVIS's seven columns at two players, where a hand stands: each face-up card on its face-down one; a column whose face-down card turned up has one card | `Card`, `Zone` | the commander, on JARVIS's turn: a face-up card it may play (the others dark) |
| The viewer's hand, held at the bottom left of the screen, sorted by color in the rulebook's order (pink, blue, green, yellow, then the rockets), each by its value | `ScreenHand`, `Zone`, `Card` states | on their turn a card they may play (`me.playable`: following suit lives in the engine); in the distress pass a card that is not a rocket; while they communicate, a card they may communicate (`me.communicable`); else a click zooms a card |
| Beside the hand, the actions that have no object (`HandAction`): JARVIS's seat ("After you", "After Bob"); an answer (Yes, No; in mission 5 Well, Not well); the distress signal (Send it: to the left, to the right; one button at two players) and its "no" in one press (the pass icon); a proposal on the table, Accept and Refuse; "Communicate" and, in the window before a trick, "nothing more" (the pass icon); in missions 23 and 40 the tokens kept as they lie (the pass icon); in a handover, no task handed over (the pass icon) | `HandAction` (`TABLE_ICONS.pass` for the pass icon) | the button |
| The middle, during the opening: the task cards not yet given out, in rows of five, face up, or face down in the commander's decision and in the distribution until turned up, each with its token | `Card`, `Zone`, `Piece` | a task left to take (the commander takes JARVIS's); in missions 23 and 40 the task whose token moves, then where it goes |
| The middle, during the tricks: the trick, each card toward the chair that played it; the last trick won lies there until the next card is played, its winning card lifted and lit | `Zone` | a click zooms a card |
| A member the viewer must choose (the commander's pick, the receiver of a handover, mission 50's roles): a light round their line, brighter under the pointer | `Hotspot`, `ZoneGlow` | the member: picked |
| What to do, the mission and the attempt, the history, and the break after a lost attempt: the ticker. The table writes no sentence | `Ticker` of core | nothing |

- A lost attempt: the trick that lost it stays on the table while the move plays out (the engine's clock leaves it `COUNT_SECONDS`), the announcement says the attempt is lost and why, then the ticker's ring says "Attempt 2 is over" and counts down until the clock deals the next one; an attempt lost by a move with no time (a debug command) is dealt by its commander's board after a moment, as Skull King's legacy deal
- No AI plays a seat: the other seats of the sandbox and of `check:board` play the engine's plain `autoPlayFor`, or the API

### The look
The defaults of the binding (`SETTINGS_DEFAULTS` of `src/lib/skin.ts`, exported by `src/index.ts`), each a colour read on official material, for the owner to keep or change in `/gamemaster/the-crew-the-quest-for-planet-nine`. The rulebook's colours were read on `rules.pdf` rendered by PDFKit at six times its size (`scripts/pdf/pdf-pages.swift`), where its fills are flat; the back of the cards on the press kit's photo of the contents (`691868_The_Crew_Contents.jpg`, 2500 by 1811, the field of the back laid face down, pixels 1490 to 1720 across and 1240 to 1590 down):

| Token | Colour | Taken from | Colours |
| --- | --- | --- | --- |
| `surface` | `#182c47` | the back of the playing cards, the mean of its field | the middle of the table (the pool of light of the felt), the panels of the HUD |
| `surfaceDark` | `#060e19` | the same field, its median | the felt beyond the light: the night of the back |
| `background` | `#040616` | the same field, its darkest tenth | the screen behind the HUD, the halo of the words on the table |
| `foreground` | `#f8d8b4` | the peach of the rulebook's summary column, its ink on the night (the ATTENTION bar of p. 3, the notes of pp. 4–20) | the text |
| `accent` | `#de5c39` | the orange frame of the rulebook's example tricks (pp. 4–5) | what can be chosen and what is picked, the primary button, the announcements' rule |
| player colours | `#3d8aca`, `#d982b0`, `#81be76`, `#d8b155`, `#ffffff` | the discs of the four colors in the rulebook's text (blue p. 5, pink pp. 4 and 9, green and yellow p. 4) and the white figure of the rocket's disc (p. 5) | the names on the plates and the avatars, five seats |

The colors of the cards, in the game's Sanity (the `color` field of each `color` document and of each `rocketCard`, seeded as drafts): pink `#d982b0`, blue `#3d8aca`, green `#81be76`, yellow `#d8b155` (the discs of the rulebook, as above) and the rockets `#000000` (the black disc of the rocket, p. 5). The stand-in of a card is its color; its value is written in the colour of the theme that reads best on it.
- The table is the kit's felt (`FELT_MAT`) in the settings' colours: `surfaceDark`, lit in the middle by a pool of `surface`. The cards have the body and the motion of the platform's card tables (`CARD_BODY`, `CARD_MOTION`)
- The in-game UI (`UI_THEME` of `src/lib/ui-theme.ts`): calm motion, round avatars ringed in the accent, the announcements in the title font over the background, the game over in the game's colours; every value a token of the theme (Skull King's). `src/styles.css` keeps the platform's fonts

### What the board asks of Sanity
`loadGameData` (server) gives the board one catalog, read through the public API, published documents only, cached 60 s (`src/sanity/`): the face of each color card and rocket card, the face of each task card and their back, the back of the playing cards, the pictures of the task tokens and of the two sides of the radio token, each color with its name in the language asked, its colour and its pictogram, the colour of the rockets, and the words of the board in the language asked, else English, else `[missing: <key>]` (logged once). A picture it lacks is `null` and the table draws a stand-in; a colour it lacks is the kit's paper. Until the owner publishes, the local board shows `[missing: …]` for every word and every card the kit's paper with its value and its key, in the binding's look (the defaults above): expected, and not worked around (no draft perspective, no token in the browser, no word or colour kept in the code).

### What happens to others
The board draws the view at once and plays the last move out from the log of the table (`useGameLog` of core), as Skull King does: `pacing.ts` gives each event of the move its time (`paceOf` of core) and each card the moment it sets out, and `useMoveClock` holds back what the move ends with (the announcements, the break, the end screen) until it has played out. A table that is opened or reloaded is drawn as it is and plays nothing, but the opening deal when the start screen goes; with reduced motion nothing waits and nothing flies. The Pace folder of the debug panel tunes the times.
- A card played flies from where it was held, a member's fan of backs, JARVIS's column or the viewer's hand, into the trick, each card of a move at its own moment; a card communicated flies from the hand onto the table in front of its player, and from there into the trick when it is played
- A trick won lies whole in the middle, its winning card lifted and lit, until the next card is played; a moment after that card sets out, the trick is gathered face down to the end of its winner's row of tricks (`useSequence` of the kit)
- JARVIS's face-down card turns up where it lay; a task card taken, given out or handed over goes from where it lay to its member; a task fulfilled turns face down
- A new attempt: the trick that lay in the middle goes, and the cards come into every hand from the middle, the fans of the others and the viewer's hand alike
- Every card, task card and token of an attempt is named by the attempt and its id (`ownOf` of `scene.tsx`): the engine issues the ids again at each attempt, and the kit's memory of poses would fly a card of the new attempt from where a card of the attempt before lay with the same id
- The announcements of core, held back while the move plays out: the mission at the start, with the attempt under it; each new attempt; an attempt lost, with its reason under it; the viewer's turn when they have a card to play or a task to take (JARVIS's, for the commander); the mission completed, with the crew on it and the score in the game's words (`announceScore`: the attempts it took, never points)
- The ticker's history: a sentence for each event of the log in the words of the Board · history tab (`historyOf` of `src/lib/history.ts`), grouped into turns by who did it: the player of a member, the commander for JARVIS and for the commander's own steps, and the line before for what is nobody's (a decision taken, JARVIS's card turned up, an attempt lost). A card given in the distress pass is named to its giver and its receiver only, and a task card laid face down is "a face-down task", as the engine's events say

### The edges
- The break after a lost attempt: once the move that lost it has played out, the ticker's ring says "Attempt 2 is over" (core's words for a round, given the game's own word for the attempt, `announceAttempt`) and counts the clock that deals the next attempt; an attempt lost with no clock is dealt by its commander's board after a moment (`LEGACY_DEAL_DELAY` of `game.tsx`)
- A player who does not play: core's vote to play for them (`StalledTurn`), which the engine's `autoPlayFor` answers
- The mission completed: core's end screen (`GameOver`), with the history in its tab, once the last move has played out and its announcement has gone
- A reload in the middle of a game draws the table as it is: nothing flies in and nothing is announced again

### Slices (local commits on `gam-41-the-crew-the-quest-for-planet-nine-folder`, each with its tests green; no push, no pull request: the owner's word)
1. **The plan**: this section
2. **The look**: the colours read on the rulebook and the press kit, the in-game UI on the theme's tokens, a colour for each color and for the rockets in the Studio and the seed
3. **The table with what is static**: every member on the axis of their chair with their tasks, radio, tricks and hand, JARVIS's seven columns, the task cards and the trick in the middle, the catalog read from Sanity and the first words of the board
4. **What a player can do**: the cards of the hand to play, give or communicate, the task cards to take, move or hand over, a member's line to pick, JARVIS's face-up cards, the buttons beside the hand with the pass icon, the prompt of the ticker and the words of the turns. Then, once the branch was rebased on `main`: the kit's felt and the body and motion of its cards in place of the board's copies of Skyjo's (#402), each card named by its attempt, and the game's `check-board.config.mjs` with the game's two to five players in the registry
5. **What happens to others**: the engine's `attempt` and `assign` events carry their task cards, then the motion, the announcements and the sentences of the history
6. **The edges**: the end screen with its history, the vote to play for an absent player, the break of a lost attempt in the ticker, and these notes brought up to what was built

### Checked
On 2026-12-13, on the dev server of this checkout (port 3114), against the preview Supabase project (`pbgo-preview`, which `check:board` named before it began), nothing of the game's Sanity published:
- `pnpm check:board the-crew-the-quest-for-planet-nine --players 2,3,5`: 17 checks, all passed (13 min 46 s; the sheets and `report.json` stay outside the repo)
  - Warm-up: the board drew 3.8 s after the page asked for it
  - Presses, at two, three and five seats: the six moves of `check-board.config.mjs` (`take`, `distress`, `give`, `nothing`, `communicate`, `card`), each pressed with the mouse on the table or beside the hand and answered by the server in 0.4 to 0.8 s
  - Sizes, at two, three and five seats: ten windows (from 1280x720 to 2560x1080, 1024x640, 1024x768, 900x600 and two tablets held upright) by three scenes (the distress decision, the window before a trick, a card to play): the table whole and in the middle, the hand at the bottom left with its buttons beside it, and the platform's boxes off the table from 1280x720 up (`camera.test.ts`). One warning: at 900x600 and two seats, in the play scene, the log of the turns lies over the far end of JARVIS's columns, and its leftmost face-up card cannot be pressed with the mouse there (its keyboard button can). The kit keeps the table of a small window whole and big in the middle rather than small and clear of the boxes, and the camera already stands as far back as 30 px a unit allows (`LEAST_UNIT`): left as it is
  - Scenarios, at two, three and five seats: the seven cases of `GAME.debug` the config names (`distress`, `communicate`, `trick`, `lost`, `opening`, `turn`, `over`), each seen on the table about half a second after its move: the cards given round in the distress pass, a card communicated onto its player's space, a trick that lost the attempt left in the middle, the attempt lost announced with its reason and the ticker's ring ("… is over") counting to the next attempt, dealt and announced; the opening deal and the mission announced; the viewer's turn announced; the victory announced with the crew
  - Reload, at two, three and five seats: the table drawn as it was, nothing flying in and nothing announced again
  - Opening, at two, three and five seats: the start screen's "I'm here", then the deal into every hand and the mission announced with the attempt under it
  - Absent, at two seats: the table waited for Ben, "Play for them" was offered and played his move
- `--reduced-motion`, the scenarios at two and five seats: 3 checks, all passed; nothing flies, and the announcements and the break are said at once. Its one warning is motion.dev's notice in the console that reduced motion is on
- In every run, and not the board's: `[missing: …]` for every word and the kit's paper for every card (nothing is published), three.js's `THREE.Clock` warning and the dev server's 404 for a lazy chunk (Friction)
- Not checked: a phone (the game keeps the platform's desktop-only screen below 900 px: `interface.desktopOnly` is not set), the lobby and a rematch by hand, a table played in two browsers by hand, the words, colours and pictures once published, and sounds (none plays: the game has no file of its own)

### Friction with the table's blocks
- The kit's `standIn` writes its label in one dark ink, which a black rocket swallows: the board paints the value and the slot of a card's stand-in itself (`cardStandIn` of `textures.ts`), in the ink of the theme that reads on the card's colour
- The two sides of the radio token are pictures of the `game` document, with no colour of their own: until the owner's pictures come, both stand-ins are the kit's paper, and a used token (red) looks like an unused one (green). The ticker and the history say which
- `HandAction` has no selected state: once "Communicate" is pressed, the button says "Play instead" rather than staying lit
- A task card that is picked lifts, and its token, a `Piece` that lies on it, does not lift with it: the card covers its token while it is picked
- The kit's memory of poses (a card that mounts with the id of a card just gone flies from it) meets ids issued again at each attempt: the board names a card by its attempt (above)
- The card's power above the hand (`hint`, #415) is not used: a card of The Crew has no power to tell

### Friction elsewhere (core, the engine, the tools)
- Core's `winnerAnnouncement` says a score in points: the board gives its own word for it, `announceScore`. Core's end screen has no such word: its result says the attempts as points ("2 pts")
- No kind of announcement says a round lost: an attempt lost is announced as a round ("round", the kind of a new attempt too)
- The ticker's break says "Round 2 is over" unless the board gives its `unit`: the board gives "Attempt 2"
- The history could name a task only from the view of the moment, which no longer has the tasks of an attempt before: the engine's `attempt` and `assign` events carry their task cards (slice 5)
- The window before a trick costs one press per player who may still communicate, at every trick (the validated reading): the board makes it the one pass button ("Nothing to communicate"); no pass for the rest of the attempt is offered, since the engine has none
- At two players the distress signal is one button, which sends the left: the pass goes to the other player either way. A player who has passed in a decision of the crew has no button left: the engine waits for the others
- The lobby cannot set the mission ("Engine", Friction): a table plays the mission of the game's settings, 1 unless changed; `check:board` makes its tables with mission 3 (two tasks), which its plain moves complete
- The registry had no number of players for the game, which `check:board` reads for its seats: 2 to 5 (`packages/games/src/registry.ts`)
- Core's victory announcement shows four faces at the most (`HERO_MAX`): at five seats one member of the crew that won is left out of the faces, though its line names all five
- `check:board`'s `absent` warms a table up with a number of moves and then waits: when the table then waits for the viewer, nobody is offered to be played for. Two of the first runs, at two and at three seats, ended on the viewer's own turn and nothing was offered; at five seats, and at two seats in the full run ("Checked"), the table waited for another player, and "Play for them" played their move
- Seen in every run, and not the board's: three.js warns that `THREE.Clock` is deprecated (through the kit), and the browser reports a 404 for a lazy chunk of `game.tsx` from the dev server, the board drawing all the same

### The next step needs
- The owner: to read the French drafts of the board's words (the Board tabs of `texts`), then to publish `texts` and every draft of the game, the colours of the colors and of the rockets with them; until then a board reads `[missing: …]`. Spanish and German are empty, for a later pass
- `game-assets`: the 101 slots of pictures (the playing cards and their back, the task cards and their back, the task tokens, the two sides of the radio token, the pictograms of the colors): the board reads each one as it is published, with nothing to change in the code
- `game-go-live`: the victory phrases in the seed (`[missing: victoryPhrases]` until then), the `live` flag of the registry and the checks of production

## Pictures
The seed has 101 slots (`docs/content-pipeline.md`, "The Crew: The Quest for Planet Nine slots"), filled at the next step (`game-assets`). The owner's material has no file of a card, a token or a pictogram yet: `~/Companies/PBGO/_ASSETS/catalog/games/the-crew/` holds the publisher's press kit (the 3D box, its back and its contents), which has no slot. Until those files come, the slots answer to their own names (`color-card-pink-7`, `task-token-omega`, `card-back`…) and check no proportions; `game-assets` adds the names of the owner's files and the proportions of the cards.
- The logo and the favicon are the pictures of the platform's entry (`~/Companies/PBGO/assets/the-crew/the-crew-the-quest-for-planet-nine/platform/`), which fill their slots under their own names: `game-the-crew-the-quest-for-planet-nine-logo.svg`, the white lettering of the rulebook's cover, the shared `settings.logo` (the dark start screen of a table shows it as it is), and `game-the-crew-the-quest-for-planet-nine-icon.png`, the owner's square icon, an astronaut's helmet (512 px), the shared `settings.favicon`
- A color card prints its value and the symbol of its color, and a task card is a small version of it: the board draws neither
- Not in this Studio: the cover, the background and the box of the entry (the catalog's pictures), the press kit's pictures, and the logbook, whose 50 missions are the engine's

## Assets
Pictures and sounds live in the game's Sanity project, never in the repo: `apps/web/public` holds the platform's own files only (`favicon.ico`), and `registry.test.ts` fails on any other file there, so a game has no folder in it and no `asset()`. Sources (PDF, PSD, HD visuals) go in `games/<slug>/assets/`, ignored by git.

## Admin UI
- `/gamemaster` (every game's admin, `/gamemaster/<slug>/...`) uses the PBGO platform design system (black and white, dark only, Geist, shadcn preset `beEgoY8u` adapted), scoped by the `.platform` class. The reference of every token and component is the design docs, `/docs/design` (`docs/design/` at the repo root)
- Components live in the shared package `@pbgo/ui/platform/*` (`packages/ui/src/platform`), the game's in `@pbgo/ui/game/*`. To add one: `pnpm dlx shadcn@latest add <comp>`, move it to `packages/ui/src/platform` (or `game`), replace the `@/lib/utils` imports with `../utils`, and keep it dark-only and token-only (no `dark:` variant, no colour, font or size of its own; see `docs/design/01-guidelines/01-principles.md` at the repo root)
- The board and the screens around it keep the game's theme (colors and fonts set in Admin › Visual)

## In-game UI
Ticker, announcements, takeover pill, chat, players list, menu of the game, seat label and game over are shared: same markup and logic for every game (`@pbgo/core/components/game`). The announcements, the takeover pill, the seat label and the end screen (`GameOverCard`: how it ended for the player, the podium, the scores in a table with the statistics and the history in tabs when the board gives its `history` to `<GameOver history={history} />`, "Continue" and "Rematch") are the table's: drawn in the game's own look and tuned by `UI_THEME`. The ticker, the list of the players with their scores and the chat are around the table: drawn in the game's look from its skin, with no group of `UI_THEME`; they read the view (`standings` for the scores). The menu of the game is in the social dock, the one island of the platform's look.
- Through `UI_THEME` (optional, exported by `src/index.ts`, type `UiTheme` of `@pbgo/core/lib/binding`): `motion` (`"calm"` by default, `"lively"` adds confetti, springs and the emoji burst), `announcement` (`font`, `color`, `outline`, `shadow`, `veil`, `rule`, `confetti`), `seat` (`shape`, `ring`, `font`, `name`), `gameOver` (`surface`, `border`, `radius`, `ink`, `accent`; `frame` is no longer read). CSS values, `var(--…)` works
- The Crew's look: `src/lib/ui-theme.ts` (the in-game UI: calm motion, round avatars ringed in the accent, every value a token of the theme), `SETTINGS_DEFAULTS` and `DEFAULT_SKIN` of `src/lib/skin.ts` (the colours read on the rulebook and on the back of the cards, see "Board", The look) and `src/styles.css` (the platform's fonts). The table is the kit's felt in the settings' colours (`matOf` of `board/textures.ts`). Colours saved in the gamemaster (Sanity `settings`) override these code defaults
- Never fork or restyle one of these components, and never override their CSS from the game: ask for a field in `UiTheme` instead
- The board is drawn behind the platform's start screen (PLT-107): `BoardProps` gives it `held` (hold the opening, the camera's entrance and the first announcement, until it turns false), `onLoaded` (call it once the board is drawn and its pictures are in: the player is then ready once they have pressed the button of the screen too) and `onProgress` (how far it is, 0 to 1, for the collective bar). A board on the shared `Table` passes `held` and `onLoaded` to it, and one that loads pictures without suspending calls `onLoaded` and `onProgress` itself
- The board's own overlays use the variant `short` (`@media (max-height: 30rem)`, keyed on height) for a phone held sideways, and `useMotion()` (`@pbgo/core/lib/use-motion`) before any `motion/react` animation: reduced motion means fades only
- New player-facing labels of the shared UI are `UI_TEXTS` keys of `@pbgo/studio-kit`, written in English (`ENGLISH_ONLY_TEXTS`) until the language pass translates them, never text in a component
- A player's name on the board is the shared seat label: `SeatLabel` in the DOM, `PlayerSeat` of `@pbgo/table` on the table (it paints the same avatar with `SeatAvatarMesh`), with `imageUrl` for an account picture later (PLT-13)
- The reference is `/docs/design/in-game` (`docs/design/04-in-game/` at the repo root): the template and Courtisans side by side (seat label, the five announcements, the end screen)

## Tech stack
- Next.js 16 (App Router, React 19), Tailwind 4, shadcn/ui, motion, sonner
- Table: three + @react-three/fiber + drei, the table and the cards are the shared `Table` and `Card` of `@pbgo/table`, leva settings (debug panel `Shift+D` or `?debug`, never on the production deployment)
- Realtime: Supabase (Postgres + Realtime broadcast), authoritative logic on the server (Next.js API routes of apps/web)
- Sanity (standalone studio `apps/studio`) for texts and media; the rules are a link to the publisher's PDF, per language, in `settings` (Gamemaster › Mechanics)
- Vitest for the engine · pnpm workspaces · Vercel

## Adapting to a new game
Every job has a skill (`.claude/skills/README.md`: `game-new`, `engine-rules`, `engine-board`, `game-go-live`), and `pnpm check:game <slug>` says how far a game has got.
1. `pnpm new-game <slug>` (the skill `game-new` runs it for the owner, then `pnpm go-live`, `pnpm game-rules` and `pnpm setup-env`: the Sanity project, its Studio and the rules PDFs): copies this folder, renames the packages and registers the game in `packages/games`
2. Write the engine in `packages/engine/src/<game>/` (types, `GameDefinition`, tests), then `export { myGame as GAME }` in `src/index.ts`
3. Declare the game options in `options`: the lobby renders them on its own. They name no text: their words (and those of the lines of the score, `scoreLines`) are written in the game's Sanity, Copy › Options
4. Implement `waitingFor` and `autoPlayFor` (see "Turns and absent players" below), and list the codes of your own errors in `ERROR_CODES` of `src/lib/site.ts` (the shared ones, `SHARED_ERROR_CODES` of the kit, are worded by the platform and stay out; `src/error-codes.test.ts` checks it): their messages, like every text of the game (description, victory phrases), are written in Sanity (Gamemaster › Copy), never in the code
5. Set the defaults (`src/lib/site.ts`, `DEFAULT_SKIN`, `SETTINGS_DEFAULTS`: names, colours, player colours, never a text), then tune the rest in `/gamemaster/<slug>`; Launch › Content lists the texts Sanity does not hold yet; adapt `board/scene.tsx`, `camera.ts`, `layout.ts`, `textures.ts` and `game/game.tsx` (the canvas, the camera and its entrance, the endless table, the share photo, the card itself and the placing of cards in a zone are `@pbgo/table`'s: a game gives the `Table` its camera settings, a `Zone` a layout (built with the shared helpers `fan`, `row`, `pile`, `grid`, `seats`, or by hand) and its cards two textures and a size, and never copies them)
6. Adapt `src/takeover.test.ts` to the new engine: it plays a whole game where players are absent and the others take over (`pnpm --filter @pbgo-game/<slug> test`). Keep `src/conformance.test.ts` green too: it plays the engine the way the server does and fails with the rule of the contract that is broken; give it the `secretsFor` of the game (what a seat must never see of the others)
7. Extend the glossary above
8. Check the board in a real browser with `pnpm check:board <slug>` (it needs `pnpm dev`): add the game's `check-board.config.mjs`, how its seats play and what the viewer presses and where (`games/flip-7/check-board.config.mjs` is a model, `docs/scripts.md` has the keys); without it the tool checks only the platform's parts

## Turns and absent players
- `waitingFor(state)`: ids of the players the game waits for, in seat order, no duplicates: the commander on the commander's steps (seating JARVIS, moving a token, a pick) and on JARVIS's turns; the player whose turn it is to take a task, to answer or to play a card; several players in the window before a trick, in a decision the crew takes together and in the distress pass; nobody in the break between two attempts and once the mission is completed. **Public**: the server sends it to every viewer, so it names nobody from what is hidden (in the window, every player who may still communicate by the rules, whatever their hand)
- `autoPlayFor(state, playerId, at?)`: completes the current step of that one player. Legal, deterministic (seeded streams only, no `Math.random` or `Date.now`), `EngineError("NOT_WAITING")` if they are not waiting; what it plays is in "Engine", "Absent player"
- Absent player (core): after `settings.turnTimeout` without a move, the present players vote per absent player (`POST /api/<slug>/games/<code>/takeover`, `StalledTurn`); a player is played for once every other member seen in the last 75 s voted for them. The game has nothing else to write
- Clock: no step has a clock. A lost attempt starts the kit's break (`startBreak`, the count of the board and the time to read it), `nextDeadline(state)` gives its end with the system action `nextRound` (never in `clientActions`), which deals the next attempt; an attempt lost by an action with no time (`at`) waits for its commander's `deal`. Each action carries the time the server plays it at (`at`), an engine never reads a clock. Details: `docs/engine/02-components/20-timers.md`
- Simultaneous step: the distress pass, `Submissions<number>` in the state, resolved inside the `apply` of the last card given, `waitingFor` = `pendingSubmissions(gifts, seats)`, the view only says who has given. The state is `jsonb`: never take an order from the keys of an object, take it from an array (`state.seats`, `state.order`)
- Board: `<Ticker waitingFor={game.waitingFor} prompt={…} …/>` (`prompt` is what to do now: one sentence in the game's words while the viewer has something to do, `null` when not; the table writes no sentence) and `<StalledTurn onUpdate={onUpdate} />`; a player can leave `waitingFor` without acting (someone played for them), so the board follows the view
- Details and rationale: `template/docs/GAME_GUIDE.md` (section 2)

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

## Principles
- The server is the only source of truth; each player only gets a filtered view
- The game's rules live in the engine only
- `debug` (START / NEXT TURN / END) is off in production unless `DEBUG_GAMES=1`

## Commits
Gitmoji format: `<emoji>(<slug>): <description>`

Commit often, one commit per significant feature.
