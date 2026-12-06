# Game guide · Online board game on the PBGO base

How to build a new multiplayer online board game on this monorepo, starting from the template (`template/`, demo game "La Plus Haute"). It is written for **Oré** (project owner, designer) and **Claude** (the AI that codes). Each section says **who does what**.

> Legend: 👤 = done by Oré · 🤖 = done by the AI · ⭐ = mandatory checkpoint (the AI stops and waits for Oré's feedback)

---

## 1. Stack

| Layer | Tech | Role |
|---|---|---|
| Monorepo | **pnpm** workspaces, shared catalog of versions | one repo, one app, one package per game |
| Front | **Next.js 16** (App Router, React 19, TypeScript), the single app `apps/web` | hub, game pages, lobby, board, API routes |
| UI | **Tailwind CSS 4**, **shadcn/ui** (Radix), **motion**, **sonner** (toasts), icons **lucide-react** + **Hugeicons** | DOM interface |
| Board | **three**, **@react-three/fiber**, **@react-three/drei**, **maath** (easing), `@pbgo/table` (the shared Table and Card) | the table (react-three-fiber) |
| Debug | **leva** (settings panels, custom tabs) | live settings, copyable |
| Engine | **pure TypeScript** + **Vitest** (`packages/engine` of the game) | game rules, no UI dependency |
| Realtime / DB | **Supabase** (Postgres + Realtime), one project for every game | games storage + update broadcast |
| CMS | **Sanity**, one project and one standalone studio per game (`apps/studio`) | images, texts, cards (the rules are a PDF link) |
| Hosting | **Vercel**, one project (`pbgo`, root `apps/web`), deployed from GitHub `main` | production + previews |

⚠️ Next.js 16 has breaking changes: the AI reads `apps/web/node_modules/next/dist/docs/` before coding (see `apps/web/AGENTS.md`).

---

## 2. Architecture (the principles every game keeps)

1. **The engine is the only source of the rules.** Everything that is a rule (setup, turn, legal actions, score, end) lives in `packages/engine`, in pure TypeScript, tested. It implements the `GameDefinition<State, Action, View>` contract (`setup`, `apply`, `view`, `isOver`, `options`, `clientActions`, `waitingFor`, `autoPlayFor`, `debug`). The front and the server only call `GAME`.
2. **Authoritative server.** The client only sends *intents* (`POST /api/<slug>/games/<code>/action`). The server loads the state, calls the engine, saves, broadcasts.
3. **View filtered per player.** The full state (`State`) is secret (hands, hidden cards). Each player only gets `GAME.view(state, playerId)` through `GET /api/<slug>/games/<code>`.
4. **"Ping + refetch" realtime.** After each write (optimistic lock on `version`), the server broadcasts `update` on the Supabase channel `game:<slug>:<code>`; clients refetch their view. No sensitive data in the channel.
5. **Identity without an account.** httpOnly cookie (`<slug>_player`) = a secret that only the server reads; the player id (`PlayerInfo.id`, the `playerId` of an action) is a hash of it. The id is public, since every table shows it, so it can sit in the state and in every view without giving anyone the seat; the engine never sees the secret. Nickname kept in the local profile (`<slug>:profile`).
6. **Declarative game options.** The game declares `options` (`number` / `choice` / `boolean`); the lobby renders them and the host edits them (`POST /api/<slug>/games/<code>/options`, values passed through `normalizeOptions`). An option names no text: its label and help, and the words of the lines of the score (`scoreLines`), are written in the game's Sanity (Copy › Options).
7. **Content in Sanity, defaults in the code.** Texts, translations, pictures and sounds live in the game's Sanity project. The code holds colours, fonts and texts as defaults, never a picture or a sound file: the site works with an empty Sanity project (default skin and texts), a picture that is not in Sanity is not drawn and a sound that is not there stays silent.
8. **The board = presentation only.** `layout.ts` computes the *poses* (position / rotation) of each zone from the view, with the layout helpers of `@pbgo/table` (`fan`, `row`, `pile`, `grid`, `seats`); `scene.tsx` hands each `Zone` its layout and its cards, and a card moves to the pose of its slot. Same React key = same object ⇒ real moves; a card that changes zone (hand → table) is a new element, so the game gives both the card's own `id` and the `Table` flies the new one from where the old one was. The table and the cards are the shared `Table` and `Card` of `@pbgo/table` (`Table`: canvas, camera with its entrance, floor, lights, share photo; `Card`: glide, flight, bend, states, gloss, shadow): a game gives the `Table` its camera settings (`camera.ts`) and lays its own mat on it with a `Surface`, gives each `Zone` a layout and its cards a front and a back texture and a size, draws a value or a suit as `children` over the face, and never writes a table or a card of its own.
9. **DOM UI over the board** (header, log, announcements, game over). The announcements, takeover pill, seat label and end screen are the table's shared in-game UI: written once, drawn in the game's own look, tuned through `UI_THEME` (see "In-game UI" below). The screen around the table (the state of the game, the players with their scores, the chat) is shared too, drawn in the game's look from its skin, and shows what the view gives it; only the social dock with the menu of the game is the platform's.
10. **Code split per game.** The hub loads no game code; a game's pages load only that game (`@pbgo/games` imports each binding on demand), and its board (three.js) only on the game page.
11. **The engine says who the game waits for.** `waitingFor(state)` lists the players the game waits for (one on a classic turn, several on a simultaneous step) and `autoPlayFor(state, playerId)` plays for one of them when they are absent. See below.
12. **Lean state.** The state holds ids and numbers only: no display data (names, texts, labels, image paths: the catalogue and Sanity have them, the client draws them), no derived values (totals, leaders, pile sizes: compute them), no log (what happened is not what the next move needs: the engine says it with `step`, `autoPlayStep` and `setupStep`, the platform keeps it in the log of the table and sends each player their lines, `useGameLog`; the demo's history is built from it). The seeded helpers of the engine-kit for the card games (`rng`, `ids`, `deck`, `log`, `rounds`) are built for it; see `packages/engine-kit/README.md`.

### Who the game waits for: turns, simultaneous steps, absent players

`waitingFor(state)` returns the ids of the players the server waits for, in seat order, without duplicates: one player on a classic turn, **several on a simultaneous step** (secret bids, everybody reads their missions, simultaneous card choice…), nobody when the game is over (or when the engine itself is waiting, e.g. for a deadline). `autoPlayFor(state, playerId)` completes the current step of ONE waiting player. They replace `activePlayer` and `autoPlay`, which still work but are `@deprecated`.

- **Read them through the helpers of `@pbgo/engine-kit`**, never call the hooks directly: `waitingPlayers(GAME, state)`, `currentPlayer`, `canPlayFor`, `playFor(GAME, state, playerId)`, `playOn` (plays until the end, for tests). They keep an engine written for the previous contract working.
- **`waitingFor` is public information**: the server sends it to every viewer (`PublicGame.waitingFor`), and the ticker, the list of the players (the rows of those it waits for are lit) and the takeover prompt display it. It must never reveal something hidden. Do not drop a player from it when that would tell something (a player who may still respond to an action stays listed until the window closes).
- **`standings` is public too**: a game that counts points while it goes puts each seat's number in its view (`standings: [{ playerId, score }]`, in seat order, the same for every viewer: the template builds it from `pointsPerRound`), and the list of the players at the top right shows it. A game whose score is hidden leaves it out. The conformance test checks it.
- **`autoPlayFor` is deterministic and always legal**: seeded streams only (never `Math.random` or `Date.now`, a replay must stay exact), afterwards the player is no longer waiting for THAT step (they may be waiting for the next one), and `EngineError("NOT_WAITING")` when they are not in `waitingFor(state)`. It is a fallback to keep the table moving, not an AI: the simplest legal play (the demo plays its first card, and announces the average number of tricks).
- **Absent players** are handled by `@pbgo/core`, nothing else to write in the game: after `settings.turnTimeout` without a move, the other players can vote to play for the players the game waits for (`POST /api/<slug>/games/<code>/takeover`, `StalledTurn` on the board). A vote is `(voter, target)`. The required voters for a target are the members seen at the table in the last 75 s, other than the target, so an absent player never blocks. The server then plays with `playFor`.
- **A clock** is optional and the game's own (the demo's option `turnSeconds`): keep a `Timer` in the state (`startTimer(at, seconds)` from the `at` of the action that began the step), start the first one in `begin(state, at)` and not in `setup`, say in `nextDeadline(state)` when the game needs the clock next and which system action to play then (`systemAction("timeout", at)`: not in `clientActions`, and `apply` checks `isSystemAction`), and give the view the length of a step. The engine never reads a clock, the server stamps each action with its time, plays the deadline on the first request that looks at the table, and tells the board how long is left (`BoardProps.deadlineAt`), which draws it with `Timer` of `@pbgo/table`. Keep `conformance.test.ts` green: it plays the clock the way the server does.
- **Board**: `Ticker` takes `waitingFor={game.waitingFor}` (the "Your turn" line is shown when I am among them) and `prompt` (what to do now: one sentence of the game's words while I have something to do, `null` when I have not; it is read out for visitors who do not see the screen and never drawn, since what can be pressed lights up on the table), `StalledTurn` only needs `onUpdate`. A player may leave `waitingFor` without having acted (somebody played for them): the board must be driven by the view, not by what the player did. When `waitingFor` holds two players or more, the ticker lists every seat itself (`PlayersStrip`: done, waiting, away), so the board draws no "who has played" list.

#### A simultaneous step (`simultaneous.ts` of the engine-kit)

The demo's secret bids at the start of each round are the reference (`packages/engine/src/demo/game.ts`, the `bids` option). The board asks and shows them on the table, in the game's own look and without a window (`src/components/board/bids.tsx`): a row of bid cards across the middle, one for each bid the viewer may make; the card pressed goes to their play area, on the axis of their seat between their name and their hand, face up for them; the others' bids lie face down in their own play areas as soon as they are made and turn over together when the last has bid; the cards that were not chosen leave. `layout.ts` has the poses (`bidRowPose`, `bidPose`) and `layout.test.ts` checks that the row, the bids and the clock never lie on one another at a table of two to six players. `BidPanel` in `src/components/game/game.tsx` is the way with the keyboard and a screen reader, out of sight until it is reached with the Tab key; the ticker shows who has answered. The page `docs/engine/02-components/12-bets-and-choices.md` of the repository (`/docs/engine/components/bets-and-choices`) tells the pattern, and has the `Stepper` and the `Slider` for a number that is asked on the table.

- **State**: `Submissions<T>` (`bids: Submissions<number>`), built with `openSubmissions(seatIds)` when the step opens; the value is `null` until the player answers. Only ids and numbers, nothing derived.
- **`apply`**: store the answer with `submit(submissions, playerId, value)`; as soon as `allSubmitted(submissions)` is true, resolve the step **inside the same action** (the state never sits between two phases), reading the answers in seat order with `revealSubmissions(submissions, seatIds)`. Letting the players change their answer until the last one arrives is a rule choice (the demo does, and `submit` replaces an answer); a game whose answers are final refuses the second one itself.
- **`waitingFor`**: `pendingSubmissions(submissions, seatIds)` with the seat list taken from the game's own array of players.
- **View**: `submittedFlags(submissions)` tells WHO has answered, never WHAT before the step is resolved. A player sees their own answer (`me.bid`).
- **`autoPlayFor`**: the answer for that player only, so that when several players are absent they are played one after the other, each by its own vote.
- ⚠️ **Key order**: `games.state` is `jsonb`, and Postgres does not keep the order of the keys of an object. A list that depends on the order (who is pending, who plays next) is built from an array of the state (`state.players`), never from `Object.keys(submissions)`.
- `src/conformance.test.ts` plays the engine the way the server does (every table size, each option, junk actions) and fails with the rule of the contract it breaks: keep it green, with the `secretsFor` of your game.
- Test it: `src/takeover.test.ts` plays a 3-player game where two players are absent at the simultaneous step and the third finishes the game alone (engine `playFor` + the pure voting rules of `@pbgo/core/server/takeover`). When the demo engine is replaced, adapt it to the new game's simultaneous step (or its turns); a game with no simultaneous step still keeps the turn-by-turn version.

### In-game UI: shared logic, per-game look

The ticker, the list of the players, the chat and the menu of the game (the corners of the screen), the seat label, the announcements (start, round, your turn, victory), the takeover pill and the end screen are written once, in `@pbgo/core/components/game`, and every game gets them. The corners read the game's skin too (colours, title and accent fonts from the gamemaster), like the seat label, the announcements, the takeover pill and the end screen, and the game's art stays the hero; only the social dock with the menu of the game is the platform's (its tokens, Geist). A game never copies or restyles them. It adjusts the look of the table's pieces through ONE optional export of its binding, and gives the corners what they show through its view.

- **`UI_THEME`** (`src/index.ts`, type `UiTheme` of `@pbgo/core/lib/binding`), four optional groups of plain CSS values (so `var(--accent-game)` works), each defaulting to the look the games had before they could tune it (`lib/ui-theme.ts`), drawn with the game's skin tokens:
  - `motion`: `"calm"` (fades and short slides) or `"lively"` (also confetti, springs and the emoji burst)
  - `announcement`: `font`, `color`, `outline` (null for none), `shadow`, `veil`, `rule` (the two hairlines, null for none), `confetti` (`{ color, shape: "star" | "dot" }`, null for none)
  - `seat`: `shape` (`"disc"` or `"square"`), `ring`, `font`, `name` (the nickname in the seat colour, or in the ink around it)
  - `gameOver`: `surface` (any CSS background: a colour, a gradient, a texture), `border`, `radius`, `ink`, `accent` (the crown, the winner's score and the title of a win); `frame` is no longer read
  Courtisans keeps its banquet in `games/courtisans/src/lib/ui-theme.ts`; the template is "paper & ink" in `src/lib/ui-theme.ts`, with the palette in `src/lib/skin.ts`. When the contract lacks something, add a field to `UiTheme` (every game gets it) instead of overriding the CSS.
- **How it works**: `announcementTheme()`, `seatTheme()` and `gameOverTheme()` (`lib/ui-theme.ts`, pure) lay the theme over the defaults field by field. The announcements, the end screen and the strip are pure views that take props (`announcement-view.tsx`, `game-over-card.tsx`, `players-strip-view.tsx`) wrapped by connected components, which is how the design docs draw the very same markup. Never put `.platform` on the in-game UI.
- **Seat label**: a player is named one way, avatar + nickname + seat colour (`SeatLabel` in the DOM, `PlayerSeat` of `@pbgo/table` on the table, both in the game's `UI_THEME.seat`). The board uses it for every nickname it draws; the avatar is generated until accounts exist (PLT-13), then `imageUrl` replaces it.
- **The strip**: when `waitingFor` holds two players or more, the ticker lists every seat under its main line: colour dot and name; done (muted ✓), still waited for (full contrast), away (dimmed: not seen in the last 75 s); me marked. Beyond 8 seats it shrinks to "n/N ready" with the full list on hover or tap. A one-player turn shows no strip. The logic is `pendingSeats()` (`lib/pending-seats.ts`, pure and tested).
- **The start screen** (PLT-107): the board is drawn behind the platform's own screen (black and white, one collective bar, `BoardEntry` and `StartScreen` of core) while every board of the table loads and every player confirms with a button that they are there, and the game begins for everybody when the last one has. `BoardProps` gives the board `held` (hold the opening, the camera's entrance, the first deal and the start announcement, until it turns false), `onLoaded` (call it once, when the board is drawn and its pictures are in: the player is then ready once they have also pressed the button of the screen) and `onProgress` (how far it is, 0 to 1). A board on the shared `Table` passes `held` and `onLoaded` to it; a board with its own canvas holds its entrance itself and reports its pictures (Courtisans: `useTextures`). Nothing starts for the eyes or the ears before the screen goes; a board that never reports is waited for a while only.
- **Small screens**: the variant `short` (`@media (max-height: 30rem)`) is keyed on the HEIGHT, because a phone held sideways (844×390) is wide but short. The HUD switches to its compact layout: history behind a toggle, smaller announcements, chat collapsed to an icon, a ranking that scrolls in the end screen, takeover pill stacked next to the logo, safe-area insets. Use it in the board's own overlays too. The `DesktopOnly` wall still hides game pages under 900 px: to check the board at 844×390, hide the wall with CSS injected in the browser, never in the code.
- **Motion**: any `motion/react` animation reads `useMotion()` (`"reduced" | "calm" | "lively"`); `GameHud` already mounts `MotionConfig reducedMotion="user"`. Reduced motion always wins over the theme: fades of 150 ms at most, no confetti, emoji burst, spring or looping effect. CSS transitions use `duration-*`, `ease-standard` and `motion-reduce:transition-none`.
- **Texts**: every label of the shared UI is a `UI_TEXTS` key (`@pbgo/studio-kit`), translated in fr / en / es / de (the strip uses `players`, `playersReady`, `seatDone`, `seatWaiting`, `seatAway`, the ticker `history`), except a new one, which is English only until the language pass (`ENGLISH_ONLY_TEXTS`, such as the three of the defeat). No copy hard-coded in a shared component.
- **Debug**: Shift+D, TRANSITION tab: the announcement presets (`start`, `round`, `turn`, `victory`: duration, sound, scrim, sizes, banner, confetti). Nothing else of the in-game UI is tunable there.
- **Reference**: `/docs/design/in-game` (`docs/design/04-in-game/` at the repo root) draws the seat label, the five announcements (replay, hold, reduce motion) and the end screen (the podium for two to six players, a tie, teams and a table that plays together; the rank points and the state of the rematch) in the look of two games side by side. The cards and the table are not part of it: they are the board's, drawn with `@pbgo/table`.

---

## 3. Files

```
apps/web/                          # 🌐 the only Next.js app (hub + every game)
└─ src/app/
   ├─ (hub)/                       # / (hub), /legal
   ├─ [game]/                      # /<slug>/game/<code> (the board), /<slug>/preview/<kind> (the admin lives at /gamemaster/<slug>); /<slug> shows /game/<slug>, the hub's page where a table is opened
   └─ api/[game]/…                 # /api/<slug>/games/…, tasks, feedback, admin (handlers of @pbgo/core)
packages/
├─ core/                           # everything shared: server, lib, components, pages, route handlers
├─ games/                          # registry slug → metadata + on-demand import of each binding
├─ engine-kit/, table/, ui/, studio-kit/, site/, tsconfig/, eslint-config/
games/<slug>/                      # one game
├─ CLAUDE.md                       # project rules for the AI (FR → EN glossary of the game included)
├─ package.json                    # @pbgo-game/<slug>, the binding package
├─ src/
│  ├─ index.ts                     # GAME, site constants, SOUNDS, DEFAULT_SKIN, UI_THEME… (server + client)
│  ├─ ui.tsx                       # Logo, Game (board, loaded on demand)
│  ├─ server.ts                    # loadSetupData, loadGameData, ROUTES (server only)
│  ├─ runtime.tsx                  # styles, fonts, BindingProvider (client)
│  ├─ lib/site.ts                  # SLUG, name, keywords, ERROR_CODES… (no texts: they live in Sanity)
│  └─ components/game, board/       # the game UI and the table scene
├─ packages/engine/src/            # 🧠 ENGINE (pure TS): <game>/ (types, game, tests) and index.ts (export … as GAME)
└─ apps/studio/                    # 🗂 SANITY STUDIO (shared singletons + the game's own types)
supabase/migrations/               # the shared schema (table games with a game column, tasks, feedback)
```

---

## 4. Conventions

### Language & naming
- **All code is in English**, the game's vocabulary included: functions, variables, types, files, folders, API routes, URLs, SQL tables and columns, storage keys, error codes (`playCard`, `PlayerView`, `updateGame`, `CARD_SETTINGS`, `components/game/game-over.tsx`, `/api/<slug>/games/<code>/join`, table `games`, `GAME_NOT_FOUND`).
- For a new game, write a **FR → EN glossary** of the game's words in its `CLAUDE.md` (e.g. Courtisans: courtisan → `courtier`, famille → `family`, domaine → `domain`, pioche → `deck`, lumière / disgrâce → `light` / `disgrace`) so the AI always uses the same names.
- **Multilingual by design**: only player-facing texts are in French (or another language). A game's texts live in Sanity only (`localeString` / `localeText`): no copy in the code, and a text reads the language asked, then English (the default language and the fallback), then `[missing: <key>]` (Launch › Content lists them). Only the platform's own labels (`UI_TEXTS`) are in code. Never a French word in an identifier.
- **Few comments**, in English; explicit names.
- **Sanity 100 % English** (types, ids, fields, titles). Deterministic ids: `family-butterfly`, `role-spy`, `courtier-noble-hare`. The `key` field holds the engine key (`butterfly`, `spy`).
- **One Studio list per kind of card.** Cards that come in kinds (number / action / modifier; kitten / defuse / action / nope / cat) are one document type per kind, never one type with a `kind` field: each kind is a list of its own in the Studio, so the editor finds an Attack among the actions, and the `key` of a card is its simplest name within its kind (`attack`, not `action-attack`). Ids are `<category>-card-<key>` (`action-card-attack`) and a read-only `order` keeps the place of a card in its category. Model: Exploding Kittens (`games/exploding-kittens/apps/studio/schemaTypes/cards.ts` calls one factory per category, `CATEGORIES` in `constants.ts` lists the keys of each, `collections` in `sanity.config.ts` names the lists).

### Assets (pictures and sounds)
- A game's pictures and sounds live in its Sanity project (`interface`, `settings`, `audio` and the game's own types), never in the repo: `apps/web/public` holds the platform's own files only (`favicon.ico`), and `registry.test.ts` fails on any other file there. A game has no folder in it and no `asset()`.
- Sources (PDF, PSD, HD visuals) go in `games/<slug>/assets/`, ignored by git. The pictures reach Sanity through the Studio, the gamemaster (Setup › Visual and Audio) or the content seed (`docs/content-pipeline.md`).
- Formats: the gamemaster turns images into WebP (SVG is kept); sounds are MP3, 4 MB at most.

### Studio forms (what the owner fills in)
The owner fills the cards, colors and tiles one by one in the Studio, so every game's forms are short and in the same order. What to ask the owner first (which kinds, which categories, which pictures), the rules and the don'ts are written once, in the skill `game-sanity-create` (`.claude/skills/`): follow it, do not copy it here. `schemaTypes/game.ts` of the template is the starting point for the `game` document (in tabs), Courtisans' `game` the full model.
- **`studio-forms.test.ts`** (next to `sanity.config.ts`, copied by `pnpm new-game`) keeps the rules that hold for the whole Studio: `formProblems(studioTypes(studio))` of `@pbgo/content-kit/form-rules` fails on a `description` anywhere and on a `game` document that is not in tabs. A game with a seed also keeps the rules of its cards in its `schema.test.ts` (model: "the forms of the cards" in `games/hanabi/content/data/schema.test.ts`).

### Commits
- Gitmoji: `<emoji>(<slug>): <description>`; `core`, `web` or `repo` for shared code.
- Frequent commits, one per significant feature.

### Debug
- Panel **Shift+D** (or `?debug`), mounted by the board's `<DebugSlot />`. Tabs `GAME / SCENE / TRANSITION` + FPS counter. It never runs on the production deployment (`NEXT_PUBLIC_APP_ENV`): use a preview or your machine. The Table folder of the GAME tab copies the state of the table and loads one back (`docs/engine/04-build-a-game/08-tuning.md`).
- **Every visual parameter is tunable** with a **Copy values** button: Oré tunes live, then pastes the JSON to the AI, which turns it into the defaults. The shared `Table` makes the folders for what it owns (camera and entrance, cards, seats, lights, floor, share photo) and draws helpers over the table (axes, zone frames, seat spots), an inspector for the card under the pointer and a slow motion. The game binds its own objects with `useSettings(folder, mutableObject, fields)` of `@pbgo/table`, and its own buttons with `useDebugFolder` of `@pbgo/core` (`docs/engine/04-build-a-game/08-tuning.md` at the repo root).
- Phase buttons (START / NEXT TURN / END) call `POST /api/<slug>/games/<code>/debug` (off in production unless `DEBUG_GAMES=1`).

---

## 5. Who does what

### 👤 Oré (human): what the AI cannot do
- **Accounts & secrets**: Supabase, Sanity, Vercel, GitHub; fill `apps/web/.env.local` and the Vercel variables. **Never paste a token in the chat**: put it in `.env.local`.
- **Sanity commands with Oré's account**:
  - `pnpm --filter <slug>-studio schema:deploy` (after a schema change)
  - `pnpm --filter <slug>-studio run deploy` (deploy the studio)
  - content migrations of the game, when it has some
- **Apply the Supabase SQL migrations** (`supabase/migrations/*.sql`) when they change: `pnpm setup-env` applies the pending ones to preview, then production. A PR that adds a migration says so in its description, and Oré runs `pnpm setup-env` right after merging it.
- **Provide the assets**: rules PDF, card images, pictograms (SVG), textures, fonts, sounds, dropped in `games/<slug>/assets/` (ignored by git) to be sorted and put into Sanity.
- **Enter / check the content in Sanity** (texts, images).
- **Play for real with several people** (the AI tests with simulated data).
- **Search Console / domain / SEO** (ownership, DNS).

### 🤖 AI (Claude)
- Write and test the **engine** (rules + Vitest tests, full game simulations included).
- Sanity schemas, GROQ queries, `typegen`, idempotent content migration scripts.
- The game's binding: board, game data loaders, the game's own API routes when it needs some.
- Table scene, animations, DOM UI, game over, sharing.
- Expose **every visual setting of the game in the debug panel** with "Copy values" (`useSettings`; the table's own are already there).
- Check each change: `pnpm typecheck`, `pnpm lint`, `pnpm --filter web build`, screenshots (headless rendering of the table is slow: screenshots check the layout, not the FPS).
- Commit (gitmoji); never commit `.env.local` or unrelated local changes.
- Never send Oré's email to a third-party service; never work around network blocks.

---

## 6. Steps for a new game (with ⭐ checkpoints)

| # | Step | Who | Output |
|---|---|---|---|
| 0 | Provide the rules PDF + raw assets + name of the game | 👤 | `games/<slug>/assets/` |
| 1 | Read the rules, write **`plan-v1.md`** (formalized rules, components, edge cases, hidden information, FR → EN glossary of the game's words) | 🤖 | plan |
| ⭐ | **Validate the interpretation of the rules** (the most critical point: a misread rule spreads everywhere) | 👤 | ok / fixes |
| 2 | `/game-new` (asks the name and the rules PDFs; `pnpm new-game`: copy of the template, registry entry; `pnpm go-live`: Sanity project, Studio, write token; then `pnpm game-rules` and `pnpm setup-env`), adapt `src/lib/site.ts` and `CLAUDE.md` (glossary) | 🤖 + 👤 (accounts) | clean package |
| 3 | **Engine**: types, setup, actions, scoring, filtered view, `waitingFor` / `autoPlayFor`, tests + simulation | 🤖 | green tests |
| ⭐ | Validate the engine through a summary of the coded rules (and, if possible, a simulated text game) | 👤 | ok |
| 4 | Sanity schemas + migration + seed (images extracted from the PDF if needed) | 🤖 | studio |
| 5 | `schema:deploy`, migration, studio deploy, check the content | 👤 | content online |
| 6 | Home + lobby (shared by `@pbgo/core`): adapt the skin (Admin › Visual, `DEFAULT_SKIN`) | 🤖 | screens |
| ⭐ | **Art direction**: mood, fonts, colors, decor | 👤 | visual feedback |
| 7 | Board: layout, cards, hand, playable zones, targeting | 🤖 | playable game |
| ⭐ | **Playability / readability**: card size, camera, feedback, what is hidden | 👤 | feedback + copied settings JSON |
| 8 | Opening (animated setup), turn announcements | 🤖 | |
| 9 | Game over: scoring sequence, score table, replay, image sharing | 🤖 | |
| ⭐ | **Game over & sharing** (the emotional moment of the game) | 👤 | feedback |
| 10 | Rules: the publisher's PDF linked per language in Setup › Mechanics (no rules text in Sanity), SEO, share image | 🤖 + 👤 (the PDF) | |
| 11 | **Real multiplayer test** (2 → max players, reconnection, leaving mid-game) | 👤 | reported bugs |
| 12 | Performance (FPS on an average machine), accessibility, mobile | 🤖 | |
| 13 | Sound (last) | 🤖 + 👤 (sounds) | |
| 14 | Go live: `live: true, indexable: true` in the `@pbgo/games` registry | 👤 | game on the hub |

### Giving feedback efficiently 👤
- **Annotated screenshot** + a short sentence ("smaller", "less saturated", "overlaps the border").
- The **"Copy values" JSON** of the debug panel once a setting is found → the AI turns it into the default.
- Say **which phase** (opening, turn, end) and **which state** (my turn / another player's turn).
- One feedback = one list of points: the AI handles them all, then sends a summary.

---

## 7. Shared (reused as is) vs specific to the game

**Shared (`@pbgo/core`, nothing to copy)**
- Server (Supabase, games with optimistic lock, player cookie, `handle` / `ApiError`, rate limiting), API routes `api/[game]/games/*`, `lib/api.ts`, `use-live-game.ts`, `realtime.ts`
- Home, lobby and game options (rendered from `GAME.options`), chat, absent players (per-player takeover votes, `StalledTurn`), game over, sharing
- The in-game UI: the announcements, seat label, takeover pill and game over, tuned per game by `UI_THEME` only; the corners of the screen (ticker, players with their scores, chat) in the game's look from its skin, with no group to tune, and the social dock with the menu of the game in the platform's
- The table and the cards of the board, `@pbgo/table`: the `Table` (canvas, camera with its entrance, the endless surface the cards lie on, lights, share photo), and the `Card` (glide, flight, bend, states, gloss, shadow), fed with a pose, two textures and a size, the layout helpers (`fan`, `row`, `pile`, `grid`, `seats`) that compute where cards go, and the `Zone` and `Pile` that place them; for the games that need them, the `Die` and its `DiceTray` (dice of any shape and values that roll with physics onto the number the engine gave) and the fields of text, number and choice (`TextField`, `NumberField`, `ChoiceField`: a paper on the table that opens a window to write or choose in), the `Piece` and `Stack` (tokens, tiles, cubes, pawns and silhouettes that stand where the state says), the `Counter` (a number that counts up or down to each new value), the `Stepper` and the `Slider` (a number asked on the table, without a window), the `Timer` (an hourglass that shows the time left to a step), the `Sketch` (a sheet of paper that a player draws on with the pointer), the `RoadMap` (places joined by roads, or the corners and sides of a board), the `Sheet` (paper with boxes to fill, a score sheet whose boxes can be pressed), the tiles (a `Piece` turned by `tileYaw` on the cells of a `Board`), the `Track` with its `TrackMarker` (the spaces of a row and the markers that walk along them) the `Board` (the square or hexagonal cells of a grid, which can be pressed), the `Cup` (covers dice, is shaken, lifted and tipped over to pour them), the `Bag` (the pieces drawn come out of its mouth), and the dragging of a card or a piece (`draggable`, `dropOn` and `onDrop`, the `DropZone` it is let go on, `useDrag`)
- Debug: panel, tabs, `useSettings` and the folders of the `Table` (Copy values, FPS, helpers, inspector, slow motion), START / NEXT TURN / END buttons
- Rules: the "Game rules" row of the menu of the picture (top right) opens the PDF set per language in `settings` (Setup › Mechanics), the visitor's language, else English, else the first one set
- SEO (metadata, robots, sitemap, share image), `api/media` proxy, admin `/gamemaster/<slug>` (Setup, Tasks, Monitoring + Vercel Web Analytics)

**Specific (written per game, in `games/<slug>`)**
- `packages/engine/src/<game>/` (rules, view, options, `waitingFor` / `autoPlayFor`, debug) and the `GAME` export
- `layout.ts` (where the cards go, built on the layout helpers), `scene.tsx` (the `Table` with its surface, the `Zone`s, interactions), `camera.ts` (the settings of the camera and of the share photo; the `Table` makes their debug knobs), `textures.ts` (the faces and the back the shared `Card` wears), `game.tsx` (header, the game's announcements, the panel of a simultaneous step)
- `src/lib/site.ts` (with `ERROR_CODES`, the codes of the game's own refusals, the ones the engine throws that every game does not share: their messages are written in Sanity, and `src/error-codes.test.ts` keeps the list and the engine in step), `DEFAULT_SKIN` (player colours and behaviour, never a text), `UI_THEME` (optional), the game's own Sanity content types

---

## 8. Known pitfalls (to give to the AI)
- **Opening phase**: in Courtisans, the opening was first triggered on the client by "missions not read" while the engine started straight in the play phase. Check that UI triggers match the engine's real states (a bug found late because the simulated data did not reflect the engine) → **always generate mocks from the engine**.
- **Order in `jsonb`**: the state is stored as `jsonb`, which does not keep the order of the keys of an object (shortest key first, then alphabetical). Anything that depends on an order (seats, who is pending, who plays next) comes from an array, never from `Object.keys` of a record. A test that builds the state from `JSON.parse` of keys in database order catches it (see `game.test.ts` of the demo).
- **`waitingFor` is public**: it is shown to everybody. If knowing who is still pending reveals something hidden, keep the player in the list until the information is public anyway.
- **Sanity images in a CSS mask**: blocked cross-origin → go through `/api/media` (same origin). `next/image` only accepts the configured qualities (75 by default).
- **SVGs with a small intrinsic size** (24×24) as a texture → blurry: rasterize them at 512 px before `CanvasTexture`.
- **React effects** depending on objects recreated on each render (filtered view, settings) → depend on a stable key (string), otherwise timers get cancelled in a loop.
- **Costly 2D canvas** (`shadowBlur` per frame) → pre-render the sprites.
- **WebGL capture**: `preserveDrawingBuffer: true` + a dedicated camera; hide the objects attached to the camera. The `Table` of `@pbgo/table` does all of it: give it a `photo` (camera settings) and set `userData.hiddenInPhoto` on what must stay out of the picture.
- **Nicknames in the board's HTML** (analytics): players who accepted cookies have their session recorded, with every input masked and the nicknames printed by core (`ph-mask`). A nickname the game prints itself in HTML (the table canvas is not recorded) needs the class `ph-mask`, and `ph-no-capture` as well when it sits inside a button or a link: a click is captured with the text of the element. Table codes never go into an event (`scrub.ts` removes them from addresses and titles).
- **The cookie banner over the board** (analytics): until a visitor answers, a small card floats over the bottom of the screen. On a game's screens it floats over the page without padding it (`AnalyticsProvider floating`), so the table's canvas keeps the whole height of the window and never resizes with the banner. The box around the card (its margin included) publishes its height as `--consent-h` on `<body>` (0px without a banner), and `GameHud` puts the HUD and `overlay` in a layer that ends above it: what a game anchors to the bottom of that layer is never under the card (the chat of the table is the exception: it stays against the bottom edge, under the card). A game's own element fixed to the window offsets by the variable (`bottom-[var(--consent-h,0px)]`), and any other screen as tall as the window subtracts it (`h-[calc(100dvh-var(--consent-h,0px))]`). `packages/core/components/consent-room.test.ts` scans `games/<slug>/src` and fails on a class that does not (one class string per line), so the miss shows up in `pnpm test`.
- **Booklet texts**: the AI rephrases them (copyright); Oré can paste the official text in Sanity directly.
- **Git locks**: if the AI cannot delete files in the folder, git may leave `.lock` files → allow deletion or remove them by hand.

---

## 9. Useful commands
```bash
pnpm install
pnpm dev                                   # apps/web on http://localhost:3100 (hub + every game)
pnpm dev:studio <slug>                     # the game's Sanity Studio
pnpm --filter @<slug>/engine test          # the game's engine tests
pnpm test && pnpm typecheck
pnpm --filter <slug>-studio typegen        # regenerates src/sanity/types.ts
pnpm --filter <slug>-studio schema:deploy
pnpm --filter <slug>-studio run deploy
```

### Environment variables (`apps/web/.env.local`, never committed)

`pnpm setup-env` applies the pending Supabase migrations, fills them (Supabase keys of the preview project from `~/.config/pbgo/secrets.env`, admin account and session secret, Sanity write tokens, reused when they exist) and pushes them to the Vercel project (the production project's keys to the Production target only).

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, `ADMIN_LOGIN`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, one `SANITY_API_WRITE_TOKEN_<SLUG>` per game (Editor, for `/gamemaster/<slug>`), optional `NEXT_PUBLIC_SANITY_DATASET` (`production` by default), `VERCEL_TOKEN` and `VERCEL_TEAM_ID` (both or neither) for the stats of Admin › Monitoring, and `DEBUG_GAMES=1`.
