# Secret Hitler · Play Board Games Online

Secret Hitler, served by `apps/web` at `/secret-hitler` (not live: playable outside production only). Created from `template/` by `pnpm new-game`. The engine (`packages/engine`) is Secret Hitler's own and the binding plays it on a board of its own (see "The board"), prepared ahead of the /add-game gates: the brief and the plan wait for the owner's yes, and the game has no Sanity project yet. Full guide: `template/docs/GAME_GUIDE.md`.

## Engine (groundwork, written ahead of the /add-game gates)

Written from the rules spec, `docs/games/secret-hitler/rules.md` (Goat, Wolf & Cabbage, 2016, CC BY-NC-SA 4.0), which is a draft: its open points are not validated by the owner yet. Every open point is coded with the reading the spec proposes; the switches are in `packages/engine/src/readings.ts`, the powers of the Fascist tracks in `FASCIST_TRACKS` of `catalogue.ts`, and each other reading is named by an `OPEN POINT` comment where it is coded. When the owner validates or changes one, change it there and its test.

- **Rules as coded**: the spec's sections Setup, How a game goes, Rules and End and scoring, page by page; 5 to 10 players; no option, no variant, no clock.
- **Who sees what**: the spec's section of that name. A role card and a Policy tile are opaque ids (`issueIds`, a side stream); every Policy of a reshuffle is issued a new id (`reissueIds`), so a tile cannot be followed back into the deck. The view gives: one's own role and party, the night's knowledge (`me.knows`), one's investigation results, the government's hand (the President's three; the Chancellor's two, which the President sees too), the Policy Peek to the President while it lasts; publicly the tracks, the tracker, the placards, the last ballots, the counts of the piles, who is term-limited, investigated, executed or shown not to be Hitler. Every role is revealed once the game is over; discards never are. `standings: none` (no points, hidden teams).
- **Who is waited for**: one office at a time (`nominate`, `president`, `chancellor`, `veto`, a power: the President; `chancellor`: the Chancellor), and every living player at once during a `vote` (`Submissions`, resolved in the step of the last vote; a vote is final, `ALREADY_VOTED`).
- **The end**: the four ways of p. 2; the winning team at rank 1, the other after it, totals 0, no score line (`scoreLines: []`).
- **Absent players** (open point): first eligible nominee clockwise, Nein, discard the first Policy dealt (the Chancellor enacts the second), no veto asked, a veto refused, a power on the first player clockwise it may choose, the Peek ended.
- **Debug**: `turn`, `round`, `over`, `elect`, `fail`, `dangerZone`, `vetoUnlocked`, `liberalLast`, all with legal moves only.

| Thing | Block |
| --- | --- |
| Roles, Policies | `issueIds`, `reissueIds`, `keyOfId`, `faceOfId` of the kit; a catalogue in `catalogue.ts` |
| Deck and discard | arrays of ids, `shuffle`; reshuffle in `round.ts` |
| Vote | `Submissions` (`openSubmissions`, `submit`, `allSubmitted`, `revealSubmissions`, `submittedFlags`) |
| Rotation | `nextSeat` skipping the executed |
| Tracks, tracker | arrays of ids and a number; the board's `Track` of `@pbgo/table` when drawn |
| Log | `noteEvent` with `to` and `masked` for the private moments (role and night, the draw, the hand-over, the discards, an investigation, the Peek) |

**State** (`types.ts`): `seats`, `roleIds`, `policyIds`, `rng`, `idsRng`, `roles` (by seat), `deck`, `discard`, `liberal`, `fascist`, `tracker`, `president`, `rotation` (whose left the next regular candidate is found from: a Special Election keeps it on its caller), `chancellor`, `lastElected` (term limits), `votes`, `ballots`, `hand`, `vetoRefused`, `investigations`, `executed`, `notHitler`, `phase`, `ending`. **Actions**: `nominate`, `vote`, `discard`, `enact`, `veto`, `answerVeto`, `investigate`, `specialElection`, `execute`, `endPeek`. **Own error codes** (`OWN_ERROR_CODES`, worded in Sanity later): `TERM_LIMITED`, `ALREADY_VOTED`, `ALREADY_INVESTIGATED`, `VETO_LOCKED`, `VETO_REFUSED`.

Tests: a file per part (`catalogue`, `setup`, `election`, `powers`, `veto`, `view`, `autoplay`, `debug`, `game`), `simulation.test.ts` (240 random games, 5 to 10 players, a third of the moves absent, every move checked against the rules written again, every case and every ending met). The contract suite (`conformanceProblems` with a `secretsFor` written again from the spec) runs from the binding, `src/conformance.test.ts`.

## The board (prepared ahead of the gates: not yet seen by the owner)

The binding exports `GAME` from `@secret-hitler/engine`; `ERROR_CODES` is `OWN_ERROR_CODES`. The board follows the table study (`table.md` of the pipeline's folder: zones, elements) and the family's rules (`docs/engine/04-build-a-game/11-what-every-game-does.md`); the model games are `games/timebomb` (hidden roles, seats) and the template (hand, pacing, camera). Brief: not asked yet; every answer below is the default of the page, to confirm.

| Zone | Block | What the viewer presses |
| --- | --- | --- |
| Liberal board (5 spaces, "Liberals win" under the last) | `Track` plates in the Liberal stand-in colour, a `Zone` of the Policies enacted on them | A Policy enacted: held up (`CardFocus`); while the Chancellor has picked a Liberal Policy, the board is lit (`ZoneGlow`, `Hotspot`) and enacts it |
| Fascist board (6 spaces, the power of each space and "Veto" from the fifth written under it, `TableText`) | the same, Fascist colour | the same for a Fascist Policy |
| Election Tracker | `Track` of four small plates ("Chaos" at the last) and a `TrackMarker` in the accent colour | nothing |
| Draw pile, Discard pile | `Pile` (writes its count) | the Discard pile is lit while the President has picked a Policy, and discards it |
| Seat | `PlayerSeat`: the office as the line ("Presidential Candidate", "President", "Chancellor Candidate", "Chancellor"), the marks as the status (Executed, Term-limited, Not Hitler, Investigated, Voted); an executed player's cards `out` | a seat the President may choose (nomination, Investigate, Special Election, Execution) is lit and pressed (`PressArea`: `ZoneGlow` + `Hotspot` over the plate and the play area) |
| Play area of a seat | `Zone`s: the ballot (face down once cast, face up after the election until the next vote), the Secret Role (face up for the viewer, the roles the night shows, every role at the end), the Party Membership (the viewer's, and the one their investigation showed) | a face-up card is held up (`CardFocus`) |
| Others' hands | `HeldHand` of backs: the President's three, the Chancellor's two, coming out of the Draw pile | nothing |
| Viewer's hand | `ScreenHand`: Ja! and Nein during a vote they have not cast (pick, then press it again or the lit ballot place: the vote is final), the government's Policies (pick, then the lit Discard pile or track), the Policy Peek | `HandAction` round buttons with icons: veto (Chancellor, once unlocked), agree / refuse (President), done (Peek) |

- Moments of information (`useInfoMoments`): the viewer's role at the start, the result of their investigation, being investigated, being nominated Chancellor. Announcements: the start (with the role), "your turn" for an office, the election's result, a Policy enacted, chaos, a veto agreed, an execution, the winning team and how.
- Pace (`pacing.ts`, `useMoveClock`): the ballots turned together and held to be read, the three Policies drawn out of the Draw pile, a Policy enacted flying from the Chancellor's hand (or the top of the deck in chaos) to its space.
- Look: stand-ins. `SETTINGS_DEFAULTS` and `DEFAULT_SKIN` hold colours read by eye from the study's photos, no measured pixel (the art is not chosen); the cards are the kit's `standIn` in `lib/parties.ts`'s colours with the name of their slot; the cloth has no motif. Replace all of them once the owner's art is in Sanity.
- Words: no Sanity project yet, so the board reads `DEFAULT_WORDS` of `lib/words.ts` (English drafts) through `DEFAULT_CATALOG` of `lib/catalog.ts`; `catalogOf` lays Sanity's words over them once `loadGameData` exists. `WORD_FIELDS` is the list of keys of the "Board" tab of `texts` for `game-sanity-create`; the picture slots are `PictureSlot` of `lib/catalog.ts` (the study's Assets, but the boards and placards, which the board draws as plates and plate lines).
- Not done yet: `check-board.config.mjs`, a drag of a hand card onto its place (`useHandDrag`), the boards' art laid under the tiles (`Playmat`, `pathSpaces`), the share of the end (celebration), a phone check, `pnpm check:board`.

### Friction

- None in the kit for this game: every rule sits on an existing block. The kit has no "one-shot acknowledgement" step for a private look (the Policy Peek), so the engine has an `endPeek` action.

## Code conventions
- **All code is in English**, the game's vocabulary included: functions, variables, types, files, folders, API routes, URLs, SQL tables and columns, storage keys, error codes, comments.
- **Multilingual by design**: only player-facing texts are in French (or another language), and a game's texts live in Sanity only (`localeString` / `localeText` fields): no copy in the code, and a text reads the language asked, then English (the default language and the fallback), then `[missing: <key>]`. Only the platform's own labels (`UI_TEXTS` and their translations in `@pbgo/studio-kit`) are in code. Never a French word in an identifier.
- Few comments, explicit names.
- Game glossary (FR → EN), to extend for each new game:
  - partie → `game` · joueur → `player` · pseudo → `nickname` · hôte → `host` · moi → `me`
  - manche → `round` · tour → `turn` · pli → `trick` · main → `hand` · paquet/pioche → `deck` · carte → `card`
  - vue → `view` · état → `state` · résultats → `results` · vainqueur → `winner` · journal → `log`
  - règles → `rules` · réglages → `settings` · annonce → `announcement` · partage → `sharing` · tâche → `task`

## Structure
- `package.json` — `@pbgo-game/secret-hitler`, the binding package that `@pbgo/games` loads on demand
  - `src/index.ts` — shared by the server and the client: engine `GAME`, site constants (`src/lib/site.ts`); optional `SOUNDS`, `DEFAULT_SKIN`, `UI_THEME`, `SETTINGS_DEFAULTS`, `ERROR_CODES`, `REACTIONS`, `STUDIO_URL`
  - `src/ui.tsx` — client components: `Logo`, `Game` (the board, loaded with the first game so the screens around it do not pull in three.js)
  - `src/server.ts` — server only: everything of `index.ts` plus the optional `loadSetupData` (data given to `GAME.setup`), `loadGameData` (`data` prop of the board), `ROUTES` (the game's own API routes, `/api/<slug>/games/<code>/<route>`), `SEO`
  - `src/runtime.tsx` — the game's client runtime (`styles.css`, fonts, `BindingProvider`), mounted by the `[game]` layout of apps/web for this game only
  - `src/lib/site.ts` — `SLUG`, name, keywords, author, contact, `ERROR_CODES` (no tagline, no description: those are texts, they live in Sanity)
  - `src/lib/sounds.ts` — `SOUNDS`: the shared effects (`SHARED_EFFECTS` of core) as they are; the table's cards play `hover`, `select`, `slide` and `place` by themselves, the announcements `turn` and `victory`, and a game adds its own beside and a line of its log makes its sound with `useLogSounds`. The files are the owner's, uploaded in Gamemaster › Audio (`docs/engine/02-components/28-sounds.md`)
  - `src/components/game` — the board (`game.tsx`: table, announcements, debug)
  - `src/lib/words.ts`, `catalog.ts`, `history.ts`, `parties.ts` — the board's words by key (English drafts until Sanity), the catalog the board reads, the sentences of the history, the stand-in colours
  - `src/components/board` — react-three-fiber scene on the shared tools of `@pbgo/table`, built the way the shipped games are (Odin, Skull King and Skyjo are the models): `layout.ts` (the seats on `SEAT_ARCS`, a card and a plate a little smaller as the table grows, the other players' `HeldHand`, the viewer's `ScreenHand` with its `anchor` near the middle, the trick in the middle and the row of bids), `camera.ts` (`fitCamera` with `nearFit`: the near camera of every card game, and the share photo), `pacing.ts` (the timeline of the moves read from the log with `paceOf`: a card played, a trick won, a new round, which `useMoveClock` plays one after another), `scene.tsx` (the `Table` with the game's cloth, `gameCloth(theme.surface)`, `TABLE_VIGNETTE` and `round` for the shuffle between rounds, `CardLook` of the family, `PlayerSeat` with the game's lettering and its status line, a hand card picked then played on the lit trick, `ZoneGlow`, or dragged there with `useHandDrag`, the trick's cards opened with `CardFocus`), `bids.tsx` (the row of bid cards across the middle, the bids told on the plates), `textures.ts` (the demo paints its faces because it has no Sanity: a game reads its faces from Sanity, `games/odin`'s `useFaces` is the model); the table writes nothing of whose turn it is, the crown and the ticker do
- `packages/engine` — `@secret-hitler/engine`, pure TypeScript engine (no UI), tested with Vitest; re-exports `@pbgo/engine-kit`
  - `@pbgo/engine-kit` (every helper is documented in `packages/engine-kit/README.md`): `GameDefinition<State, Action, View>` (`setup`, `apply`, `view`, `isOver`, `options`, `clientActions`, `waitingFor`, `autoPlayFor`, `debug`, and `step` / `autoPlayStep` / `setupStep` for a game that says what its moves did: the demo does, and its history is the log of the table, `useGameLog`), declarative game options (`number` / `choice` / `boolean`, `defaultOptions`, `normalizeOptions`), `EngineError`
    - Turns (engine contract v2): `waitingFor(state)` = the players the game waits for (several on a simultaneous step), `autoPlayFor(state, playerId)` = plays for one of them; `activePlayer` and `autoPlay` are `@deprecated`. Read them through `waitingPlayers`, `currentPlayer`, `canPlayFor`, `playFor`, `playOn`, never call the hooks directly
    - Simultaneous step: `Submissions<T>`, `openSubmissions`, `submit`, `pendingSubmissions(submissions, seatIds)`, `allSubmitted`, `submittedFlags`, `revealSubmissions(submissions, seatIds)`
    - Card games, seeded and pure: `createSaveableRng` / `restoreRng` / `shuffle` / `sideSeed` (a stream carried from one action to the next), `issueIds` / `reissueId` (numeric opaque card ids; a card that goes back into hiding gets a new one), `draw` / `peek` / `insertAt` / `reshuffleDiscard` / `drawWithReshuffle` / `deal` (piles, top first), `viewLog` (a log filtered per viewer), `roundsOutcome` / `sumRounds` / `ranks` (scores over rounds until a target)
    - Lean state (every game): the state holds ids and numbers only, no display data, no derived values, no log
  - `src/demo/` is the demo game (with a simultaneous step: the secret bids of the `bids` option); `src/index.ts` exports `GAME` = the active game
- `apps/studio` — `secret-hitler-studio`, Sanity Studio built with `createStudioConfig` of `@pbgo/studio-kit` (shared singletons `settings`, `interface`, `audio`, `texts`, no rules document); only `schemaTypes/game.ts` is the game's own (the images of the table, in tabs: add a tab per family). The forms follow the rules of the skill `game-sanity-create` (`.claude/skills/`), kept for the whole Studio by `studio-forms.test.ts` (`pnpm --filter secret-hitler-studio test`; `pnpm new-game` copies it into the new game)
- Everything else (the table page, chat, game over, sharing, admin, API routes) comes from `@pbgo/core` and is the same for every game. A table is opened, joined and started on the platform's page of the game, `/game/<slug>` (`/template` shows it; in development every game has one, live or not)

## Assets
Pictures and sounds live in the game's Sanity project, never in the repo: `apps/web/public` holds the platform's own files only (`favicon.ico`), and `registry.test.ts` fails on any other file there, so a game has no folder in it and no `asset()`. Sources (PDF, PSD, HD visuals) go in `games/<slug>/assets/`, ignored by git.

## Admin UI
- `/gamemaster` (every game's admin, `/gamemaster/<slug>/...`) uses the PBGO platform design system (black and white, dark only, Geist, shadcn preset `beEgoY8u` adapted), scoped by the `.platform` class. The reference of every token and component is the design docs, `/docs/design` (`docs/design/` at the repo root)
- Components live in the shared package `@pbgo/ui/platform/*` (`packages/ui/src/platform`), the game's in `@pbgo/ui/game/*`. To add one: `pnpm dlx shadcn@latest add <comp>`, move it to `packages/ui/src/platform` (or `game`), replace the `@/lib/utils` imports with `../utils`, and keep it dark-only and token-only (no `dark:` variant, no colour, font or size of its own; see `docs/design/01-guidelines/01-principles.md` at the repo root)
- The board and the screens around it keep the game's theme (colors and fonts set in Admin › Visual)

## In-game UI
Ticker, announcements, takeover pill, chat, players list, menu of the game, seat label and game over are shared: same markup and logic for every game (`@pbgo/core/components/game`). The announcements, the takeover pill, the seat label and the end screen (`GameOverCard`: how it ended for the player, the podium, the scores in a table with the statistics and the history in tabs when the board gives its `history` to `<GameOver history={history} />`, "Continue" and "Rematch") are the table's: drawn in the game's own look and tuned by `UI_THEME`. The ticker, the list of the players with their scores and the chat are around the table: drawn in the game's look from its skin, with no group of `UI_THEME`; they read the view (`standings` for the scores). The menu of the game is in the social dock, the one island of the platform's look.
- Through `UI_THEME` (optional, exported by `src/index.ts`, type `UiTheme` of `@pbgo/core/lib/binding`): `motion` (`"calm"` by default, `"lively"` adds confetti, springs and the emoji burst), `announcement` (`font`, `color`, `outline`, `shadow`, `veil`, `rule`, `confetti`), `seat` (`shape`, `ring`, `font`, `name`), `gameOver` (`surface`, `border`, `radius`, `ink`, `accent`; `frame` is no longer read). CSS values, `var(--…)` works
- The template wears the look of the family (the shipped games): round plates (`seat.shape: "disc"`), the platform's type (no font in `src/styles.css`: a game's fonts are its Sanity settings' files), an end card of `radius: "2rem"` drawn from the theme's tokens (`src/lib/ui-theme.ts`), and a table that is the game's cloth with its vignette. Its colours are stand-ins marked `template-look` (`SETTINGS_DEFAULTS` of `src/index.ts`, `playerColors` of `src/lib/skin.ts`): the first slice of a game's board replaces them with the colours of its box (the table's colour at about 72 % of the box's lightness and saturation, the motif of the cloth cut from the game's own art), and `pnpm check:game` fails while the mark is there. Colours saved in the gamemaster (Sanity `settings`) override these code defaults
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
5. Set the defaults (`src/lib/site.ts`, `DEFAULT_SKIN`, `SETTINGS_DEFAULTS`: names, colours, player colours, never a text), then tune the rest in `/gamemaster/<slug>`; Launch › Content lists the texts Sanity does not hold yet; adapt `board/scene.tsx`, `camera.ts`, `layout.ts`, `pacing.ts`, `textures.ts` and `game/game.tsx` (the brief of the game and the model game it names come first: `docs/engine/04-build-a-game/11-what-every-game-does.md`) (the canvas, the camera and its entrance, the endless table, the share photo, the card itself and the placing of cards in a zone are `@pbgo/table`'s: a game gives the `Table` its camera settings, a `Zone` a layout (built with the shared helpers `fan`, `row`, `pile`, `grid`, `seats`, or by hand) and its cards two textures and a size, and never copies them)
6. Adapt `src/takeover.test.ts` to the new engine: it plays a whole game where players are absent and the others take over (`pnpm --filter @pbgo-game/<slug> test`). Keep `src/conformance.test.ts` green too: it plays the engine the way the server does and fails with the rule of the contract that is broken; give it the `secretsFor` of the game (what a seat must never see of the others)
7. Extend the glossary above
8. Check the board in a real browser with `pnpm check:board <slug>` (it needs `pnpm dev`): add the game's `check-board.config.mjs`, how its seats play and what the viewer presses and where (`games/flip-7/check-board.config.mjs` is a model, `docs/scripts.md` has the keys); without it the tool checks only the platform's parts

## Turns and absent players
- `waitingFor(state)`: ids of the players the game waits for, in seat order, no duplicates; one player per classic turn, several on a simultaneous step, none when the game is over. **Public**: the server sends it to every viewer, so never drop a player from it when that would reveal something hidden
- `autoPlayFor(state, playerId, at?)`: completes the current step of that one player. Legal, deterministic (seeded streams only, no `Math.random` or `Date.now`), `EngineError("NOT_WAITING")` if they are not waiting. The server uses it for an absent player, and `at` is the time it plays it at
- Absent player (core): after `settings.turnTimeout` without a move, the present players vote per absent player (`POST /api/<slug>/games/<code>/takeover`, `StalledTurn`); a player is played for once every other member seen in the last 75 s voted for them. The game has nothing else to write
- Clock (the demo's option `turnSeconds`): the state keeps the clock of the step as a `Timer` (`startTimer(at, seconds)`), `begin(state, at)` starts the first one when the table goes live, `nextDeadline(state)` says when the game needs the clock next and the system action to play then (`systemAction("timeout", at)`, never in `clientActions`), and the view gives the length of a step (`timer: { seconds }`). Each action carries the time the server plays it at (`at`), an engine never reads a clock, and the server plays the deadline on the first request that looks at the table, at the time it was due. The board draws `<Timer endsAt={deadlineAt} seconds={view.timer.seconds} …/>` from `BoardProps.deadlineAt` (`board/scene.tsx`, `timerSpot` of `board/layout.ts`). Details: `docs/engine/02-components/20-timers.md`
- The bids are asked on the table with bid cards of the game's own look (`board/bids.tsx`, `bidRowPose` of `board/layout.ts`, `bidFaceTexture` of `board/textures.ts`): a row across the middle, the card pressed stays lit a moment and the row leaves; who has bid, and then each bid and the tricks won, are the status line of the plates. Each bid card is a card of the kit, so it has its hidden keyboard button
- Simultaneous step (see the secret bids of `src/demo/game.ts`): `Submissions<T>` in the state, resolved inside the `apply` of the last answer, `waitingFor` = `pendingSubmissions(submissions, seatIds)`, the view only says who answered (`submittedFlags`). The state is `jsonb`: never take an order from the keys of an object, take it from an array (`state.players`)
- Board: `<Ticker waitingFor={game.waitingFor} prompt={…} …/>` (`prompt` is what to do now: one sentence in the game's words while the viewer has something to do, `null` when not; the table writes no sentence) and `<StalledTurn onUpdate={onUpdate} />`; a player can leave `waitingFor` without acting (someone played for them), so the board follows the view. On a simultaneous step the list of the players at the top right lights the rows of those the game waits for and dims those who are away, so the board does not draw a "who has played" list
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
