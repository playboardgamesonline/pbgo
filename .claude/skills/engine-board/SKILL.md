---
name: engine-board
description: "[ENGINE agent] Hand a game's engine to the app and draw its board on @pbgo/table. Wires `GAME` and the error codes into the binding, adds the three binding tests, composes the board from the blocks of the table, tunes it with the debug panel, and checks it in a browser with two seats and on a phone, until `pnpm check:game <slug> --stage board` passes and the board stands next to the live game it is modelled on. Use when a game's engine passes its gate and the game must become playable."
---

# Mount a game's board

The binding is what hands the engine, the look and the board to the app; the board is the 3D scene a table is played on, made of the blocks of `@pbgo/table`. The job ends when the game is playable outside production with two seats, `pnpm check:game <slug> --stage board` exits 0, and the pull requests say how it was checked. The files and their rules are in `docs/engine/04-build-a-game/` ([Wiring it in](../../../docs/engine/04-build-a-game/06-wiring-it-in.md), [Composing a board](../../../docs/engine/04-build-a-game/05-composing-a-board.md), [Tuning](../../../docs/engine/04-build-a-game/08-tuning.md)); the blocks are in [Components](../../../docs/engine/02-components/index.md). The argument is the slug; ask if there is none.

## 1. Where is the game?

Look before asking: `pnpm check:game <slug>`.

- `engine` fails: the rules are not done. Stop and run `engine-rules`.
- `binding` fails: start at step 3. `binding` passes and `board` fails: start at step 4.
- Read the game's `CLAUDE.md` (the plan: the blocks table, the glossary) and `games/flip-7` or `template/` for a model; a board's files are **copies** of the template's, so a later change to the template does not reach a board that exists.

## 2. The brief, then the plan: draw nothing before the owner's yes

A new game joins a family: it looks and plays like the live games, not like the demo. [What every game does](../../../docs/engine/04-build-a-game/11-what-every-game-does.md) is what they share and the owner's rules behind it; read it whole before asking anything.

1. **The brief.** Ask its thirteen questions in **one batch**, each with the default the page gives so that "ok" is enough, in the language the owner writes in: the closest live game (the model of the board), the players, what a player holds, what lies in the middle, what a player does and how each action is pressed, what a player is told, the powers, the rounds, the look (box colour, the art the motif is cut from, the fabric, the official fonts, the player colours), the celebration, the expansions and modes, the aids. Answer what you can before asking, from the rules spec, the game's Sanity (read a whole document of each type and list its assets before saying one is missing) and the official files (`pdffonts` on the rulebook for the fonts, the box front in the platform's Sanity for the colour): a question you can answer from the files is a default to confirm, not a question. Write the answers in the game's `CLAUDE.md`, under "Brief".
2. **The real table.** The table study (`table.md` in the game's folder, step `game-table-study`) holds the photos, the zones and the elements the owner validated: take them from it, copy the links and the two tables into the game's `CLAUDE.md` under "The table", and show only the sketch. A game with no study does the step of [Before the board](../../../docs/engine/04-build-a-game/04-before-the-board.md): photos of the game on a real table, the list of its elements, a sketch, in one message, and no scene code before the owner's yes (no mat unless the box has one or they ask).
3. **The plan of the board**, as a table (zone, block of the kit, what a player can press there), laid out like the model game's board and moved to this game's zones. Wait for the ok.

Never make an image, an SVG, an animation or a sound: the owner hands every asset over. A picture that is missing is asked for by its name (`pnpm check:assets <folder> --game <slug>` prints the list) and never drawn, composed or imitated, not even for a first look: until it comes the kit's bare card with the slot's name is what shows, and a board that is mostly such cards waits for its files instead of being built. Words and the sentences of the history come from the game's Sanity (`texts`), by key, in English first.

## 3. The binding

One pull request, before any board. In `games/<slug>/`:

- `package.json`: the engine, `@<slug>/engine`, is a **dependency** of the binding, since `src/index.ts` imports it at runtime (`check:game` fails on a dev dependency), and `@pbgo/engine-kit` a dev dependency, for the `testing` entry the tests import. `pnpm install` rewrites the lockfile: it is part of the pull request.
- `src/index.ts` re-exports `GAME` from the engine; `src/lib/site.ts` lists the engine's own error codes in `ERROR_CODES` and only those: what the engine throws minus `SHARED_ERROR_CODES` of the kit, which the platform words. Flip 7 throws seven codes and lists one (`error-codes.test.ts` says which is which: do not list from the notes).
- The message of each listed code is a draft in the game's seed (`errorMessages` of `content/data/texts.ts`: `_key` is the code, as the Copy page keys it, four languages, the Spanish and German for the owner to read), with a parity test that keeps the seed and `ERROR_CODES` equal. A code with no message reads `[missing: errorMessages.<CODE>]`.
- **`vitest.config.ts` must include `src/**/*.test.ts`** (and `content/**/*.test.ts` where the game has a seed). The older games ran only `content/**`, so tests added to `src` would have passed by never running; `check:game` fails on it.
- The three binding tests, copied from the template and adapted: `src/conformance.test.ts` (with the game's `secretsFor`; if the engine step ran the suite from the engine package, **move** it here: it plays whole games and takes 15 s a time, so two copies cost twice for nothing), `src/takeover.test.ts` (only its `humanMove` knows the game: give the game the shortest length its option allows so that it ends fast, and assert what holds for every seed, the game ends, each absent player was played for, everybody has a result, rather than counts of moves) and `src/error-codes.test.ts`. All three green: `pnpm --filter @pbgo-game/<slug> test`.
- In the Studio, the guard of the forms: `apps/studio/studio-forms.test.ts` with the `test` script, the `vitest` and `@pbgo/content-kit` dev dependencies and `allowImportingTsExtensions` in the tsconfig, all of them the template's: a guard with no `test` script never runs (`check:game` fails on it).
- Not in this pull request: the game's colours. `UI_THEME` stays the template's (round avatars, every value a token of the theme), and `SETTINGS_DEFAULTS` of `src/index.ts` and `DEFAULT_SKIN` keep the template's placeholders, marked `template-look`, until the board's slice 1 replaces them with the colours of the brief: `check:game --stage board` fails while the mark is there.
- Until the board exists `src/ui.tsx` exports `Logo` alone. **A binding that exports `GAME` and has no `Game` is playable outside production up to a table that never loads** ([How an engine is wired in](../../../docs/engine/04-build-a-game/06-wiring-it-in.md#exporting-game)): the page of a started table reads "Loading the table" for as long as it stays open after a debug start, and after a normal start nobody can press "I'm here" without a board, so the check gives up after a minute and takes everybody back to the game's page. Only previews and local development see it, since in production a game that is not `live` stays "coming soon". The pull request says so, and the board follows before anyone is asked to try a preview.
- Check it for real before the pull request, through the API as step 6 says: create, join, start with the debug route, one legal move, one refused with `NOT_YOUR_TURN`, `over` to see the results. It proves that the registry loads the binding and that the routes accept the game's actions.

## 4. The board

Start from the board of the model game the brief named (`games/<model>/src/components/board/`) and from `template/src/components/board/` (`scene.tsx`, `layout.ts`, `camera.ts`, `pacing.ts`, `textures.ts`), which keeps the same shape on the demo: replace what is the demo's, keep the family's way of doing things ([What every game does](../../../docs/engine/04-build-a-game/11-what-every-game-does.md)). Slices, each a pull request:

1. **The table with what is static, in the game's look.** The colours of the brief in `SETTINGS_DEFAULTS` and `DEFAULT_SKIN` (the `template-look` marks gone), the table (`gameCloth` with the game's motif and fabric, `TABLE_VIGNETTE`), the faces and backs from Sanity, the seats, the zones, the cards or pieces in place, from a view.
2. **What a player can do.** Each press calls a handler and `onUpdate` posts the action; the board holds no rule and sends intents.
3. **What happens to others.** The events of the log turned into motion and into sentences.
4. **The edges.** Game over, an absent player, a reload in the middle of a game.

The rules of a board (the last page of [Components](../../../docs/engine/02-components/index.md), "Rules of the board", and the in-game rules in `docs/design/01-guidelines/04-in-game-rules.md`):

- A block exists for it: use it. A thing no block holds is a gap for the engine lane, written in the plan, not a copy in the game ([Not built yet](../../../docs/engine/03-not-built-yet.md)).
- `@pbgo/table` and three.js are imported from the board folder only (`check:game` fails on it, and so does the lint, which also refuses a `Canvas` in a board: the `Table` is the canvas), and `src/ui.tsx` loads `Game` with `dynamic`, so the hub carries none of it.
- Draw with the kit's pieces and write no three.js of your own: a scene element other than `group`, or a hook of react-three-fiber (`useFrame`, `useThree`), in the board is a copy of a piece or a gap of the kit. `check:game` warns of it and the test of the boards (`packages/games/src/boards.test.ts`, `OWN_DRAWING`) fails on one that is not listed with its reason. `pnpm check:kit Card` says which boards an edit of a kit file changes.
- A card with a power tells it: the `effect` of its card (or role) in Sanity, read by the catalog in the player's language, goes to the `hint` of its `ZoneCard` (`{ title, text, icon? }`), on the cards of the hand and wherever else a player looks at it (a trick, a line); the kit shows it above the hand while the card is under the pointer or picked ([Card hints](../../../docs/engine/02-components/35-card-hints.md)). `check:game` fails a board whose Studio has an `effect` field and whose cards carry no `hint`.
- The scene is a function of the view: the same view gives the same poses on every client, and a pose never calls `Math.random`.
- No word in code: texts, translations and labels come from Sanity. No picture, sound or text kept in `apps/web/public`.
- The screen around the table (HUD, players, chat, the menu) is core's: do not redraw it. In the board, only what lies on the table.
- A visitor who asks for less motion gets it from the table; do not add animation of your own that ignores it.
- The controls lie in the middle band of the table, never in the bottom strip that the cookie banner covers (`docs/design/01-guidelines/04-in-game-rules.md`): a paper laid in front of the viewer's line is pressed through the banner.
- A card that lies face down shows no `gloss`, which lies on its face, but the bloom of its state shows: a pile that can be pressed says so with `state: "interactive"` on its top card, and stays face down.
- A game with a range of seats (3 to 8) has its knobs for both ends and goes between them (the radii of `seats` given as a pair and `byPlayers`, in `games/flip-7/src/components/board/layout.ts`): one ring crowds the full table or leaves the small one empty. Check the fewest, a middle one and the most seats from the first slice.
- Fit the camera to the window, not to a laptop, and keep the scene in the middle of it: the platform draws boxes over the board (the log of the turns, the menu, the list of the players) and a window is any size. List what the player sees as the corners of boxes on the ground (`seenQuads`) and what must be in the window without pulling the centre (`reachQuads`), and ask `fitCamera` of `@pbgo/table` for the camera (`fitFor` in `camera.ts`): the middle of what is seen is the middle of the window, the camera stands as near as it can, and the platform's boxes (`hudBoxes`: the log of the turns, the list of the players and the message box) may cover a corner of a table rather than push it off to a side. The rig backs the camera off below a 16:10 window: `fitCamera` works with the distance it really stands at.
- A move that turns over several cards (a Flip Three, the opening deal) is paced from the lines of the log: give each card of the last move its own `from` with a `delay` taken from the order of the events, not the `stagger` of a zone, which is a card's place in its list and makes a card that comes alone wait for its rank. Walk the lines of the last move with `paceOf` (`@pbgo/core/lib/move-pace`: the game says how long each event takes and what it brings) and hold back what the move ends with, the announcements and the words under a seat, until it has played out, with `useMoveClock` (`busy`, and `playing`, which lets a table that is opened or reloaded play nothing): never a clock of the board's own (`games/flip-7/src/components/board/pacing.ts` and `game.tsx`, [Events and the log](../../../docs/engine/01-the-game/12-events-and-the-log.md)).

## 5. Tune

The debug panel and the settings objects of each block ([Tuning](../../../docs/engine/04-build-a-game/08-tuning.md)) tune the feel on the real board; it never runs in production. A change that must not change the look (a refactor, a copy of a template file) is checked with the same screenshot before and after, taken in the same headless browser at the same size.

## 6. Check it in a browser

Every pull request is checked, and says how. `pnpm check:board <slug>` does what a machine can of it (`docs/scripts.md`, "`pnpm check:board` in full"); the rest is for a person or an agent, and the pull request says what was seen.

- **Run it.** `pnpm dev <slug>` in one terminal, then `pnpm check:board <slug>` in another, in the background: every check at three counts of seats takes about twenty minutes, and `--players 3`, `--checks sizes` or `--scenarios bust` cut it to what changed. It needs a Chromium in Playwright's cache (`npx playwright install chromium`) and ffmpeg (`brew install ffmpeg`), names the Supabase project the server writes to before it opens a table (`pbgo-preview`: previews and local development) and refuses production. It is no part of the six gates. Read `report.json` for the problems (they fail the run) and the warnings (to look at), then **look at the sheets** it wrote: it measures, it does not judge a picture. It opens the page as a visitor who has answered the cookie banner, so a control under the banner is not counted against the board: `--banner` leaves it up, to look at a first visit.
- **Write the game's `check-board.config.mjs` from the second slice on** (`games/flip-7/check-board.config.mjs` is the model; the keys are in `docs/scripts.md`): how its seats play (`bot`), the situations to photograph in every window (`scenes`), what the viewer presses and where (`presses`: `plan` says what is next, `find` picks the control from what the board offers, so no coordinate is copied from the layout), and the cases that `GAME.debug` can rig (`scenarios`). With no file the tool still checks what is the platform's: a board that draws, the windows, the engine's `turn` and `over`, a reload, the start, a player who is away.
- **Press what a player presses** (`presses`). The board has to offer a control for each thing a player can do, at a pixel that a pointer reaches, and a press of it has to move the table (its version changes): a press that does nothing is a control under the banner, the HUD or another card, and the report names what lies over it. The other seats play through the API. List what a player presses in `plan` (the draw pile, a paper, a plate, a card of the hand) and rig the situations that are luck (`prepare`).
- **A move is checked in frames, not in a screenshot** (`scenarios`). A flight lasts under a second: the tool records the page with a screencast over the DevTools protocol and tiles nine frames from the first change of the page's text, and the cases are reached with the engine's debug commands (`GAME.debug`: rig the deck, `turn`, `over`) instead of playing until they happen. List in the config each action or special card, a bust, a save, and the end of a game; check them with the fewest and the most seats, once with `--reduced-motion`. `reload` is a reload in the middle of a game, where nothing flies in again; `opening` is the normal start with the ready check; `absent` leaves the other seats away for 85 s and presses the platform's "Play for them".
- **Every window the platform lets in** (`sizes`): from 900 px wide up, a laptop (1280 by 720 and 800, 1440 by 900), a big screen (1920 by 1080, an ultra-wide) and a tablet held across (1024 by 768) and upright (900 by 1200, 1024 by 1366), for the fewest, a middle and the most seats, on the viewer's turn and between two rounds (the config's `scenes`). The sheet has a window to a tile; no plate, line, pile or button under a box of the platform. `--sizes` changes the list.
- **A phone and a finger**: 390 wide, with touch, nothing scrolling sideways, every control reachable. Then reduced motion on. Below 900 px the platform covers the game pages with its desktop-only screen (`interface.desktopOnly`, true by default): when the game has not turned it off, say that the phone was not checked. The tool does not decide that: `--sizes 390x844` photographs whatever the page shows.
- **By hand** (a person, or the viewer's browser on `localhost` with the others through the API): **two seats need two hosts**: `http://alice.localhost:3100` and `http://bob.localhost:3100` have separate cookies and storage; `127.0.0.1` serves the page but does not hydrate. **The pictures come from the game's Sanity CDN, whose CORS lists `http://localhost:3100`, the production domain and the Studio only**: on `alice.localhost` every card reads a stand-in, so look at the board as the viewer on `localhost` and seat the others through the API: from each host, `POST /api/<slug>/games` makes the table, `…/<code>/join` seats the guest and `…/<code>/debug` with `{ "command": "start" }` starts it (outside production only). Say which Supabase project `.env.local` points at before creating a table. Lobby and rematch are not in the tool: play them once, with a visitor who does not sit at a started table getting "This game has already started" (there is no spectator).
- **Pixels need frames.** The Browser pane of the app does not paint while the session is out of view; the tool drives a headless Chromium over the DevTools protocol instead, and so can anything that has to look at the 3D board.
- **No screenshot in a pull request**: write what was checked and what was seen. The report and the sheets stay in the folder the tool wrote them to, outside the repo.

## 7. Next to a live board

A board that passes every check can still look like the template next to a game that players have. So before the gate it is put beside the model game of the brief, at the same moments and in the same windows:

```bash
pnpm check:board <slug> --beside <model> --checks beside --out <folder outside the repo>
```

Two sheets, a laptop and a phone held sideways, the live board at the left and the new one at the right: the first move, a game under way, the end screen. Open them, and the frames beside them (`frames/`, full size), and go down this list. For the movement, run `--checks scenarios` on both games and compare the frames of the same case.

| Line | What the live board has |
| --- | --- |
| Light | The lamp and the shade of the table, warm and lit where the cards lie, never flat |
| Cloth | A colour of the box, its motif and its fabric, the vignette at the edges |
| Logo and column | The logo at the top left, the state of the game under it, the log, the players at the right |
| Cards | Their real pictures, as large on the screen, the same thickness and corners |
| Hand | The fan at its place, three quarters in view, the action beside it |
| Plates | Round avatars, the score, what the player did, the crown of whose turn it is |
| Moments | The start, whose turn it is, what just happened to a player, each told by the kit's notice |
| A round ends | Its scores are shown and it waits before the next deal |
| End of the game | The table plays its last move, then the podium, the scores and the history |
| Type | The font of the box on the table, the platform's in its own boxes |

Each line where the new board is behind is **fixed before the gate**; a line that differs because the game does (a game with no hand, no round) is said with its reason. What the kit has no piece for goes to the engine lane, never into the game. The report gives the list, line by line, and the paths of the two sheets: the owner sees them in the chat, before anything is said to be ready.

## 8. Hand over

- `pnpm check:game <slug> --stage board` exits 0 and none of its `look at` lines is left without an answer (fixed, or accepted by the owner), `pnpm check:board <slug>` has run with no problem (what it warned of is looked at, and the pull request says what was seen on the sheets), every line of section 7 is as good as the live board or has its reason, and the six gates of the repo pass from the root: `pnpm check:catalog`, `check:public`, `typecheck`, `lint`, `test`, `build`.
- The plan in `CLAUDE.md` is true again: the board's zones, the keys it asks of Sanity, the friction with the table's blocks.
- Say what is left: the texts and pictures in the game's Sanity (`game-sanity-create`, and the owner's assets), then `game-go-live`.
