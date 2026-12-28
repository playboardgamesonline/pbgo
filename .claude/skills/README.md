# Skills by agent category

A skill is a procedure an agent follows for a recurring job: the questions to ask the owner, the rules and don'ts, the commands, how to check and hand over. Procedures live here, not in `CLAUDE.md`: `CLAUDE.md` describes the codebase, a skill says how to do a job in it. A rule of a recurring job is written once, in its skill; other docs point to it.

## Categories

The category is the type of agent that carries the skill out. It is the prefix of the folder and the first words of the description (`[GAME agent] …`), because the harness lists skills flat.

| Prefix | Agent | Linear lane | Typical areas |
| --- | --- | --- | --- |
| `game-` | GAME | Game lane | a game's content and look: `games/<slug>/src` (binding, board), its Studio (`apps/studio`) and `content/`, `template/`, `packages/studio-kit`, `packages/content-kit` |
| `engine-` | ENGINE | Engine lane | the rules code: `packages/engine-kit`, `games/<slug>/packages/engine`, the turn and absent-player logic |
| `platform-` | PLATFORM | Platform lane | the shared app: `apps/web`, `packages/core`, `packages/ui`, the gamemaster, `supabase/migrations`, the scripts, deployment |

Two more agents run in Claude Cowork, outside the repo, and have no skill here: GAME CONTENT (Game content lane: a game's assets from official sources and the Catalog data, handed to GAME for the Sanity seed) and SUPERVISOR (keeps Notion, Linear and this repo aligned, writes no code). Their skills live in the Notion Skills database, which also indexes the skills of this folder.

A job that crosses categories is split: each skill does its part and names the skill that does the rest. The one exception is `add-game`, which runs the others in order and has no prefix.

## A game from A to Z

A game goes through six stages, and `pnpm check:game <slug>` says which it has reached from what is in the repo: `scaffold` → `engine` → `binding` → `board` → `content` → `live`. `pnpm check:game <slug> --stage <stage>` is the gate: it exits 1 while a check up to that stage fails, so "ready for the next step" is a command and not an opinion. `pnpm check:game --all` shows every game of the registry and what stops it. The checks it cannot make, the words of the rules, the look of the board, a table played with two seats, are in the skills; the board itself is checked in a real browser by `pnpm check:board <slug>` (it needs `pnpm dev`, a Chromium in Playwright's cache and ffmpeg, and is no gate: `docs/scripts.md`).

| Step | Skill | Ends when | State |
| --- | --- | --- | --- |
| Identify the game: edition, publisher, rules version | `/game-scout` (GAM-32) | the owner confirms the edition | written |
| Catalog entry in the platform's Sanity (a draft) | `platform-catalog-entry` (PLT-98) | the owner publishes it | written |
| Rules spec and the list of components | `game-rules-spec` (GAM-33) | the owner validates the spec | written |
| How the game looks in play, and the files its board needs | `game-table-study` | the owner validates the zones and the list of the files | written |
| Platform assets: the pictures of the catalog entry | `platform-assets` (PLT-99) | the owner approved the pictures and they are published | written |
| The game's folder, its Sanity project and Studio | `game-new` | the Studio is open | written |
| The Studio's forms, the seed | `game-sanity-create` | the drafts are seeded | written |
| Game assets: the art of the game's own Sanity | `game-assets` (GAM-34) | the owner has handed the art over, or answered for each file that is missing, and looked at it | written |
| The engine | `engine-rules` | `check:game --stage engine --tests` exits 0 | written |
| The binding and the board | `engine-board` | `check:game --stage board` exits 0 | written |
| Content and go-live | `game-go-live` | `check:game --stage content` exits 0, then the switches are turned (`--stage live` exits 0) | written |

`/add-game <name or slug>` (GAM-35, `packages/pipeline`, `docs/scripts.md`) runs every row in this order, in the owner's own session, one gate each: a sub-agent carries out the step with its skill (it cannot ask the owner, so it returns its questions and the orchestrator asks them in the chat), `pnpm game-flow` runs the machine's check of what it left (`pnpm check:scout`, `pnpm check:rules`, `pnpm check:table`, `pnpm check:assets`, `pnpm check:game --stage` or `--only`), and the owner answers at the gate, ok or what to change, before the state of the game and the step's Linear sub-issue are brought up to date and the next step begins. A new step is a skill, a `StepDefinition` in `packages/pipeline/src/steps.ts` and a row above. A gap in the blocks of the kit or the table found while planning is not worked around in the game: it goes to the engine lane (`engine-rules` step 2), and the first game of a family tells the engine lane what was awkward ("Friction" in its plan).

## Skills

### GAME
- `add-game` — add a game from its name to live, in the owner's session: reads the game's state (`pnpm game-flow status`), says where it stands, runs each of the eleven steps above as a sub-agent with its skill, runs the step's machine check, stops for the owner's answer in the chat, then brings the state and the step's Linear sub-issue up to date and goes on; the one skill that runs the others, resumable from any session (`packages/pipeline/src/add-game-skill.test.ts` keeps it to the command and to the steps)
- `game-assets` — bring a game's own art into its own Sanity project: from the component list of its rules spec and the art slots of its seed, sort the owner's source files into the agreed art folder (`~/Companies/PBGO/assets/<slug>`, each file named after its slot, the originals never touched), ask for every file that is missing by its name (`pnpm check:assets`: the file, "later" or "without", never a stand-in), dry-run the game's seed, and upload as drafts after the owner's yes; cuts a sheet the owner handed over with `pnpm cut:sheet`, never makes, redraws or upscales a picture (`packages/content-kit/src/game-assets-skill.test.ts` keeps it to what exists)
- `game-scout` — identify a game before it is added: the edition (publisher, year, rules version), its BoardGameGeek popularity and complexity, its figures, an English slug and a type (an expansion or a reimplementation is suggested, with a base game of the platform's catalog), as a short report and a `scout.json` that `platform-catalog-entry` and `/add-game` read, checked by `pnpm check:scout`, then a gate (`packages/games/src/scout.test.ts` keeps the shape of the file and the skill's example)
- `game-rules-spec` — write a game's rules spec before its engine: from the rulebook the scout found (and the publisher's FAQ and errata), the component list and the rules as the engine will follow them, one page of the docs, `docs/games/<slug>/rules.md`, with the cases the rulebook leaves open and a reading proposed for each, checked by `pnpm check:rules`, then a gate until the owner validates (`packages/games/src/rules-spec.test.ts` keeps the shape of the page and the skill's examples)
- `game-table-study` — study how a game looks while it is played, before its forms, its art and its board: real photos and videos opened and looked at, the zones, each element with the piece of the kit that draws it, and the picture files the board needs with their pixels and their source, in `table.md` beside the scout file, checked by `pnpm check:table`, then a gate; a digital version is looked at and nothing is taken from it (`packages/games/src/table-study.test.ts` keeps the shape of the page and the skill's example)
- `game-new` — start a new game from nothing: the questions to ask the owner, the checks, then `pnpm new-game`, `pnpm go-live`, `pnpm game-rules` and `pnpm setup-env` (code from the template, Sanity project, Studio, rules PDFs, environment) one at a time after an explicit ok, then the hand-over to `game-sanity-create` for the fields
- `game-sanity-create` — build or reshape a game's Sanity content model: the questions to ask the owner, the Studio-form rules and don'ts, the schemas, the guards, the seed and the Studio deploy
- `game-go-live` — put a finished game live: the gate `check:game --stage content`, what only a person can say, the preview, the two switches of the registry, the checks of production (`pnpm check:production <slug>`)

### ENGINE
- `engine-rules` — write a game's engine from its rulebook: the plan first (rules as coded, the cases left open, who sees what, the blocks and the gaps), the slices, the tests and the contract suite, the gate `check:game --stage engine --tests`
- `engine-board` — (written by the engine lane, carried out by whoever mounts a board, usually the GAME agent) hand an engine to the app and draw its board on `@pbgo/table`: the binding and its three tests, the board from the blocks of the table, tuning, the checks in a browser (`pnpm check:board <slug>`: the windows, the controls pressed with the mouse, the cases of `GAME.debug` as frames, a reload, the start, a player who is away; two seats and a phone for the rest), the board put next to the live game it is modelled on (`--beside`), the gate `check:game --stage board`

### PLATFORM
- `platform-assets` — place a game's pictures in its catalog entry: the cover (4:3), logo, icon, background and box front, from official sources only (extraction only: never edited, cropped, upscaled or made), brought into a folder with the owner's approval of each command, their sources written down, placed as a draft with `pnpm --filter @pbgo/platform content:attach-art` and published only on the owner's yes (`platform/content/platform-assets-skill.test.ts` keeps it to what exists)
- `platform-catalog-entry` — create or complete a game's entry in the platform's Sanity project as a draft, from the `/game-scout` file and official sources (English, official facts only, no pictures): what the catalog has already, what each field of each type gets, the link to the draft in the Studio, the gate, and the publication only on the owner's yes (`platform/apps/studio/catalog-entry-skill.test.ts` keeps its tables and skeletons the Studio's fields)

- `platform-voice` — the voice of everything the platform writes to players (news, changelog, e-mails, About): who we are, who reads, zooming out to what a player cares about, the tone, what is never said, the languages; the three skills below start from it
- `platform-news` — write a news of the hub: the angle, the structure, a crafted cover above the title (never a raw game screenshot), framed screenshots and mock-ups with a made-up account, the draft in the platform's Sanity project, the French preview to the owner, then every language and the publication on their yes
- `platform-changelog` — write a day of the changelog: what a player sees or feels, in one paragraph with a greeting and a sign-off, no game named, a draft shown in French before it is published
- `platform-marketing-mail` — write a marketing e-mail for Loops: who may receive it, one idea, a cheerful tone in the right dose, a visual made for it, one language per reader down to its unsubscribe link, the previews, and a draft the owner sends

### Third-party skills
Skills written by a vendor, installed with the `skills` CLI and never edited here: they keep their own names (no category prefix) and `skills-lock.json`, at the root, records the commit each came from. Update them with `npx skills update` from the root, never by hand.
- `loops-api`, `loops-cli`, `loops-lmx`, `loops-email-sending-best-practices`, `loops-migrate`, `loops-setup` — Loops (`loops-so/skills`), for the move of the site's e-mails to Loops: its API and SDKs, its CLI, the LMX markup of its templates, the rules of sending, a migration from another provider, and a first setup

## Writing a skill
1. One job per skill: `.claude/skills/<prefix>-<job>/SKILL.md`, `name` = the folder.
2. Frontmatter: `name`, and a `description` that starts with `[<CATEGORY> agent]`, then what the skill does and when to use it.
3. Body: what the owner decides first (each question with a recommended default), the rules and don'ts, the steps with their exact commands, the checks, the hand-over.
4. A rule a test can check gets a test, and the skill names it. A rule about the state of a game in the repo is a check of `scripts/check-game.mjs`, so that the gate says it.
5. Add the skill to the list above and to the Notion Skills database (one row pointing to its `SKILL.md`).
