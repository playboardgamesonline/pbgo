---
name: game-assets
description: "[GAME agent] Bring a game's own art into its own Sanity project: from the component list of its rules spec and the art slots of its seed, sort the owner's source files (a folder they point to, or the images of its rulebook or press kit with their approval) into the agreed art folder, each named after its slot, cut the sheets that hold several pictures, dry-run the game's seed, and upload as drafts after the owner's yes; the owner then previews in the game's Studio and in local dev. Never makes, redraws or upscales a picture. Use after game-sanity-create, or when the owner runs /game-assets <slug>."
---

# Bring a game's art into its Sanity project

The step between the Studio's forms (`game-sanity-create`) and the board (`engine-board`): the game's own art, its cards, boards, tokens, backgrounds and sounds, gets into the game's own Sanity project, where the board reads it. The seed does the work (`docs/content-pipeline.md`, "Art"): it takes the files someone gives it, named after their slots; this skill sorts and names them, shows what would happen, and uploads after the owner's yes. The job ends when the art the owner handed over is in the drafts of the game's Studio and the owner has looked at it there and in local dev. It uploads, so the owner approves each command: as a sub-agent of `/add-game` it stops with its questions before each one and the orchestrator asks the owner in the chat; run by hand, the owner is in the session.

The argument is the game's slug (`/add-game` gives it); ask if there is none. The owner hands every asset over: **never make a picture**, no SVG drawn, no image generated, no animation, no sound.

## What the owner decides, and the default

1. **Where the art is.** A folder of their own files (default: ask for its path), or `~/Companies/PBGO/assets/<slug>` where it already is. Extracting the images of the rulebook or of a press kit is possible with their approval and with a tool they approve (nothing is installed without asking); default: they hand the files over.
2. **Which slots.** The ones the game's seed defines, set against the component list of its rules spec (`docs/games/<slug>/rules.md`, when there is one). A component with art and no slot, or a slot with no component, is a gap to tell, not to fix here: `game-sanity-create` owns the slots.
3. **A slot with no file.** Is asked for, by its exact name. The owner hands the file over, says **later** (the engine and the board go on, and the game does not go live before the file is there) or **without** (the game has none, for good). Nothing takes its place: no drawn card, no recomposed board, no card made of words. There is no default: the step does not end while one slot has neither a file nor an answer.
4. **Publisher visuals.** Not the platform's to publish without the owner's word (`docs/content-pipeline.md`): the yes of step 7 is that word, asked before anything is uploaded, and where each file comes from goes to `SOURCES.md`.

5. **Where a file may come from.** The sources of the table study (`table.md` in the game's folder, step `game-table-study`): the owner, the publisher, the rulebook. Files of a digital version of the game (Board Game Arena, Tabletop Simulator, an app) are not a source: they are licensed to that site, not to the platform.

## 1. Where is the game?

`pnpm check:game <slug>`: `scaffold` must pass, and `games/<slug>/content/seed.ts` must exist. If not, stop and say which skill comes first (`game-new`, then `game-sanity-create`).

## 2. The slots and the components

The slots are what the seed says it takes: run it without writing anything (a dry run is the default) on the folder the art will be in:

```bash
pnpm -C games/<slug> content:seed --dry-run --art-dir ~/Companies/PBGO/assets/<slug>
```

Give an absolute path (the shell expands `~`). Its "Art" section lists the slots, which have a file, which have none, and the files that match no slot. Read the assets of the table study when there is one (`table.md`: the slots, how many files, their pixels, their source), else the component table of the rules spec, and set the two side by side: one line per slot, with the component it is for.

## 3. What is missing, and asking for it

```bash
pnpm check:assets ~/Companies/PBGO/assets/<slug> --game <slug>
```

It reads the table study, the files of the folder and the seed's dry run, and prints **every** file that is missing, one name after the other, with what it is for, the shape and the pixels the board needs and the source the study knew; the logo, the rulebook in English and the font of the box are in it, since every live game has them. It also names the pictures that are there and too small for the size they are drawn at. Then:

1. Look before asking: the game's folder and its sub-folders, `~/Companies/PBGO/_ASSETS/catalog/games/<slug>` on the owner's Mac (in a cloud session, through the link with their computer; when it cannot be reached, say that it was not looked at), the images of the rulebook, the publisher's press kit.
2. Ask the owner for the rest, in one message, with the **whole** list: never "some cards are missing", always which ones ("the 12 and the 13 of each suit, the back of the event cards"). A picture that is too small is asked for in a larger size in the same message.
3. Write their answer for what they do not hand over, with their own words:

```bash
pnpm check:assets ~/Companies/PBGO/assets/<slug> --game <slug> --later card-front-9,card-front-10 --said "<their words>"
pnpm check:assets ~/Companies/PBGO/assets/<slug> --game <slug> --without font --said "<their words>"
```

The answers are kept in `assets.json` in the folder. Only the owner gives one: an agent that has no answer asks again, and never writes "later" on its own.

The paths of this file are the ones of the owner's Mac; in a cloud session the folder is `/mnt/project-files/pipeline-assets/<slug>`, and the brief of `/add-game` gives the exact one.

## 4. The source files

Ask the owner for the folder that holds their files. Look at it (`ls`, `file`, `sips -g pixelWidth -g pixelHeight`), and propose, as one table, which file fills which slot: name, pixels, slot. The owner corrects it. The seed reads the **top level** of `~/Companies/PBGO/assets/<slug>` only, and names are matched case-blind with spaces and underscores as hyphens (`Card_Red 3.PNG` is `card-red-3.png`); a file in a sub-folder is copied next to the others. Never move, rename, edit or delete one of the owner's originals: copy (`cp`) each file into the folder, named after its slot, and never over a file that is there already. Several files for one slot stop the seed: keep one.

Images that are inside the rulebook or a press kit: only when the owner asks, with the tool they approve (`pdfimages` of poppler or PyMuPDF, `unzip`), the image as it is embedded, never a page rendered and cropped. List what is there before extracting anything.

### A sheet that holds several pictures

A scan, a print sheet or a sprite sheet the owner handed over is cut, never by hand: write a plan (`cut.json`, beside the sheet) and run it dry, then with `--apply` once the owner has seen what it cuts.

```bash
pnpm cut:sheet <folder>/cut.json --out ~/Companies/PBGO/assets/<slug>
```

- `sheet` is the file; `pieces` lists `{ slot, x, y, width, height }` in its pixels, or `grid` gives the first cell (`x`, `y`, `width`, `height`), the step to the next (`stepX`, `stepY`), the `columns` and the `slots` row by row (`null` leaves a cell out).
- `rotate` straightens a scan (degrees), `corner` rounds the corners (pixels; what is outside is transparent), `maxWidth` makes a piece smaller. A piece is never made larger: one below the pixels of the study is told to the owner as a warning.
- **Look at the pieces before going on**: open the first, the last and one in the middle, and check that no edge of a neighbour is left and that each has the right name.
- The sheet is never changed, and a file that is there is never written over.

## 5. Say where each comes from

Write `SOURCES.md` in `~/Companies/PBGO/assets/<slug>/`: for each file its slot, its name, where it came from (the owner's folder, the rulebook page, the press kit, and the sheet it was cut from), the day (`date +%F`) and its pixels. The seed does not know where an image comes from, so this file is where it is kept.

## 6. The dry run

Run the seed again as in step 2, then `pnpm check:assets … --game <slug>` of step 3, which must exit 0. Fix what it says: a name with a typo, a file that matches no slot, proportions off by more than 3 % (a warning: say it, and ask whether to keep the file). Do not go on while a slot is missing with no answer of the owner, or a file is wrong.

## 7. Ask, then wait

Show what the next command does: it uploads these N images to the game's own Sanity project (a public dataset) and puts them in the **drafts** of its documents; nothing is public until the owner publishes. Wait for a clear yes. A yes to something else, an answer that mixes a yes and a change, or silence is not one.

## 8. Upload as drafts

```bash
pnpm -C games/<slug> content:seed --apply --art-dir ~/Companies/PBGO/assets/<slug>
```

The command reads the write token itself: never read it, never print it. A picture that is already placed is kept (the report says "Kept as edited in Sanity"); replacing one is `--overwrite --only <id>`, which replaces every value of that document that differs from the seed: read the dry-run list first and ask.

## 9. The gate: look at it

Give the owner the two places to look: the game's Studio (`https://<host>.sanity.studio`, the `studioHost` of `games/<slug>/apps/studio/sanity.cli.ts`), where the drafts are, and, once they have published the documents there, `pnpm dev` and `http://localhost:3100/<slug>`. A draft is not read by the game: the owner publishes in the Studio, or hands the publishing over to the agent (`game-go-live`, step 2, item 1).

`/add-game` runs `pnpm check:assets <folder> --game <slug>` (`pnpm game-flow gate`) when the sub-agent reports and again when the owner validates: the step is refused while a file has neither come nor been answered for.

Print this, in the owner's language, and stop:

```
Sample Game (sample-game): art
Placed      24 of 26 slots: 21 card faces, the back, 2 backgrounds
Later       card-front-9, card-front-10: "I will scan them this week" (the game does not go live without them)
Without     font: "the platform's is fine"
Warnings    background.png is 4:3, expected 16:9: kept, the owner said so
Sources     ~/Companies/PBGO/assets/sample-game/SOURCES.md
Drafts      https://sample-game.sanity.studio
Look at     the drafts in the Studio, then http://localhost:3100/sample-game after publishing
```

## Don'ts

- Nothing uploaded without the yes of step 7, nothing published by code unless the owner handed that over.
- Never make, recolour, redraw or upscale a picture, never cut one but with `pnpm cut:sheet`, and never touch the owner's originals.
- Never take a file from a digital version of the game or from a photo of someone's table.
- No `--overwrite` without `--only` and the owner's yes; no `content:seed` of another game; no write in the repo, no commit, no push.
- No token printed or read from a file.

## Tools

`Read`, `Write` (`SOURCES.md` only), `Bash` (`pnpm check:game`, `pnpm check:assets`, `pnpm cut:sheet`, `pnpm -C games/<slug> content:seed`, `ls`, `file`, `sips`, `cp`, `mkdir -p`, `date`, and the extraction tools the owner approved), `WebFetch` for a press kit's page.

## Checks

The flags this file names are the seed's (`packages/content-kit/src/cli.ts`, kept by `packages/content-kit/src/game-assets-skill.test.ts`); the folder layout is the one of `docs/content-pipeline.md`.

## Hand over

Say what is in and what is missing, and the next step: the engine and the board (`engine-rules`, then `engine-board`) read these assets. For a slot that comes later the kit shows the slot's name on a bare card in development, so that nobody takes it for a picture: it is never shown to players, since the game does not go live before the file is there. When the owner hands a file over later, this skill runs again on that file alone.
