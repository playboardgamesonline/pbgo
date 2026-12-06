# Content pipeline

How a game's Sanity content (cards, credits, rulebook links, art) is created from code instead of typed by hand. The generic part is one shared package, `@pbgo/content-kit` (`packages/content-kit`, see its README); a game keeps only its data and its config in `games/<slug>/content`. First built for Hanabi (GAM-11), shared with Exploding Kittens (GAM-12), Flip 7, Skyjo, Love Letter, TimeBomb, Odin (GAM-106), Flip 7: With a Vengeance, dnup, Trio (GAM-130), Skull King (GAM-143) and The Crew: The Quest for Planet Nine (GAM-42); the next game starts from the same two pieces. Courtisans used it once, for its translations (GAM-20, GAM-22), and its seed was removed afterwards (GAM-23, see "Courtisans").

The content is described in versioned TypeScript. A seed script writes it to the game's Sanity project as **drafts**. Running it again is safe: it never replaces what someone edited in the Studio, and nothing is published until a human publishes it there.

## What it does, and what it does not

It does:
- create the game's documents (cards or card types, editions, the game's tables, credits, rulebook links) as drafts
- fill the gaps of drafts that already exist, and report everything else it finds different
- normalise images dropped in a folder (WebP) and place them in the right documents
- print a summary first (`--dry-run`), then do the same thing for real (`--apply`)

It does not:
- publish: that stays a Studio action
- delete anything: documents found in the dataset that the seed does not know are only listed
- overwrite a value edited in the Studio, unless asked with `--overwrite --only <what>`
- download or generate art, or change the original files
- touch the engine, the UI, the registry or the deployed Studio

## The process, per game

| # | Step | Who | What |
| --- | --- | --- | --- |
| 1 | Inventory | content agent | Open every raw file, say what it is and what is missing. Raw files stay outside the repo and are never modified |
| 2 | Describe | content agent | Write the documents in `content/data/` and the image slots in `content/data/art-manifest.ts`. There is no rules text to write: the rules are the publisher's rulebook, linked from `settings` |
| 3 | Dry run | content agent | `content:seed --dry-run` reads the dataset and prints the summary. Nothing is written |
| 4 | Go | owner | The owner reads the summary and says yes |
| 5 | Apply | content agent | `content:seed --apply` writes the drafts, then plans again and checks that nothing is left to do |
| 6 | Publish | owner | Review the drafts in the Studio and publish them |
| 7 | Art | whoever has it | Put the files in the game's art folder (outside the repo), dry run with `--art-dir`, apply (see Art) |

Deploy the game's Studio before asking anyone to review in the hosted Studio: a new document type only shows there once the schema is deployed (`pnpm --filter @pbgo-game/<slug> deploy:studio`). The local Studio (`pnpm dev:studio <slug>`) shows it at once.

## Folder

The generic code, the same for every game:

```
packages/content-kit/src/        @pbgo/content-kit: HOW to write it
  index.ts                       entry ".": what a game's data files import (localeString, localeText, setField, setItemField, assertSeedId, the types)
  seed.ts                        entry "./seed": what content/seed.ts and its tests import (runSeedCli, run, parseCli, HELP…)
  testing.ts                     entry "./testing": MemoryStore, the schema checker, the image and folder fixtures
  form-rules.ts                  entry "./form-rules": the rules of the Studio forms (formProblems, studioTypes), for a Studio's own test
  seed-cli.ts                    runSeedCli(config): the command, from the options to the report
  cli.ts env.ts report.ts        the options, the token (never printed), the summary
  run.ts                         one run: plan, write, plan again
  plan.ts merge.ts               what to create, what to fill, what to leave alone
  art.ts                         find, normalise, upload and place images
  store.ts                       the Sanity adapter (the only file that talks to the API)
  memory-store.ts                an in-memory dataset with the same rules, for the tests
  schema-check.ts                checks a document against the Studio's own types, for the tests
  locale.ts place.ts types.ts    localized fields, the two ways a slot places an image, the shared types
  test-fixtures.ts               test images and temporary art folders
  *.test.ts
```

What a game provides:

```
games/<slug>/content/
  seed.ts              the command: runSeedCli({ slug, projectId, dataset, envFile, docs, slots })
  config.ts            slug, Sanity project id, dataset (fixed), env file
  tsconfig.json        typechecks content/ on its own (tsc -p content)
  seed.test.ts         the paths of the command that end before the token is read
  parity/              optional: the seed against the game's engine (Exploding Kittens, Flip 7, Skyjo, Love Letter, TimeBomb, Odin, dnup), with its own tsconfig.json
  data/                WHAT to write, specific to the game
    index.ts           buildSeedDocs(): every document of the game
    suits.ts cards.ts bonus-tiles.ts game.ts texts.ts settings.ts          Hanabi
    card-types.ts edition.ts game.ts settings.ts                           Exploding Kittens
    cards.ts game.ts settings.ts                                           Flip 7
    cards.ts game.ts settings.ts texts.ts                                  Flip 7: With a Vengeance
    characters.ts game.ts settings.ts                                      Love Letter
    teams.ts role-cards.ts wire-cards.ts said.ts game.ts settings.ts       TimeBomb
    colors.ts cards.ts game.ts settings.ts texts.ts                        Odin
    cards.ts game.ts settings.ts texts.ts                                  dnup
    cards.ts game.ts settings.ts                                           Trio
    suits.ts suited-cards.ts special-cards.ts advanced-cards.ts names.ts game.ts settings.ts  Skull King
    colors.ts color-cards.ts rocket-cards.ts task-cards.ts task-tokens.ts game.ts settings.ts  The Crew: The Quest for Planet Nine
    art-manifest.ts    every image the content needs, and where it goes
    *.test.ts          the documents, against the Studio's types, through the runner
```

The Studio types the documents follow are in `games/<slug>/apps/studio/schemaTypes/`. The lists shared by the Studio and the seed (Hanabi: the colour keys and the box of each, ranks, rating keys and points, bonus tile numbers; a game that files its cards by category: the categories and the keys of each; a game with editions: the edition keys) live in `schemaTypes/constants.ts`; the seed imports that file with its `.ts` extension, the Studio without.

## Running it

From the repository root (or any folder, with `pnpm -C games/<slug>`):

```bash
pnpm --filter @pbgo-game/<slug> content:seed --dry-run
pnpm --filter @pbgo-game/<slug> content:seed --apply
```

| Option | Effect |
| --- | --- |
| `--dry-run` | Read the dataset and print what would happen. Writes nothing. This is the default |
| `--apply` | Write the drafts, and upload the art given with `--art-dir` |
| `--art-dir <dir>` | Normalise the images of this folder and place them. Without it the art is left alone. Give an absolute path: a relative one is read from the folder the command runs in (`games/<slug>` through `pnpm --filter`) |
| `--only <a,b>` | Limit the run to documents, by id or by type (repeatable): `--only game,settings`, `--only card-red-3` (a Hanabi card), `--only card` (every Hanabi card); the Id and Type columns of the "What … gets" tables below give the ids and types of the other games. A name that matches nothing stops the run |
| `--overwrite` | Replace the values edited in the Studio with the seed's. Needs `--only` |
| `--verbose`, `-v` | List every document, not only the ones that change |
| `--help`, `-h` | The usage |

The write token is `SANITY_API_WRITE_TOKEN_<SLUG>` (slug upper-cased, `-` becomes `_`: `SANITY_API_WRITE_TOKEN_EXPLODING_KITTENS`), read from the environment, else from `apps/web/.env.local`. It is needed for a dry run too. It is never printed, not even in an error. A mistake in the options stops the command before the token is read.

### Reading the summary

The first lines say which mode ran: `DRY RUN: nothing was written or uploaded`, or `APPLIED: n draft(s) written. Nothing is published`. Then the documents are counted by outcome and by type (`card  35  35 new`), followed by:

| Line | Meaning |
| --- | --- |
| `new draft` | Neither a draft nor a published document exists: a draft is created |
| `new draft made from the published document, gaps filled` | The document was published and has no draft: a draft is created from it, with the gaps filled, so publishing it again keeps the editor's work |
| `existing draft, gaps filled` | A draft exists: only its empty values are filled. `Gaps filled in existing documents` lists which |
| `nothing to add` | The document already holds everything the seed has |
| `Kept as edited in Sanity` | A value differs from the seed: the Studio value stays. Both are shown. `--overwrite --only <id>` replaces it |
| `Replaced with the seed's value` | Only with `--overwrite`: what was there and what it became |
| `Art (<dir>)` | Slots, matched files, what would be uploaded, warnings, files that match no slot, slots still missing. Without `--art-dir`: `Art: not processed` |
| `In the dataset but not in the seed` | Documents of the seed's types that it does not know. Left alone, never deleted |

After `--apply` the last line is `Verified: planning again after the write finds nothing to do`. A dry run ends with `Next: check this summary, then run with --apply`, or with `Next: nothing to add` when no document and no image is left to write; the `DRY RUN` line at the top asks for `--apply` in the first case only.

## Guarantees

- **Drafts only.** Every write goes through one function that refuses any id that is not `drafts.<id>`: a published document, a release version or a malformed id stops the whole run.
- **Idempotent.** Ids are stable (below). Documents are created with `createIfNotExists`, so a second run cannot duplicate or replace anything. After `--apply` the seed plans again and fails loudly if anything is still to do.
- **Fill the gaps, keep the edits.** An empty value (missing, `null`, blank text, empty list) takes the seed's value. Objects are merged key by key, so what only Sanity has (a hotspot, a crop, a language added later) survives. Lists of keyed items are merged by `_key`: a missing item is inserted after the seed item that precedes it. Any other difference is kept as it is in Sanity and reported.
- **One transaction, one revision check.** All the writes of a run are sent together, and a patch carries the revision it was planned from (`ifRevisionID`). If someone edits a draft between the read and the write, nothing is written and the run can simply be repeated.
- **Deleting in the Studio is not final.** A section or an item removed from a draft is added back by the next run, because it is a gap.
- **Nothing outside the dataset changes.** The seed writes to the one project and the `production` dataset named in `config.ts`; an exported `NEXT_PUBLIC_SANITY_DATASET` does not redirect it.

Undoing a first run: discard the drafts it listed in the Studio. Uploaded images stay in the media library, unused.

## Art

The seed does not make art and does not fetch it. It takes the files someone gives it. The skill `game-assets` (`.claude/skills/game-assets`, the step `/add-game` runs after the game's forms) does the steps below with the owner: it sorts their files into the folder, runs the dry run and uploads on their yes.

1. Put the images in one folder outside the repo (Hanabi: `~/Companies/PBGO/assets/hanabi`, the same folder as the raw files; Exploding Kittens: `~/Companies/PBGO/assets/exploding-kittens`). The seed only reads it: it never writes, moves or deletes anything there. Only the top level is read, so files kept in a sub-folder (the Exploding Kittens spec keeps its cards in `cards/`) are copied next to the others. Files starting with a dot are skipped, and a file whose name is not a slot is only listed.
2. Name each file after its slot (tables below). Case does not matter, and spaces and underscores count as hyphens: `Card_Red 3.PNG` is `card-red-3.png`, and the names of the Exploding Kittens spec (`DEFUSE_3`, `TACOCAT`, `BACK`) fill their slots as they are.
3. Accepted formats: `png`, `jpg`, `jpeg`, `webp`, `svg`. Rasters become WebP (quality 86, alpha kept, orientation applied, metadata dropped); they are never enlarged, only reduced to the longest side of the slot. An SVG is kept as it is, and refused if it holds a script or an event handler.
4. Run `content:seed --dry-run --art-dir <the folder>`, with its absolute path (the shell expands `~`). The summary says how many slots have a file, which are missing, which files match no slot (a typo in the name) and which images are off the expected proportions (more than 3 %, a warning, not an error). Two files for one slot (`card-red-3.png` next to `card-red-3.jpg`) stop the run: keep one.
5. Run it with `--apply`. Missing images are uploaded, the dataset is searched by content first, so the same image is never uploaded twice. The images are placed in the **drafts**.

Image assets have no draft state: an uploaded image is in the media library at once, but nothing uses it until a draft points at it.

Replacing an image that is already placed: a plain run uploads the new file but the draft keeps the old picture, and says so under "Kept as edited in Sanity". Use `--overwrite --only <id>`. This replaces **every** value of that document that differs from the seed, not just the picture: read the dry-run list first.

The seed does not know where an image comes from. Publisher press visuals are not ours to publish: ask before uploading any, and write the art credit once the source is known.

### Hanabi slots (59)

The files are the owner's (`~/Companies/PBGO/_ASSETS/catalog/games/hanabi`), and the names they have there fill their slots as they are: `CARD_RED_3.svg`, `CARD_BACK.svg`, `PICTOGRAM_SNOWFLAKE.svg`, `DECORATION_FIREWORK_RED.svg`, `BACKGROUND_HANABI.svg`, `TOKEN_CLUE_TOP.png`, `TOKEN_MISTAKES.jpg`. A face is 350 × 1000 (7:20). The slots of the three expansions of Hanabi Grands Feux (their 10 faces, their 2 pictograms, the 6 bonus tiles) are there for the day their art is placed: their files are in `_EXPANSIONS/`, with `tokens/TOKEN_MULTICOLOR.png` and `TOKEN_BLACK.png`.

| File name (without extension) | Count | Placed in | Proportions | Longest side |
| --- | --- | --- | --- | --- |
| `pictogram-<key>`, key in white, red, blue, yellow, green, multi, black (also `pictogram-cloud`, `-dragonfly`, `-snowflake`, `-sakura`, `-fan`, and `token-multicolor`, `token-black` for the expansions) | 7 | `suit-<key>` › `pictogram` | any | 512 |
| `firework-<key>`, key in white, red, blue, yellow, green (also `decoration-firework-<key>`) | 5 | `suit-<key>` › `firework` | any | 1024 |
| `card-<key>-<1..5>` (`card-multicolor-<n>` and `card-rainbow-<n>` also accepted) | 35 | `card-<key>-<n>` › `card` | 7:20 | 1400 |
| `card-back` | 1 | `game` › `cardBack` | 7:20 | 1400 |
| `mat`, `mat-fireworks` (also `background-hanabi`, `background-hanabi-fireworks`) | 2 | `game` › `mat`, `matFireworks` | any | 2400 |
| `torii` (also `decoration-torii`) | 1 | `game` › `torii` | any | 1024 |
| `clue-token` (also `token-clue-top`) | 1 | `game` › `clueToken` | any | 1024 |
| `mistakes` (also `token-mistakes`) | 1 | `game` › `mistakes` | any | 1400 |
| `bonus-1` … `bonus-6` (also `card-bonus-clue`, `-mistake-clue`, `-color-info`, `-value-info`, `-discard-to-deck`, `-discard-to-play`) | 6 | `bonus-tile-<n>` › `icon` | any | 800 |

The two 3D models of `game` (`support/CARD_SUPPORT.glb`, the card holder, and `tokens/TOKEN_CLUE.glb`, the clue token) are files, not images: no slot places them, they are dropped on their fields (Card holder 3D model, Clue token 3D model) in the Studio. Not placed: `tokens/TOKEN_<colour>.png` (the five pictograms again as 100 px PNGs) and `TOKEN_CLUE.png` (55 px), which match no slot; `box/` and `brand/` (the catalog entry's); the press kit of `ressources/`.

### Exploding Kittens slots (46)

Card faces are numbered from 1, one per printed illustration of the card type: the same card can be drawn several ways. The five cats have a single illustration each. A card type is filed in the category of its kind, and its document says so in its id: `kitten-card-exploding-kitten`, `defuse-card-defuse`, `action-card-attack`, `nope-card-nope`, `cat-card-tacocat` (see "What Exploding Kittens gets").

| File name (without extension) | Count | Placed in | Proportions | Longest side |
| --- | --- | --- | --- | --- |
| `<card-type>-<1..n>`, card type in exploding-kitten (4), defuse (6), attack (4), skip (4), favor (4), shuffle (4), see-the-future (5), nope (5) | 36 | `<category>-card-<key>` › `illustrations` › item `art-<n>` › `image` | 5:7 | 1400 |
| `tacocat`, `cattermelon`, `hairy-potato-cat`, `beard-cat`, `rainbow-ralphing-cat` (`<key>-1` also accepted) | 5 | `cat-card-<key>` › `illustrations` › item `art-1` › `image` | 5:7 | 1400 |
| `card-back` (`back` also accepted) | 1 | `game` › `cardBack` | 5:7 | 1400 |
| `box-front` | 1 | `game` › `boxFront` | any | 2000 |
| `box-back` (optional) | 1 | `game` › `boxBack` | any | 2000 |
| `mat` (optional) | 1 | `game` › `mat` | any | 2400 |
| `logo` | 1 | `settings` › `logo` | any | 1024 |

The card faces carry no text of their own in these slots: whether the printed art is the publisher's localised scans or the English art with PBGO's titles drawn over it is undecided, and the slots are the same either way. Localised scans would need one slot per language.

### Flip 7 slots (27)

One picture per card of the Studio, not per card of the box: the 94 cards of the box are 22 different cards (a number has as many copies as its value, and they all look alike). The file is named after the key of the engine's catalogue, which is not the key of the Studio for a number (`number-7.png` fills the card listed as `7`), and it also answers to the figure printed on the card: `7.png`, `+4.png`, `x2.png`.

| File name (without extension) | Count | Placed in | Proportions | Longest side |
| --- | --- | --- | --- | --- |
| `number-0` … `number-12` (`0` … `12` also accepted) | 13 | `number-card-<n>` › `image` | 5:7 | 1400 |
| `freeze`, `flip-three`, `second-chance` | 3 | `action-card-<key>` › `image` | 5:7 | 1400 |
| `plus-2`, `plus-4`, `plus-6`, `plus-8`, `plus-10` (`+2` … `+10` also accepted) | 5 | `modifier-card-plus-<n>` › `image` | 5:7 | 1400 |
| `times-2` (`x2` also accepted) | 1 | `modifier-card-times-2` › `image` | 5:7 | 1400 |
| `card-back` (`back` also accepted) | 1 | `game` › `cardBack` | 5:7 | 1400 |
| `box-front` | 1 | `game` › `boxFront` | any | 2000 |
| `box-back` (optional) | 1 | `game` › `boxBack` | any | 2000 |
| `mat` (optional) | 1 | `game` › `mat` | any | 2400 |
| `logo` | 1 | `settings` › `logo` | any | 1024 |

### Flip 7: With a Vengeance slots (34)

Flip 7's slots, with the faces of this deck: one picture per card of the Studio, not per card of the box (the 108 cards are 27 different cards). The file is named after the key of the engine's catalogue, which is not the key of the Studio for a number (`number-7.svg` fills the card listed as `7`); a number also answers to its figure (`7.png`), and every face to the name of the owner's file, as it is in `_ASSETS/catalog/games/flip-7/_EXPANSIONS/flip-7-vengeance/cards/fr` (`CARD_NUMBER_07.svg`, `CARD_SPECIAL_LUCKY_THIRTEEN.svg`, `CARD_ACTION_STEAL.svg`, `CARD_MODIFIER_DIVIDE_2.svg`). Those faces are SVGs of 652 by 1024, as Flip 7's are, and the seed reads no proportions from an SVG.

| File name (without extension) | Count | Placed in | Proportions | Longest side |
| --- | --- | --- | --- | --- |
| `number-1` … `number-13` (`1` … `13` and `card-number-01` … `card-number-13` also accepted) | 13 | `number-card-<n>` › `image` | 5:7 | 1400 |
| `zero`, `unlucky-7`, `lucky-13` (`card-special-zero`, `card-special-unlucky-seven`, `card-special-lucky-thirteen` also accepted) | 3 | `special-card-<key>` › `image` | 5:7 | 1400 |
| `just-one-more`, `flip-four`, `swap`, `steal`, `discard` (`card-action-<key>` also accepted) | 5 | `action-card-<key>` › `image` | 5:7 | 1400 |
| `minus-2`, `minus-4`, `minus-6`, `minus-8`, `minus-10`, `divide-2` (`card-modifier-<key>` also accepted) | 6 | `modifier-card-<key>` › `image` | 5:7 | 1400 |
| `card-back` (`back` also accepted) | 1 | `game` › `cardBack` | 5:7 | 1400 |
| `bust` | 1 | `game` › `bust` | any | 1200 |
| `bonus` | 1 | `game` › `bonus` | any | 1200 |
| `box-front` | 1 | `game` › `boxFront` | any | 2000 |
| `box-back` (optional) | 1 | `game` › `boxBack` | any | 2000 |
| `mat` (optional) | 1 | `game` › `mat` | any | 2400 |
| `logo` | 1 | `settings` › `logo` | any | 1024 |

### Love Letter slots (13)

One picture per character of the Studio, not per card of the box: the 21 cards are 10 different faces, and every copy of a character looks alike. The files are the owner's: a face is 760 by 1060 (38:53, within 0.4 % of 5:7), and the names the owner's files already have (`CARD_SPY.png` to `CARD_PRINCESS.png`, `CARD_BACK.png`, `LOGO_LOVE_LETTER.png`) fill their slots as they are.

| File name (without extension) | Count | Placed in | Proportions | Longest side |
| --- | --- | --- | --- | --- |
| `spy`, `guard`, `priest`, `baron`, `handmaid`, `prince`, `chancellor`, `king`, `countess`, `princess` (`card-<key>` also accepted) | 10 | `character-<key>` › `image` | 760:1060 | 1400 |
| `card-back` (`back` also accepted) | 1 | `game` › `cardBack` | 760:1060 | 1400 |
| `mat` (optional) | 1 | `game` › `mat` | any | 2400 |
| `logo` (`logo-love-letter` also accepted) | 1 | `settings` › `logo` | any | 1024 |

The favor token's 3D model (`FAVOR_TOKEN.glb`) is a file, not an image: no slot places it, it is dropped on the "Favor token 3D model" field of `game` in the Studio. Nothing in the table kit loads a glTF today, so the field only keeps the file until the board decides to use it. The model is the favor token: the Studio has no field for a symbol or a mask.

What the board needs from the faces (read from the owner's pictures for the board step; the geometry is measured on the files, to confirm with a render):
- The faces are **blank plates**: no name and no text is printed on them, so the board draws the Name and the Card text of the Studio (the language asked, else English: Spanish and German are empty). `paintFace` of the table kit wants a full rectangle and cuts the corners itself: the ten faces and the back are opaque from edge to edge.
- The **value and the copies are printed**: the value in a burgundy medallion at the top left (about x 45 to 235, y 50 to 245; the Spy's is a pointed-oval glyph standing for 0) and the copies as dots on the left edge under it (a gold dot is a copy that the classic version removes). The board draws neither.
- The plates, in pixels of the 760 by 1060 file (a clean core is the largest empty rectangle found on the file; the visible plate is a little larger):

| Plate | Faces | Clean core | Notes |
| --- | --- | --- | --- |
| Name: the banner right of the medallion | all ten | x 307 to 583, y 72 to 149 (277 by 78) | centre (445, 110), that is (0.586, 0.104) of the card; the banner is visible about x 270 to 635, y 58 to 155 |
| Text, layout A | spy, guard, baron, handmaid, prince, chancellor | x 91 to 668, y 810 to 977 (578 by 168) | centred on x = 380; visible box about x 50 to 712, y 800 to 995 |
| Text, layout B | priest, king, countess, princess | x 91 to 668, y 846 to 976 (578 by 131) | the portrait runs lower; visible box about x 50 to 712, y 835 to 995 |

- Budgets, kept by `data.test.ts` and not by the Studio: a card text of at most 130 characters (about three lines of 40 at the text size of the publisher's own sheet, and four fit layout A), at most 90 on layout B, and a name of at most 12 letters. The board may fit a text smaller.
- Fonts: the publisher's own, read from the fonts embedded in its card sheet and rulebook PDFs: Enchanted Land (the card names, `accentFontFile`) and EB Garamond (the card texts, `displayFontFile`), with Minion Pro, the rulebook's text, as `bodyFontFile` (the owner's choice); Cabazon, the values, is printed on the blank faces. EB Garamond is under the SIL Open Font License; Enchanted Land is free for personal use and asks its author for a commercial licence. The fonts go in the Gamemaster (Visual) and the board reads them with the kit's `useLettering`.
- Not in this Studio: the box (placed in the catalog entry), the sprites sheet `visuals/VISUEL_SPRITES.webp` (one sheet of effect icons: a shield, a question bubble, a scales seal, a hooded figure and a crossed-out one, numeral discs; single files are wanted if the board draws any of them), and the reference card and the broken seal (the library has no picture of them).

### TimeBomb slots (16)

One picture per face of the Studio, not per card of the box: the 8 role cards are 8 faces (one card each), the 40 wire cards are 3 (every copy of a kind looks alike), and each deck has a back of its own. The files are the owner's (`~/Companies/PBGO/_ASSETS/catalog/games/timebomb/`): a card is 330 by 600 (11:20), its rounded corners cut out, and the names the owner's files already have (`CARD_SHERLOCK_1.png`, `CARD_ROLE_BACK.png`, `TOKEN_PLIERS.png`, `LOGO_TIME_BOMB.png`…) fill their slots as they are, but for two (below).

| File name (without extension) | Count | Placed in | Proportions | Longest side |
| --- | --- | --- | --- | --- |
| `sherlock-1` … `sherlock-5`, `moriarty-1` … `moriarty-3` (`card-<team>-<n>` also accepted) | 8 | `role-card-<team>-<n>` › `image` | 330:600 | 1400 |
| `wire-safe`, `wire-defusing` (`card-wire-defuse` also accepted), `wire-bomb` (`card-bomb` also accepted) | 3 | `wire-card-<key>` › `image` | 330:600 | 1400 |
| `role-card-back` (`card-role-back` also accepted) | 1 | `game` › `roleCardBack` | 330:600 | 1400 |
| `wire-card-back` | 1 | `game` › `wireCardBack` | 330:600 | 1400 |
| `wire-cutters` (`token-pliers` also accepted) | 1 | `game` › `wireCutters` | any | 1024 |
| `mat` (optional) | 1 | `game` › `mat` | any | 2400 |
| `logo` (`logo-time-bomb` also accepted) | 1 | `settings` › `logo` | any | 1024 |

Two of the owner's names fill no slot, on purpose: the rulebook shows the back of the wire cards as a brown card crossed by a green wire and the safe wire as the bomb's clock in grey (pp. 3 and 6), while the owner's `CARD_WIRE_BACK.png` is the clock in grey and `CARD_WIRE_SAFE.png` the green wire. The art step names the two files `wire-card-back` and `wire-safe` once the owner has said which is which. The round-counter tokens (`TOKEN_ROUND_1` to `TOKEN_ROUND_3`) have no slot: they are an option the rules spec leaves out.

### Odin slots (58)

One picture per card: the 54 cards are 54 different faces, one of each number in each colour. The files are the owner's (`_ASSETS/catalog/games/odin`): a face and the back are 338 by 676 (1:2, the cream margin of the printed card included), and the names the owner's files already have (`CARD_RED_3.png`, `CARD_BACK.png`, `LOGO_ODIN.png`, `FAVICON_ODIN.png`) fill their slots as they are. The logo comes as a PNG and an SVG of one name: put one of them in the folder, two files for one slot stop the run.

| File name (without extension) | Count | Placed in | Proportions | Longest side |
| --- | --- | --- | --- | --- |
| `card-<colour>-<1..9>`, colour in black, blue, green, orange, pink, red | 54 | `card-<colour>-<n>` › `image` | 338:676 | 1400 |
| `card-back` (`back` also accepted) | 1 | `game` › `cardBack` | 338:676 | 1400 |
| `mat` (optional) | 1 | `game` › `mat` | any | 2400 |
| `logo` (`logo-odin` also accepted) | 1 | `settings` › `logo` | any | 1024 |
| `favicon` (`favicon-odin` also accepted) | 1 | `settings` › `favicon` | 1:1 | 512 |

Not in this Studio: the box and the cover (the catalog entry's), the two landscapes of `backgrounds/` and the clouds and the raven of `decorations/`, which are the decor of the screens (the shared Visual page, `interface`, set in the gamemaster) or a field the board adds to `game` when it uses one, and the cards of the expansions (Thor's Hammer, Grumpy Goat), which the base game does not have.

### dnup slots (44)

One picture per different card, not per card of the box: the 40 cards are 36 different cards, and both copies of 2/4, 2/5, 1/6 and 1/7 share their face. The files are the owner's (`~/Companies/PBGO/_ASSETS/catalog/games/dnup/`), SVGs that hold a picture of 192 by 296, and their names fill the slots as they are: `CARD_3_4_D4.svg` is `card-3-4-d4`, `ICON_ACTION_A.svg` is `action-play`.

| File name (without extension) | Count | Placed in | Proportions | Longest side |
| --- | --- | --- | --- | --- |
| `card-<key>`, key in the 36 of the card sheet (`card-2-4`, `card-3-4-d4`, `card-1-5-star` … `card-3-10-d5`; the owner's `CARD_2_4` …) | 36 | `card-<key>` › `image` | 192:296 | 1400 |
| `card-back` (`back` also accepted) | 1 | `game` › `cardBack` | 192:296 | 1400 |
| `mat` (optional) | 1 | `game` › `mat` | any | 2400 |
| `action-play`, `action-add`, `action-take`, `action-rotate` (`action-a` … `action-d` and the owner's `icon-action-a` … `icon-action-d` also accepted) | 4 | `game` › `actionPlay`, `actionAdd`, `actionTake`, `actionRotate` | 152:65 | 512 |
| `logo` (`logo-dnup`, `logo-dnup-1080` also accepted) | 1 | `settings` › `logo` | any | 1024 |
| `favicon` (`icon`, `icon-01` also accepted) | 1 | `settings` › `favicon` | 1:1 | 512 |

The faces print both values of a card, its setup symbol and its star, so the board draws none of them and turns a face 180° when its bottom value is the active one. Not in this Studio: the box, the cover and the backgrounds (the catalog entry's pictures), the card sheet `visuals/DN_cards.webp` and the icon sheet `visuals/dn_icons.png`; the Player Aid cards and the letter tokens have no picture in the owner's folders.

### Trio slots (16)

One picture per number, not per card of the box: the 36 cards are 12 numbers, and the three copies of a number share their face. The files are the owner's (`~/Companies/PBGO/_ASSETS/catalog/games/trio/`, the publisher's press kit): a face and the back are 378 by 591, the black border of the printed card included, and the names the owner's files already have fill their slots as they are. The press kit names the faces one number in three and starts each name with a space: ` cartes_TOP_trio_1.png` is the 1, `_4` the 2, `_7` the 3 … `_34` the 12 (the face of the number n is `_<3n − 2>`, as each face shows); the same names without the space are accepted too.

| File name (without extension) | Count | Placed in | Proportions | Longest side |
| --- | --- | --- | --- | --- |
| `card-<1..12>` (the owner's ` cartes_TOP_trio_1` … ` cartes_TOP_trio_34`, one in three, also accepted) | 12 | `card-<n>` › `image` | 378:591 | 1400 |
| `card-back` (`back`, `cartes-verso` also accepted) | 1 | `game` › `cardBack` | 378:591 | 1400 |
| `mat` (optional) | 1 | `game` › `mat` | any | 2400 |
| `logo` (`logo-trio-white` also accepted) | 1 | `settings` › `logo` | any | 1024 |
| `favicon` (`favicon-trio` also accepted) | 1 | `settings` › `favicon` | 1:1 | 512 |

The logo is the white one, `LOGO_TRIO_WHITE.png`: the start screen of a table is black and shows the logo as it is, as the box prints the white wordmark on black, so the black `LOGO_TRIO.png` fills no slot. The favicon is the avocado of `FAVICON_TRIO.png` (512 px); `FAVICON.png` is the same picture at 1024 px and fills the same slot, so only one of the two goes in the art folder (two files for one slot stop the run). The faces print the number, its colour and the numbers it is connected to, so the board draws none of them. Not in this Studio: the box, the cover and the backgrounds (the catalog entry's pictures, and the decor of the screens, the shared Visual page), the square pictures of `Cartes PNG arrondies` (a card on a white square, for social networks), the age, players and time picto, the press visuals and the photos.

### Skull King slots (80)

One picture per face of the Studio, not per card of the box: the 74 cards of the base game and of the advanced rules are 69 faces (the five Escapes share one, and so do the two Loot cards). The files are the owner's (`~/Companies/PBGO/_ASSETS/catalog/games/skull-king/`): a face, the back of the deck and the two faces of the bid cards are 500 by 700 (5:7), and the back of the bid cards reads crosswise, 700 by 500, as it is laid across a face to show a bid (p. 6). The names the owner's files already have fill their slots as they are: `CARD_PARROT_07.png` is `suited-card-parrot-7`, `CARD_PIRATE_ROSIE.png` is `special-card-pirate-rosie`, `CARD_BID_00_04.png` is `bid-card-0-4`, `PICTOGRAM_JOLLY_ROGER.png` is `pictogram-jolly-roger`.

| File name (without extension) | Count | Placed in | Proportions | Longest side |
| --- | --- | --- | --- | --- |
| `pictogram-<suit>`, suit in parrot, map, chest, jolly-roger (the owner's `PICTOGRAM_PARROT` …) | 4 | `suit-<suit>` › `pictogram` | any | 512 |
| `suited-card-<suit>-<1..14>` (the owner's `CARD_PARROT_01` … `CARD_JOLLY_ROGER_14`, and `card-<suit>-<n>`, also accepted) | 56 | `suited-card-<suit>-<n>` › `image` | 5:7 | 1400 |
| `special-card-<key>`, key in pirate-rosie, pirate-bendt, pirate-rascal, pirate-juanita, pirate-harry, tigress, skull-king, mermaid-alyra, mermaid-sirena, escape (the owner's `CARD_<KEY>` also accepted) | 10 | `special-card-<key>` › `image` | 5:7 | 1400 |
| `advanced-card-<key>`, key in loot, kraken, white-whale (the owner's `CARD_LOOT`, `CARD_KRAKEN`, `CARD_WHITE_WHALE` also accepted) | 3 | `advanced-card-<key>` › `image` | 5:7 | 1400 |
| `card-back` (`back` also accepted) | 1 | `game` › `cardBack` | 5:7 | 1400 |
| `bid-card-0-4`, `bid-card-5-9` (the owner's `CARD_BID_00_04`, `CARD_BID_05_09` also accepted) | 2 | `game` › `bidCardLow`, `bidCardHigh` | 5:7 | 1400 |
| `bid-card-back` (the owner's `CARD_BID_BACK` also accepted) | 1 | `game` › `bidCardBack` | 7:5 | 1400 |
| `mat` (optional) | 1 | `game` › `mat` | any | 2400 |
| `logo` (`logo-skull-king` also accepted) | 1 | `settings` › `logo` | any | 1024 |
| `favicon` (`favicon-skull-king` also accepted) | 1 | `settings` › `favicon` | 1:1 | 512 |

A suited face prints its number in its corners in the colour of its suit (and a 14 its bonus), a special or an advanced face the badge of its role, and a character its name on a banner, so the board draws none of them. The slots of the three advanced cards are there for the day the advanced rules come: the engine does not read them for now. The logo is the gold lettering of `brand/LOGO_SKULL_KING.png` on a transparent ground, which the black start screen of a table shows as it is; the favicon is the crowned skull on its compass, `brand/FAVICON_SKULL_KING.png`. Not in this Studio yet, for the board to add a field for a picture it draws: the badges of the corners of the 70 faces and the pictograms of the characters (`pictograms/PICTOGRAM_BADGE_*`, `PICTOGRAM_PIRATE` …), the bids 0 to 10 and 20, the first player and the three gems (`pictograms/`), the decorations and the three backgrounds (the leather, the parchment, the banner); nor the box, the cover and the background of the brand (the catalog entry's pictures), the visuals of the press, or the Expansion Pack of `_EXPANSIONS/`, which the catalog does not list.

### The Crew: The Quest for Planet Nine slots (101)

One picture per card, per task token and per side of a token whose side tells something: the 40 playing cards are 40 faces (36 color cards and 4 rocket cards), the 36 task cards 36 faces and the 10 task tokens 10 pictures. The owner's material has no file of a card, a token or a pictogram yet (`~/Companies/PBGO/_ASSETS/catalog/games/the-crew/` holds the publisher's press kit: the box, its back and its contents), so the slots answer to their own names and check no proportions until those files come (`game-assets`). The logo and the favicon are the pictures of the platform's entry (`~/Companies/PBGO/assets/the-crew/the-crew-the-quest-for-planet-nine/platform/`), which fill their slots under their own names.

| File name (without extension) | Count | Placed in | Proportions | Longest side |
| --- | --- | --- | --- | --- |
| `pictogram-<color>`, color in pink, blue, green, yellow | 4 | `color-<color>` › `pictogram` | any | 512 |
| `color-card-<color>-<1..9>` | 36 | `color-card-<color>-<n>` › `image` | any | 1400 |
| `rocket-card-<1..4>` | 4 | `rocket-card-<n>` › `image` | any | 1400 |
| `task-card-<color>-<1..9>` | 36 | `task-card-<color>-<n>` › `image` | any | 1400 |
| `task-token-<key>`, key in number-1 … number-5, omega, arrow-1 … arrow-4 | 10 | `task-token-<key>` › `image` | any | 512 |
| `mat` (optional) | 1 | `game` › `mat` | any | 2400 |
| `card-back` (`back` also accepted) | 1 | `game` › `cardBack` | any | 1400 |
| `task-card-back` | 1 | `game` › `taskCardBack` | any | 1400 |
| `reminder-card` | 1 | `game` › `reminderCard` | any | 1400 |
| `radio-token-green`, `radio-token-red` | 2 | `game` › `radioTokenGreen`, `radioTokenRed` | any | 512 |
| `distress-token-active`, `distress-token-inactive` | 2 | `game` › `distressTokenActive`, `distressTokenInactive` | any | 512 |
| `commander-token` | 1 | `game` › `commanderToken` | any | 512 |
| `logo` (`game-the-crew-the-quest-for-planet-nine-logo` also accepted) | 1 | `settings` › `logo` | any | 1024 |
| `favicon` (`game-the-crew-the-quest-for-planet-nine-icon` also accepted) | 1 | `settings` › `favicon` | 1:1 | 512 |

A color card prints its value and the symbol of its color, and a task card is a small version of it (p. 8), so the board draws neither. The logo is the white lettering of the rulebook's cover, extracted unchanged as an SVG for the platform's entry, which the dark start screen of a table shows as it is; the favicon is the owner's square icon of the entry, an astronaut's helmet (512 px). Not in this Studio: the cover, the background and the box of the entry (the catalog's pictures), the press kit's pictures, and the logbook, whose 50 missions are the engine's.

## What Hanabi gets

51 documents. Ids are plain published ids; the writer adds `drafts.`. The base game of the rules spec is the five colours and their 25 faces (50 cards); the multicolor and black colours, their 10 faces, the 6 bonus tiles and the Divine rating are the expansions of Hanabi Grands Feux, kept and marked with their box, and not read by the engine for now (GAM-105).

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `suit-<key>` | `suit` | 7 | Name in four languages, the box it comes from (`extension`: base, avalanche, blackPowder; read-only) and the hex code of the numbers printed on the owner's cards (none for multicolor, whose numbers are a gradient). Its pictures, the firework burst and the pictogram, come with the art |
| `card-<suit>-<rank>` | `card` | 35 | Colour, value, quantity. One document per colour and value: 70 cards in all, 50 for the base game, 60 / 70 with the card expansions (the black ones counted the other way round: three 5s, one 1) |
| `bonus-tile-<n>` | `bonusTile` | 6 | Key and name in four languages (5 Flamboyants); no effect text |
| `game` | `game` | 1 | Empty: pictures and 3D models only, in three tabs (Board, Card backs, Tokens), which come with the art |
| `texts` | `texts` | 1 | The Score ratings tab: the seven ratings, lowest first, each with its rating and its sentence in four languages (the points are the engine's; the titles of the form say them) |
| `settings` | `settings` | 1 | Credits (author, publisher, link to the publisher) and the links to the publisher's rulebook PDFs of the base game: French (the 2019 booklet of the rules spec) and English. Spanish and German have none, the toolbar's Rules button then opens the English one |

Three of them are singletons, addressed in the Studio by the name of their type: `game`, `texts`, `settings`. There is no `rules` document, see Rules.

## What Exploding Kittens gets

16 documents, for the Original Edition only.

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `<category>-card-<key>` (`action-card-attack`) | `kittenCard` (1), `defuseCard` (1), `actionCard` (5), `nopeCard` (1), `catCard` (5) | 13 | One per kind of card, in the document type of its category: the kinds of the engine (`kitten`, `defuse`, `action`, `nope`, `cat`), each a list of its own in the Studio. Keyed like the engine's catalogue (kebab-case: `exploding-kitten`; `defuse`; `attack`, `skip`, `favor`, `shuffle`, `see-the-future`; `nope`; `tacocat`, `cattermelon`, `hairy-potato-cat`, `beard-cat`, `rainbow-ralphing-cat`). Its place in the category (`order`, read only, from 0), its name in four languages (no effect text: what a card does is the engine's and the publisher's rules), and one `illustrations` entry per printed illustration (41 in all), the last field, that the art fills |
| `edition-original` | `edition` | 1 | The Original Edition, 56 cards: each line is a card type and its copies (4 Exploding Kitten, 6 Defuse, 4 Attack, 4 Skip, 4 Favor, 4 Shuffle, 5 See the Future, 5 Nope, 4 of each of the five cats). Name in four languages |
| `game` | `game` | 1 | Empty: the card back, the box and the mat come with the art |
| `settings` | `settings` | 1 | Credits (Elan Lee, Matthew Inman and Shane Small; publisher Exploding Kittens Inc. with its link) and the link to the publisher's English rulebook. French, Spanish and German have none, the toolbar's Rules button then opens the English one. No illustrator line until the art arrives |

Two of them are singletons: `game`, `settings`.

### Editions that are not in the seed

The seed holds the Original Edition only. Each of the others would be one more `edition` document (and the card types it adds, each in the category of its kind), written the same way. Their rulebooks, for when that work starts:

| Edition | Cards | Differs from the Original | Rulebook |
| --- | --- | --- | --- |
| NSFW | 56 | Same cards, adult art; cats Bikini Cat, Cat's Schrödinger, Momma Cat, Shy Bladder Cat, Zombie Cat | `https://cdn.shopify.com/s/files/1/0345/9180/1483/files/EKG-NSFW_Instructions_20OCT23.pdf` |
| Cat Burglar | 56 | Same cards and cats, other art | `https://ek-instructions.s3.amazonaws.com/cat-burglar/EKCB_instructions_17SEP21_r11.pdf` |
| Party Pack | 120 | Up to 10 players; adds Alter the Future, Draw From the Bottom, Feral Cat, Targeted Attack | `https://dumekj556jp75.cloudfront.net/ek-party-pack/EK_Party_Pack-Rules_wAttack.pdf` |
| Recipes for Disaster | 121 | Deck-building recipes; also holds cards of the three expansions | `https://dumekj556jp75.cloudfront.net/recipes-for-disaster/RFD_instructions.pdf` |
| Good vs. Evil | 55 | Godcat and Devilcat on a playmat, Armageddon; cats Horse, Knight, Mercat, Troll | `https://cdn.shopify.com/s/files/1/0345/9180/1483/files/EK-GVE-6_Instructions_09NOV2022_R2.pdf` |
| Zombie Kittens | 61 | Zombie Kittens instead of Defuses; dead players can come back and act | `https://ek-instructions.s3.amazonaws.com/ek-zombie-kittens/zombie-kittens-rules.pdf` |
| 2-Player | 32 | 1 Exploding Kitten, 3 Defuse, three cats | `https://dumekj556jp75.cloudfront.net/ek-2player/ek2p-English.pdf` |
| Imploding Kittens (expansion) | 20 | Up to 6 players; Imploding Kitten, Reverse, Alter the Future | `https://dumekj556jp75.cloudfront.net/imploding-kittens/imploding-english.pdf` (image-only PDF) |
| Streaking Kittens (expansion) | 15 | Streaking Kitten, Catomic Bomb, Curse of the Cat Butt | `https://ek-instructions.s3.amazonaws.com/streaking-kittens/streaking-kittens-rules.pdf` |
| Barking Kittens (expansion) | 20 | Barking Kitten, Bury, Personal Attack | `https://dumekj556jp75.cloudfront.net/barking-kittens/barking-kittens-rules.pdf` (image-only PDF) |

## What Flip 7 gets

24 documents.

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `number-card-<n>` | `numberCard` | 13 | One per figure, `number-card-0` … `number-card-12`, listed under the figure itself as its key (`0` … `12`; the engine calls the card `number-<n>`). The fields, in the order of the Studio form: the English game key (a dropdown), its place in the category (`order`, which the Studio sorts on), its copies (as many as the figure, one for the 0) and, last, the visual, which the art fills. A card has no name: the figure printed on it is its key, so there is nothing to translate and the Studio lists it under that figure. A card holds no effect text: what it does is the engine's, and the rules are the publisher's PDFs |
| `action-card-<key>` | `actionCard` | 3 | `freeze`, `flip-three`, `second-chance`, the keys of the engine's catalogue, in the order of the deck, with three copies each. The same fields, plus a name in four languages (the action cards are named by words): the seed gives them their English titles in every language, for the owner to translate in the Studio |
| `modifier-card-<key>` | `modifierCard` | 6 | `plus-2`, `plus-4`, `plus-6`, `plus-8`, `plus-10`, `times-2`, the keys of the engine's catalogue, with one copy each. The same fields as the number cards: no name, the sign printed on the card is its key |
| `game` | `game` | 1 | Empty: the card back, the box and the mat come with the art |
| `settings` | `settings` | 1 | Credits (Eric Olsen; publisher The OP Games with its link). No rulebook link: the booklet has no address of its own to link, one can be set in the Studio |

The 22 cards come in three categories, the engine's kinds (79 number cards, 9 action cards and 6 modifiers in the box, 94 in all), and each category is a document type of its own, so the Studio lists them apart (Number cards, Action cards, Modifier cards) and an editor looks for a 7 among the 13 numbers. A card has no `kind` field: its category says it. Two of the documents are singletons: `game` and `settings`. There is no `rules` document: the rules are links to PDFs, set in `settings`.

## What Flip 7: With a Vengeance gets

30 documents, Flip 7's model with one more list (GAM-77).

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `number-card-<n>` | `numberCard` | 13 | One per figure, `number-card-1` … `number-card-13`, listed under the figure itself as its key (`1` … `13`; the engine calls the card `number-<n>`). The fields, in the order of the Studio form: the English game key (a dropdown), its place in the category (`order`, read-only, which the Studio sorts on), its quantity (as many as the figure, but six 7s and twelve 13s: the Unlucky 7 and the Lucky 13 are the seventh 7 and the thirteenth 13) and, last, the visual. No name: the figure printed on it is its key |
| `special-card-<key>` | `specialCard` | 3 | `zero`, `unlucky-7`, `lucky-13`, one each: the Special Number cards, the only number cards named by words, so a list of their own. The same fields, plus a name: English from the English booklet (The Zero, Unlucky 7, Lucky 13), French from the French booklet (Le Zéro, 7 Porte-malheur, 13 Porte-bonheur), Spanish and German empty |
| `action-card-<key>` | `actionCard` | 5 | `just-one-more`, `flip-four`, `swap`, `steal`, `discard`, two each, with their names as the faces print them (Just One More, Flip Four, Swap, Steal, Discard; Juste une dernière, Quatre à la suite, Échange, Vol, Défausse), Spanish and German empty |
| `modifier-card-<key>` | `modifierCard` | 6 | `minus-2` … `minus-10`, `divide-2`, one each. No name: the figure printed on the card (−4, ÷2) is its key |
| `game` | `game` | 1 | Empty: the card back, the BUST! sticker and the +15 badge, the box and the mat come with the art, in Flip 7's three tabs (Board, Card backs, Box) |
| `settings` | `settings` | 1 | The catalog's description word for word in the four languages, the credits (Eric Olsen and Alyssa Swatek, each language with its own "and"), the publisher of the English edition (The Op Games, https://theop.games/). The draft that `pnpm game-rules` made, which holds the two rulebooks, only gets its gaps filled |
| `texts` | `texts` | 1 | The Board tab: Flip 7's words of the board that this game keeps (its six of the Freeze, the Flip Three and the Second Chance left out, and its Deal since the board's step, GAM-80: the next round is dealt by itself), three of them worded again at the owner's request (`eventStay`, which banked nothing, and the French `busted` and `eventBust`, "sauter" as this game's French booklet says), then the words of this game's own cards: 36 in all. The words of the engine (`engineTexts`: the option and the four lines of the score, Flip 7's word for word) and the messages of the two own codes (`errorMessages`: `CANNOT_STAY` and `MUST_HIT`). The victory phrases (go-live, GAM-81): five in each of the four languages, in the shape of Flip 7's, with `{pseudo}` and `{points}`, on the cards a player plays on the others, English and French naming them as their booklets do, Spanish and German with the board's verbs and no card name; the Spanish and the German are for the owner to read |

The keys are the contract the engine takes on (append only, never rename), as Flip 7's are. The 16 gaps (the Spanish and the German of the eight names) are listed by `schema.test.ts`, and the board reads the English meanwhile.

## What Love Letter gets

12 documents, for the 2025 edition (Z-Man Games, 21 character cards).

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `character-<key>` | `character` | 10 | One per character, `character-spy` … `character-princess`, in the order of the values. The fields, in the order of the Studio form: the English game key (a dropdown of the ten keys, which the engine reads as they are), its printed value (0 to 9, read-only, which sorts the list), its name and its card text (French and English; Spanish and German empty), its quantity (2 Spies, 6 Guards, 2 each of the Priest, the Baron, the Handmaid, the Prince and the Chancellor, 1 each of the King, the Countess and the Princess: 21 cards) and, last, its visual, which the art fills. No Effect or Rule field: what a card does is the engine's. The card text is the one exception, a text to display on the card's plate, since the faces are blank plates |
| `game` | `game` | 1 | Empty: pictures only, in three tabs (Board: the optional mat; Card backs: the back; Favor token: its 3D model file) |
| `settings` | `settings` | 1 | Credits: a game by Seiji Kanai, publisher Z-Man Games with its link. No illustrator line (`settings` has no field for one; the booklet names Andrew Bosley for the character art) and no description (the catalog's is English only). The draft that `pnpm game-rules` made, which holds the English rulebook, only gets its gaps filled |

Two of them are singletons: `game` and `settings`. There is no category and no `rules` document: nothing on the table groups the ten characters, and the rules are the publisher's PDF. Nothing is added to `texts` or `audio`: the words of the options and the scores come after the engine, the words of the board with the board and the victory phrases at go-live, each a later pass of the skill `game-sanity-create`.

## What TimeBomb gets

16 documents, for IELLO's French edition of 2016 (8 role cards, 40 wire cards).

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `team-<key>` | `team` | 2 | `team-sherlock`, `team-moriarty`: the category of the role cards, listed first in the Studio. The English game key and the name (French and English; Spanish and German empty) |
| `role-card-<team>-<n>` | `roleCard` | 8 | One per face, one card each: `role-card-sherlock-1` … `-5`, `role-card-moriarty-1` … `-3`. The fields, in the order of the Studio form: the team (a dropdown of the team keys), the face (1 to 5, the number of the owner's file) and, last, the visual, which the art fills. No name (the rulebook names none of the characters, and the team carries the name) and no quantity |
| `wire-card-<key>` | `wireCard` | 3 | `wire-card-safe`, `wire-card-defusing`, `wire-card-bomb`, in the order of the rulebook. The English game key, the name (French and English), the copies in the box (31, 8 and 1: the 40 wire cards, all of them dealt at eight players) and, last, the visual. No Effect or Rule field: what a wire does when it is cut is the engine's |
| `game` | `game` | 1 | Empty: pictures only, in three tabs (Board: the optional mat; Card backs: the back of the role cards and the back of the wire cards; Tokens: the wire cutters token) |
| `settings` | `settings` | 1 | The title and the description of the game's entry in the platform's catalog (`game-time-bomb`: "TimeBomb", and its description word for word in its four languages), then the credits: a game by Yusuke Sato, publisher IELLO with the link the platform's catalog gives it (the booklet prints the address of 2016). No illustrator line (`settings` has no field for one; the booklet names Biboun). A draft that `pnpm game-rules` made, which holds the rulebooks (French, and IELLO's English one since go-live), only gets its gaps filled |
| `texts` | `texts` | 1 | The 16 words of the board, the fields of its Board tab (English and French), and the victory phrases (three in English and three in French, each ending with `{pseudo}` and naming no points: the board announces the end in its own words, and the Launch list of the gamemaster asks for them) |

Three of them are singletons: `game`, `settings` and `texts`. There is no `rules` document: the rules are the publisher's PDF. A role card picks its team by key, never by reference (see Known limits). The words of the board came with the board (GAM-91), the title, the description and the victory phrases with go-live (GAM-92). Nothing is added to `audio`: the game has no sound.

## What Odin gets

63 documents, for the base game (Helvetiq, 54 cards: `docs/games/odin/rules.md`).

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `color-<key>` | `color` | 6 | The colours, the category of the cards, listed first in the Studio (Colors): `black`, `blue`, `green`, `orange`, `pink`, `red`, the words of the owner's card files (the rulebook names no colour). The English game key (a dropdown) and the name: English from the card files, French a draft the content agent chose (Noir, Bleu, Vert, Orange, Rose, Rouge), for the owner to read; Spanish and German empty |
| `card-<colour>-<n>` | `card` | 54 | One per card, `card-black-1` … `card-red-9`, the names of the owner's files. The fields, in the order of the Studio form: its number (1 to 9), its colour (a dropdown of the six keys) and, last, its visual, which the art fills. No name (a card is named by its number and its colour), no quantity (every card is the only one of its kind), no Effect or Rule field. The Viking each number shows has no effect on play and no field |
| `game` | `game` | 1 | Empty: pictures only, in two tabs (Board: the optional mat, which the box has none of; Card backs: the back) |
| `settings` | `settings` | 1 | The title and the description, written at go-live (GAM-114): the title is the catalog's name of the game (Odin), and the description, in `descriptionI18n`, the one of its entry in the platform's catalog (`game-odin`, which the owner validated), word for word in its four languages, each over the 80 characters of the Launch list; the single-language `description` stays empty. Credits: a game by Gary Kim, Hope S. Hwang and Yohan Goh (English and French as each rulebook writes them; Spanish and German empty, the page reads the English), publisher Helvetiq with the website the rulebook prints. No illustrator line (`settings` has no field for one; the rulebooks name Crocotame). The draft that `pnpm game-rules` made, which holds the English and French rulebooks, only gets its gaps filled |
| `texts` | `texts` | 1 | The words of the engine (GAM-110): the two lines of the score that `scoreLines` of the engine lists, `score.hands` (Hands played, Manches jouées) and `score.ended` (Hands finished first, Manches terminées en premier), English with the English rulebook's word (a hand) and French with the French one's (une manche), written for the owner to read; Spanish and German empty. The messages of the game's own error codes (GAM-113): the five refusals of a play that `ERROR_CODES` of the binding lists (`LEAD_ONE_CARD`, `CANNOT_PASS`, `WRONG_COUNT`, `NOT_A_SET`, `TOO_LOW`), English and French in each rulebook's words. The words of the board (GAM-113): the fields of its Board tab (the Studio's `texts` replaces the shared one with that tab), one `localeString` each, English and French, Spanish and German empty, which `board-words.test.ts` holds equal to `WORD_FIELDS` of the binding and to what the board reads. The victory phrase (GAM-113): one in English and one in French, the fewest points win (rulebook, p. 1), with `{pseudo}` and `{points}`; Spanish and German empty, the English shown. `content/parity/engine.test.ts` holds them equal to what `engineTextKeys` asks of the engine and to `ERROR_CODES`, and the Studio's and the seed's colours, numbers and cards equal to the engine's catalogue |

Three of them are singletons: `game`, `settings` and `texts`. A card picks its colour from a dropdown of the English keys, never by reference (`schemaTypes/constants.ts`, as Hanabi's card picks its suit). There is no `rules` document: the rules are the publisher's PDFs. `texts` holds the engine's words, the messages of the game's own error codes, the words of the board and the victory phrase, and nothing is added to `audio`.

## What dnup gets

39 documents, for the 2026 edition (Asmodee, 40 cards, GAM-125; `texts` with the engine, GAM-129, and its Board tab with the board, GAM-132).

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `card-<key>` | `card` | 36 | One per different card, `card-2-4` … `card-3-10-d5`, in the order of the owner's card sheet (the rules spec, Components). The fields, in the order of the Studio form: the English game key (a dropdown of the 36 keys, listed as the sheet draws the card: `3/4 · 4 dots`, `1/5 ★`), its place in the sheet (`order`, read-only, which sorts the list), its copies (2 for 2/4, 2/5, 1/6 and 1/7, 1 for the others: 40 cards) and, last, its visual, which the art fills. The key is the card: its two values as the sheet draws them, the top one first, then `d2`, `d4` or `d5` for the setup symbol of 2, 4 or 5 dots, or `star` (`3-4-d4`, `1-5-star`). A card has no name (it is named by its values) and no field for what its key says |
| `game` | `game` | 1 | Empty: pictures only, in three tabs (Board: the optional mat; Card backs: the back; Actions: the pictograms of the four actions of a turn, A to D) |
| `settings` | `settings` | 1 | Credits: a game by Kei Kajino, publisher Asmodee with its link, as the four rulebooks print them. No illustrator line (`settings` has no field for one; the rulebooks name Gilles-Romain Fonteny). The title and the description (go-live, GAM-135): the name of the game's entry in the platform's catalog, dnup, and its description, the English word for word as the catalog holds it and the French translated in the French rulebook's words, for the owner to read; Spanish and German empty, the English shown. The draft that `pnpm game-rules` made, which holds the four rulebooks, only gets its gaps filled |
| `texts` | `texts` | 1 | The words the engine names by key, its two score lines (`score.tokens`, `score.rounds`), the messages of the game's four own error codes (`MIXED_VALUES`, `SET_TOO_LOW`, `VALUE_MISMATCH`, `ADD_TOO_LOW`) and, in the Board tab, the 28 words of the board (`WORD_FIELDS` of `src/lib/words.ts`: the four actions as the rulebook sets them in bold, Play, Add 1 card, Take, Rotate, the pad that deals, the round, what wins, the Play Areas, the goal, what to do on a turn, the names a screen reader says and the sentences of the history), in English, French, Spanish and German, each from the rulebook of its language: the names of the letter tokens in the lists of contents, the sentences that state the rules broken, and each word of the board with the page it comes from and whether it is the rulebook's own words or put together from them, for the owner to read (`BOARD_WORDS` of `content/data/texts.ts`) |

Three of them are singletons: `game`, `settings` and `texts`. There is no category (the setup symbols are not named on the table) and no `rules` document, no list for the Player Aid cards and the letter tokens (alike, and with no picture of their own) and nothing in `audio`. `texts` also holds the victory phrases (go-live, GAM-135): three in English and three in French, in the tone of the rulebooks, each ending with `{pseudo}` (the announcement shows the words before it, and the board writes the winner's letter tokens or rounds under them), written for the owner to read; Spanish and German empty, the English shown. `content/data/board-words.test.ts` and `apps/studio/board-words.test.ts` keep the seed's words of the board, the Studio's Board tab and `WORD_FIELDS` equal, and every word the board reads written in the four languages; `parity/history.test.ts` reads the history in the seed's English.

## What Trio gets

15 documents, for Cocktail Games' 2023 edition (36 cards, GAM-130, `texts` with the binding and the board, GAM-134, and the title and the victory phrases with go-live, GAM-136; `docs/games/trio/rules.md`).

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `card-<n>` | `card` | 12 | One per number, `card-1` … `card-12`. The fields, in the order of the Studio form: its number (a dropdown of 1 to 12, which sorts the list), its copies (`quantity`: 3 for every number, a trio, so 36 cards) and, last, its visual, which the art fills. A card is named by its number: no name, so nothing to translate, and no key, the number being its identity. No colour and no connected numbers: the face prints both, and what they do is the engine's. No Effect or Rule field |
| `game` | `game` | 1 | Empty: pictures only, in two tabs (Board: the optional mat, which the box has none of; Card backs: the back the 36 cards share) |
| `settings` | `settings` | 1 | The title, the name of the game's entry in the platform's catalog (Trio, go-live), the catalog's description word for word in the four languages (the English and the French with the straight apostrophe the catalog has), the credits (Kaya Miyano, the author the three rulebooks name, the same in every language) and the publisher of the edition, Cocktail Games, with the address the platform's catalog gives it (the rulebooks print none). No illustrator line (`settings` has no field for one; the rulebooks name Laura Michaud). The draft that `pnpm game-rules` made, which holds the English, French and German rulebooks, only gets its gaps filled |
| `texts` | `texts` | 1 | The words of the engine (`option.spicy.label` and `option.spicy.help`, the mode of the table; `score.trio`, the line of a trio won, with its `{number}`), the messages of the game's own three refusals (`EMPTY_PLACE`, `FACE_UP`, `EMPTY_HAND`, keyed by their code as the Copy page keys them) and the 25 words of the Board tab (`WORD_FIELDS` of `src/lib/words.ts`: the start, the mode and its goal, the prompts, the words over the two ends of a hand, what a screen reader says of a card, the history, the goals), in the four languages: the English, French and German leaflets' words, and PBGO's own Spanish. The victory phrases (go-live, GAM-136): three in each of the four languages, each ending with `{pseudo}` and naming no points, which the Launch list of the gamemaster asks for; the board announces the goal reached and reads none of them |

Three of them are singletons: `game`, `settings` and `texts`. There is no category (each colour belongs to one number) and no `rules` document, and nothing in `audio`. `content/data/board-words.test.ts` and `apps/studio/board-words.test.ts` keep the seed's words of the board, the Studio's Board tab and `WORD_FIELDS` equal, and every word the board reads written in the four languages; `parity/engine.test.ts` keeps the words of the engine and the messages of the refusals equal to what the engine asks and throws.

## What Skull King gets

76 documents, for Grandpa Beck's Games' English edition (the 2024 print of the booklet: the base game of `docs/games/skull-king/rules.md`, 70 cards, with the four advanced cards of the box kept and marked; GAM-143), the 76th the `texts` of the engine (GAM-145) and of the board (GAM-146).

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `suit-<key>` | `suit` | 4 | The suits of the suited cards, the category listed first in the Studio (Suits): `parrot`, `map`, `chest`, `jolly-roger`, the words of the owner's file names, in the order of the booklet's contents (p. 3). The English game key (a dropdown), the name and, last, the pictogram, which the art fills. Which suit is trump is the engine's |
| `suited-card-<suit>-<n>` | `suitedCard` | 56 | One per card, `suited-card-parrot-1` … `suited-card-jolly-roger-14`. The fields, in the order of the Studio form: its number (a dropdown of 1 to 14), its suit (a dropdown of the four keys) and, last, its visual. No name (a card is named by its number and its suit), no quantity (every card is the only one of its kind) and no field for the bonus of a 14, which the face prints and the engine counts |
| `special-card-<key>` | `specialCard` | 10 | One per face of the special cards (p. 3), `special-card-pirate-rosie` … `special-card-escape`: the five Pirates, the Tigress, the Skull King, the two Mermaids and the Escape. The English game key (a dropdown, the owner's file name without its `CARD_`), the name, the copies (`quantity`: 1, and 5 for the Escape, so the 14 special cards) and, last, the visual. No Effect or Rule field: what a card beats, the Tigress's choice and the bonus points are the engine's |
| `advanced-card-<key>` | `advancedCard` | 3 | The advanced cards of the optional rules (pp. 16–17), a list of their own in the Studio, "Advanced cards (optional rules)": `loot` (2 copies), `kraken`, `white-whale`. The same fields as a special card. They are taken out of the deck at setup (p. 5) and the rules spec leaves them out: kept for the owner's art and the day the advanced rules come, and not read by the engine for now |
| `game` | `game` | 1 | Empty: pictures only, in three tabs (Board: the optional mat, which the box has none of; Card backs: the back the 70 cards of the deck share; Bid cards: the faces of the bid reminder cards, 0–4 and 5–9, and their back) |
| `settings` | `settings` | 1 | The catalog's description word for word in the four languages, the credits (the three designers as the booklet lists them, "Brent Beck, Tauni Beck, Jeff Beck", p. 20, the same in every language) and the publisher of the edition, Grandpa Beck’s Games, with the address the platform's catalog gives it. No illustrator line (`settings` has no field for one; the booklet names Apryl Stott). The draft that `pnpm game-rules` made, which holds the English rulebook, only gets its gaps filled |
| `texts` | `texts` | 1 | The shared Copy document with a Board tab of the game's own (`apps/studio/schemaTypes/texts.ts`): the three words of the engine (`score.bids`, `score.bonus`, `score.made`), the message of `MUST_FOLLOW_SUIT` (the booklet's sentence, p. 7), the victory phrase (the highest score wins, p. 11) and the 31 words of the board (`BOARD_WORDS` of `content/data/texts.ts`, the names of `WORD_FIELDS` of `src/lib/words.ts`: the announcements, the prompts of the ticker, the bid and the points of a round on a plate, the buttons of the Tigress, the spoken names, Graybeard's ghost and the sentences of the history), English from the booklet and a French draft for the owner to read, Spanish and German empty |

Three of them are singletons: `game`, `settings` and `texts`. A suited card picks its suit from a dropdown of the English keys, never by reference (`schemaTypes/constants.ts`, as Hanabi's card picks its suit). There is no list for the player aid cards and the blank cards (no picture in the owner's folders, and no part in the game) and no `rules` document. Nothing is added to `audio`. The words of the engine came with the engine (GAM-145), the words of the board and the victory phrase with the board (GAM-146); `board-words.test.ts` of the seed and of the Studio keeps the three lists of the words of the board equal (the Studio's Board tab, `WORD_FIELDS` and the seed) and every word read by the board written in English.

## What The Crew: The Quest for Planet Nine gets

92 documents, for the English edition (the rules side of the 2019 KOSMOS booklet, `docs/games/the-crew-the-quest-for-planet-nine/rules.md`; GAM-42).

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `color-<key>` | `color` | 4 | The four colors of the color cards and the task cards, the category listed first in the Studio (Colors): `pink`, `blue`, `green`, `yellow`, in the order of the rulebook (p. 3). The English game key (a dropdown), the name and, last, the pictogram, the symbol each color has on its cards (p. 3), which the art fills. The rocket cards are not a color, and which suit is trump is the engine's |
| `color-card-<color>-<n>` | `colorCard` | 36 | One per card, `color-card-pink-1` … `color-card-yellow-9`. The fields, in the order of the Studio form: its value (a dropdown of 1 to 9), its color (a dropdown of the four keys) and, last, its visual. No name (a card is named by its value and its color) and no quantity (every card is the only one of its kind) |
| `rocket-card-<n>` | `rocketCard` | 4 | The fifth suit, a list of its own (Rocket cards), `rocket-card-1` … `rocket-card-4`: its value (a dropdown of 1 to 4) and its visual. No color; that the rockets are trumps and that the rocket 4 makes the commander are the engine's |
| `task-card-<color>-<n>` | `taskCard` | 36 | The small cards (Task cards), `task-card-pink-1` … `task-card-yellow-9`, with the fields of a color card. The playing card a task asks for is read from its value and its color by the engine, never by reference |
| `task-token-<key>` | `taskToken` | 10 | The task tokens (p. 14), `task-token-number-1` … `task-token-number-5`, `task-token-omega`, `task-token-arrow-1` … `task-token-arrow-4`: the English game key (a dropdown, listed as the rules spec names them: Number 1 to 5, Ω, Arrow 1 (one chevron) to Arrow 4) and the visual. No name (a token prints a figure or a sign) and no field for the order it sets, which is the engine's |
| `game` | `game` | 1 | Empty: pictures only, in four tabs (Board: the optional mat, which the box has none of; Card backs: the back the 40 playing cards share and the back of the task cards; Reminder cards: the reminder card; Tokens: the green and the red side of the radio communication token, the active and the inactive side of the distress signal token, and the commander token) |
| `settings` | `settings` | 1 | The catalog's description word for word in its one language, English (French, Spanish and German empty: a page shows the English), the credits (the author, "Author: Thomas Sing", p. 22, the same in every language) and the publisher, KOSMOS (the name on the rulebook's cover and the box, and the first publisher of the catalog's entry; the credits also name Thames & Kosmos, LLC for the English edition), with the address the platform's catalog gives it. No title (go-live writes it) and no illustrator line (`settings` has no field for one; the rulebook names Marco Armbruster). The draft that `pnpm game-rules` made, which holds the English rulebook, only gets its gaps filled |

Two of them are singletons: `game` and `settings`. A color card and a task card pick their color from a dropdown of the English keys, never by reference (`schemaTypes/constants.ts`). There is no list for the reminder cards and the radio communication, distress signal and commander tokens (alike, or one of a kind: they are pictures of the `game` document), no list of the 50 missions (the engine's data, from the rules spec) and no `rules` document. Nothing in `texts` or `audio` yet: the words of the engine, of the board and of the missions, and the victory phrases, come with the engine, the board and go-live, each a later pass of `game-sanity-create`.

## Courtisans

Courtisans predates the pipeline: its families, roles, missions, courtiers and settings were typed in the Studio, in French, while the game showed its English, Spanish and German from texts kept in the code. The seed wrote those texts into Sanity as drafts, for the owner to read and publish in the Studio (GAM-20, then GAM-22 for the board's words), and the code's copy is gone. The seed itself was removed in GAM-23 (`games/courtisans/content`, its tests and its package scripts): Sanity is the record now, edited in the Studio and in the gamemaster, and no text of the game stays in the code, a text Sanity does not have reads `[missing: <key>]`. A game whose documents already exist in the Studio and only need translations has no model left here: start from Exploding Kittens' seed and give each document its existing id.

What it wrote, 28 documents and no image (`slots: []`):

| Id | Type | Count | Holds |
| --- | --- | --- | --- |
| `family-<key>` | `family` | 6 | Name in four languages (`butterfly`, `toad`, `nightingale`, `hare`, `stag`, `carp`) |
| `role-<key>` | `role` | 4 | Name in four languages (`noble`, `spy`, `assassin`, `guard`) and a rule, a field the Studio no longer has (GAM-23) |
| `mission-light-<1..10>`, `mission-dark-<1..7>` | `mission` | 17 | Text in four languages |
| `texts` | `texts` | 1 | Tagline, home title and introduction (not read since the platform became the door of the games, PLT-106: a game has no home), the victory sentences, the interface labels (`ui_home`, `ui_lobby`, `ui_game`), the 12 error messages (the code is the key of the item), the missions button and the start of the banquet, the hidden home heading and the genres (not read any more either), the two status wordings (the words a mission text highlights) and, in the Board tab, the 17 words of the table (`courtier`, the zones, the verbs, the draw lines with their number of cards, the game over log…) |

- **The values were the code's.** Every text was copied word for word from what the game showed before its texts moved to Sanity, so the straight apostrophes and the trailing `…` of the code stay, unlike the typographic ’ of the other seeds (see Written texts). Where the Studio already said something else in French, the Studio won (six values: the four French role rules, the French victory sentences and the French missions button), and the other languages were filled around it.
- **Three missions were left out.** `mission-dark-8`, `-9` and `-10` have another French text, and another condition, in the Studio than the one the code translated; copying the code's English, Spanish and German would have given players another mission than the one the engine checks. Their English, Spanish and German were written from the Studio's French in GAM-23, as drafts for the owner to read and publish. `mission-dark-10`'s condition (now in the engine, as every mission's) counts the cards below the mat in total (no family filter), while its French text says "of each family": to settle with the owner.
- **Nothing of the wording stays in the code.** The board vocabulary, the two status wordings, the hidden heading and the genres that the home page's structured data had (a game has no home page now, PLT-106) each have a field of `texts` (the board's words in a Board tab), added to the Studio's `texts` form by `createTexts(extraFields, extraGroups)` of the studio-kit and read by the game's loaders. The plural forms of the family and role names and the default missions are gone: the rule of each mission (its colour and its condition) is the engine's, and the mission documents of Sanity hold a text and a picture only. The code keeps the name, the author, the contact, the keywords and the list of error codes, which are the platform's own configuration.
- **The accent font is a file in Sanity too.** Typey, the font of the announcements, is the file uploaded in Gamemaster › Visual (`settings.accentFontFile`, the generic "Accent" font of any game); the repo holds no font file of the game.

## Rules

There is no `rules` document in Sanity (GAM-14). The rules reach players as the publisher's rulebook, a link or an uploaded PDF per language in the shared `settings` document (Gamemaster › Mechanics). The toolbar's Rules button opens the visitor's language, else English, else the first other language that has one; a game with no link has no button. The seed only fills the links it knows, as plain links to the publisher's own PDF (Hanabi: French and English; Exploding Kittens: English), and an editor adds the others in the Studio.

## Written texts

The seeds write short texts of their own: names, effects, ratings, credits. They follow these rules:

- Written in our own words from the game's spec and the rulebook read for understanding. Nothing is copied. The publisher's PDF is linked, not reproduced.
- One register per language: FR "vous", EN "you", ES "tú", DE "du". Typographic apostrophe (’), never the straight one.
- Hanabi: the French text is the reference. The French names of the ratings are the rulebooks'; the colour names are the common words; the names of the bonus tiles and every sentence of the ratings are written by the content agent, and EN, ES and DE are meant for a native read before the game goes live: terms of the game (clue, firework, rating…) are the first thing to check.
- Exploding Kittens: the spec is in English, so the four languages were written side by side from it. FR, ES and DE are meant for a native read. The five cats keep their English names in every language; the other cards take the spec's glossary (a Defuse is a Kit de désamorçage, a Desactivación, an Entschärfung). One German word comes from that glossary and is worth a look: Pärchen for a pair, in the effect of the cats.
- Courtisans: the game predates the pipeline, so its texts were not written by the content agent. They were copied word for word from what the code showed before they moved to Sanity, in the code's own wording, so the rules above do not apply to them (the straight apostrophes and the trailing `…` stay). The English, Spanish and German of `mission-dark-8`, `-9` and `-10` are the one exception: written from the Studio's French in GAM-23, as drafts for the owner's read. See "Courtisans".
- Love Letter: the English names are the 2025 rulebook's (p. 2) and the French ones are the ten names printed on p. 2 of the publisher's French demo leaflet (© 2019 Z-Man Games, a document apart from the rulebook: names only, never rules). The ten English card texts were written from the rules spec (`docs/games/love-letter/rules.md`), in our own words and not the publisher's, to be displayed on blank card faces; the ten French card texts are drafts in our own wording, for the owner to read, with the leaflet's terms (manche, quitter la manche, en lice, pion Faveur). Spanish and German have no source and stay empty (40 gaps, which `schema.test.ts` states), and the board shows the English until someone fills them in the Studio. A card text only describes the card for a player: what it does is the engine's.
- TimeBomb: the names, the words of the board and the victory phrases. The French names are the rulebook's own words (IELLO, 2016, pp. 3 to 6: Câble Sécurisé, Câble de Désamorçage, Bombe, équipe Sherlock, équipe Moriarty), a team's with the capital a label takes; the English names are the words of the rules spec (`docs/games/timebomb/rules.md`, Glossary), which translates the French rulebook: ours, for the owner to read. IELLO's English rulebook, read at go-live, says Secured Wire, Sherlock's team and Moriarty's team. The victory phrases are written for the platform in the voice of the two rulebooks, English and French, for the owner to read; the title and the description of `settings` are the catalog's, copied. Spanish and German have no source and stay empty (the 10 gaps of the names, which `schema.test.ts` states, and the words of the board and the victory phrases).
- Odin: no rulebook names a colour, so the English colour names are the words of the owner's card files (`CARD_BLACK_1.png` is Black) and the French ones are a draft the content agent chose, the plain word for each (Noir, Bleu, Vert, Orange, Rose, Rouge), for the owner to read. The credits are each rulebook's own line, English and French. Spanish and German have no source and stay empty (the 12 gaps of the colour names, which `schema.test.ts` states, and the credits). A card has no text at all.
- Trio: the description is the platform catalog's, word for word in the four languages (its straight apostrophes kept), and the credits are the author's name, the same in every language. A card has no text at all. The words of the engine, of the refusals and of the board (`texts`) follow the leaflets: the English one's words in English, the French one's in French (dévoiler, le centre de la table, les trios liés, le mode picante), the German one's in German (aufdecken, die Tischmitte, verbundene Trios, Mild und Pikant); Spanish has no rulebook and is PBGO's own. The title is the catalog's name, and the victory phrases are written for the platform from each leaflet's words (the deal sealed, un trio gagné, ein Trio gesammelt), for the owner to read.
- Skull King: names only, no other text. The English names are the booklet's (pp. 3, 8, 10, 11, 16, 17), the five Pirates as p. 18 names them (Rosie D’ Laney, whose banner reads "Rosie de Laney"; Bendt the Bandit; Rascal of Roatan; Juanita Jade; Harry the Giant) and the two Mermaids as the banners of their faces do (Alyra, Sirena). The names printed on the faces (the Pirates, the Mermaids, the Skull King) and the Jolly Roger, the name of the pirates' flag, are the same in the four languages, since the faces print them in English. The eight other names are words of the game, with a French draft the content agent chose, for the owner to read, since the owner's material has no French rulebook (Perroquet, Carte au trésor, Coffre au trésor, Tigresse, Fuite, Butin, Kraken, Baleine blanche); Spanish and German have no source and stay empty (16 gaps, which `schema.test.ts` states). The description is the platform catalog's, word for word, and the credits are the booklet's line of the designers, the same in every language. A card has no other text.
- The Crew: The Quest for Planet Nine: names only, no other text. The English names of the four colors are the rulebook's (p. 3), with a French draft the content agent chose, the plain word for each (Rose, Bleu, Vert, Jaune), for the owner to read, since the owner's material has no French rulebook; Spanish and German have no source and stay empty (8 gaps, which `schema.test.ts` states). The description is the platform catalog's, word for word in the one language it has, English (French, Spanish and German empty), and the credits are the rulebook's author, the same in every language. A card or a token has no text at all.
- A text only describes the game as the spec defines it, variants and options included. What the engine does is a separate piece of work.

## Tests

```bash
pnpm --filter @pbgo/content-kit test
pnpm --filter @pbgo-game/<slug> test
pnpm --filter @pbgo-game/<slug> typecheck
```

They need no network and write nothing. A game's `typecheck` covers `content/` too (`tsc -p content`).

In the kit (`packages/content-kit/src/*.test.ts`, 416 tests): the guarantees above, checked against an in-memory dataset that refuses what the real API refuses (`memory-store.ts`); the options, the token, the art folder, the report and the command.

In each game:
- `content/data/data.test.ts` checks the documents themselves, and every text in them: it exists in the four languages and is written in its own, no stray space or straight apostrophe, no placeholder, at most 4 000 characters. Hanabi: the deck is the one of the rulebooks (50 cards for the base game, 60 / 70 with the card expansions, the black cards counted the other way round), the hex codes are the owner's cards', the score scale covers 0 to 25 once and Divine is 30, and the art slots answer to the names of the owner's files. Exploding Kittens: the card types are the engine's thirteen keys, the Original Edition is the 56 cards of the box and deals as the rulebook says (35 / 29 / 23 / 16 cards in the pile for 2 to 5 players). Both also check that no `rules` document is seeded.
- `content/data/schema.test.ts` loads the real Studio configuration and checks every seed document against the Studio's own types (field names, option lists, validation rules), and every art slot against a real image field. A field renamed or a rule tightened in the Studio fails here, not in front of an editor. Exploding Kittens also keeps the forms of its cards there (no Effect or Rule field, no description under a field, the illustrations last with the visual closing each of them, an English game key beside the name): the rules every game's cards follow, see the skill `game-sanity-create`.
- `content/data/run.test.ts` runs the game's seed and art slots through the kit's runner against an in-memory dataset: drafts only, nothing the second time, nothing after a publication, art placed by slot.
- `content/seed.test.ts` runs the command itself for the paths that end before the token is read.
- Exploding Kittens also has `content/parity/engine.test.ts`, which reads the engine's own `CARDS`, `DECKS` and `OPTIONS` (`@exploding-kittens/engine`, a dev dependency that only Vitest loads: the seed never imports the engine) and checks the seed against them: the card type keys and their order, the category each is filed in (the engine's `kind`, so the document type) and its place there, the categories the Studio lists (also at compile time, so a kind added to the engine's `CardKind` is a type error until the Studio has a category for it), the lines of each edition against the deck of the same key, and the five-different option on by default. The folder has its own `tsconfig.json` and the game's `typecheck` runs a third `tsc -p content/parity`: the engine loads `@pbgo/engine-kit`, whose `EngineError` has a parameter property, which the `erasableSyntaxOnly` of `content/` refuses. Another game can do the same once it has an engine.

Flip 7 has the same files as the list above, without `edition` and `rules`: its `data.test.ts` checks the 22 cards (the three categories and their keys, order, copies, which add up to the 94 cards of the box, a name on the action cards alone, no effect or rule text), the credits and the 27 art slots (a card also answers to the figure printed on it), its `schema.test.ts` also keeps the forms of the cards (no Effect or Rule field, no description under a field, an English game key, a name on the action cards alone, the copies second to last and the visual last), its `parity/engine.test.ts` the categories, keys, copies and the titles of the figure cards against the engine's `CARDS` and `DECK`.

Flip 7: With a Vengeance has Flip 7's files: its `data.test.ts` checks the 27 cards (the four categories and their keys, order and quantities, which add up to the 108 cards of the box and count thirteen 13s down to one 1 with the special numbers, the names on the special numbers and the action cards alone, English and French), the settings, the victory phrases (five in each language, each with `{pseudo}` and `{points}` once, never starting with the winner, whom the announcement writes under the words before `{pseudo}`) and the 34 art slots (the owner's file names included); its `schema.test.ts` the forms of the cards and the 16 Spanish and German gaps; `board-words.test.ts`, in the seed and in the Studio, the 36 words of the board against `WORD_FIELDS` of the binding and against the words the board's code reads; its `parity/engine.test.ts` the cards against the engine's `CARDS` and `DECK`, the words of the engine against `engineTextKeys` and the messages against `ERROR_CODES`; its `parity/launch.test.ts` reads the seed with the platform's `missingTexts`, as the Launch list of the gamemaster does: no text missing in any language.

Love Letter has the same files as Skyjo's, with cases of its own: its `data.test.ts` checks the ten characters (the keys and values in order, the quantities that add up to the 21 cards, the English names of the rulebook and the French names of the leaflet, no field but the identity, the two texts and the quantity), the card texts (English and French for each, the budgets of the plates, the typography) and the 15 art slots (the owner's file names fill them as they are); its `schema.test.ts` states the 40 Spanish and German gaps as an exact list and keeps the forms of the cards (no Effect or Rule field, the card text between the name and the quantity, the three tabs of `game`, the 3D model a file); its `run.test.ts` also checks that a language an editor adds later survives a new run.

TimeBomb has the four files of the list above, with cases of its own: its `data.test.ts` checks the two teams, the eight role cards (five faces and three, the team and the face alone) and the three wire cards (the keys in the order of the rulebook, and 31, 8 and 1 copies that make the 40 cards, all of them dealt at eight players), the names of the rulebook and of the spec, the settings (the catalog's title and description, the latter in the four languages and between the 80 characters the Launch list asks for and the 400 the gamemaster keeps, and the credits), the victory phrases (three in English and in French, each ending with `{pseudo}`, no `{points}`, no team named) and the 16 art slots (the owner's file names fill them as they are, but for the two wire pictures the rulebook names the other way round); its `schema.test.ts` states the 10 Spanish and German gaps as an exact list and keeps the forms (three lists and no kind field, the team then the face of a role card, the quantity then the visual of a wire card, the three tabs of `game`); its `run.test.ts` also checks that the draft of `settings` that holds the rulebook only gets its gaps filled; its `board-words.test.ts` holds the words of the board against `WORD_FIELDS`; its `parity/engine.test.ts` holds the Studio's teams, faces, wire keys and copies equal to the engine's, and `parity/launch.test.ts` runs core's `missingTexts` on the seed: no text of the Launch list reads missing once the seed is in Sanity.

Odin has the same files as Love Letter's, without `parity` (it has no engine yet): its `data.test.ts` checks the six colours (their keys in order, the English names of the card files and the French draft, Spanish and German empty) and the 54 cards (one of each number in each colour, under the names of the owner's files, nothing but the number and the colour), the credits and the 58 art slots (the owner's file names fill them as they are); its `schema.test.ts` states the 12 Spanish and German gaps as an exact list and keeps the forms of the cards (no Effect or Rule field, the number and the colour first and the visual last, no name, key or quantity on a card, an English key next to the name of a colour, the two tabs of `game`); its `run.test.ts` also checks that the rulebooks of the `settings` draft that `pnpm game-rules` made survive the seed.

dnup has the same files as Skyjo's: its `data.test.ts` checks the 36 cards against the rows of the rules spec (their keys read back as the values, the setup symbol and the star, the four cards that come twice, the 26, 30, 36 and 40 cards of two to five players), the credits, the title and the description (English and French, 80 characters at least), the 44 art slots (the owner's file names fill them as they are), the texts (four languages each, no gap) and the victory phrases (English and French, three each, each ending with the winner and holding no other placeholder); its `schema.test.ts` keeps the forms of the cards (no name and no Effect or Rule field, the key first, the copies second to last and the visual last, the three tabs of `game`, pictures only); its `run.test.ts` also checks that the draft of the settings that holds the rulebooks only gets its gaps filled; its `parity/engine.test.ts` holds the Studio's keys, `faceOf` and the seed's cards and copies equal to the engine's `CARDS` and `DECK` (at compile time too), no option, the engine's words to `engineTextKeys(GAME)` and the messages to `ERROR_CODES`; its `parity/launch.test.ts` reads the seed with the platform's `missingTexts`, as the Launch list of the gamemaster does: no text missing in any language, and a title and a description of 80 characters in English; its `board-words.test.ts` and `parity/history.test.ts` hold the words of the board (see What dnup gets).

Trio has dnup's files, `parity/` since its engine (GAM-133), and `texts.ts` with `board-words.test.ts` since its board (GAM-134): its `data.test.ts` checks the 12 numbers and their copies against the rows of the rules spec (36 cards, all of them dealt at three to six players), the settings (the catalog's title and description, the credits, the publisher), the texts, the victory phrases (three in each language, each ending with `{pseudo}`, no `{points}`) and the 16 art slots (the owner's file names fill them as they are, each face the card of the number it shows, the black logo none); its `schema.test.ts` keeps the forms of the cards (the number first, the quantity second to last and the visual last, no name, key, colour or Effect or Rule field, the two tabs of `game`, pictures only); its `run.test.ts` also checks that the draft of the settings that holds the three rulebooks only gets its gaps filled, and that the owner's two favicons cannot both go in the art folder; its `parity/launch.test.ts` reads the seed with the platform's `missingTexts`, as the Launch list of the gamemaster does: no text missing in any language, and a title and a description of 80 characters in English.

Skull King has dnup's files, without `parity/` until its engine exists: its `data.test.ts` checks the four suits, the 56 suited cards, the ten faces of the special cards and the three of the advanced cards against the rows of the rules spec (their copies, the 70 cards of the deck, ten each to seven players and eight each to eight), the names (the booklet's English, the proper names the same in every language, a French draft for the eight words of the game), the settings (the catalog's description, the credits, the publisher), the texts and the 80 art slots (the owner's file names fill them as they are, the back of the bid cards across); its `schema.test.ts` states the 16 Spanish and German gaps as an exact list and keeps the forms (four lists and no `kind` field, the number and the suit of a suited card and no name, key or quantity, the key, the name, the copies and the visual of a special or an advanced card, the key, the name and the pictogram of a suit, the three tabs of `game`, pictures only); its `run.test.ts` also checks that the draft of the settings that holds the English rulebook only gets its gaps filled, and that a language an editor adds later survives a new run.

The Crew: The Quest for Planet Nine has Skull King's files, without `parity/` until its engine exists: its `data.test.ts` checks the four colors, the 36 color cards, the 4 rocket cards, the 36 task cards (each the small version of a color card, none a rocket) and the 10 task tokens against the rows of the rules spec (the 40 playing cards dealt whole at two to five players), the names (the rulebook's English and a French draft), the settings (the catalog's English description, the credits, the publisher, no title yet) and the 101 art slots (the pictures of the platform's entry fill the logo and the favicon, the catalog's others none, only the favicon's proportions checked); its `schema.test.ts` states the 8 Spanish and German gaps as an exact list and keeps the forms (five lists and no `kind` field, the value and the color of a color or a task card and no name, key or quantity, the value of a rocket card alone, the key of a task token and no name, the key, the name and the pictogram of a color, the four tabs of `game`, pictures only); its `run.test.ts` also checks that the draft of the settings that holds the English rulebook only gets its gaps filled, and that a language an editor adds later survives a new run.

Each guarantee was checked by breaking it on purpose and watching a test fail.

Code in the kit and in `content/` runs directly with Node (type stripping, no build): relative imports carry their `.ts` extension, type-only imports use `import type`, and only syntax that can be erased is used (`erasableSyntaxOnly`; the tests in `content/parity/` are the exception, Vitest alone reads them). The root `pnpm lint` does not cover game packages or the kit; they are linted with the shared config when needed.

## The platform's seed

The platform's own Sanity project (`docs/platform-sanity.md`) is seeded by the same pipeline, from `platform/content` (`@pbgo/platform`). What differs from a game's:
- Its content is **read from Notion** when the pipeline asks for it, so `seed.ts` hands `runSeedCli` a `content` function (async, it returns the documents and the art slots together) in place of `docs` and `slots`; `--help` and a wrong option never reach Notion
- Its documents point at each other by reference (a game at its creators, publishers, categories and related games). The dataset refuses a strong reference to a document that is not published, a draft's included, so the seed writes them as the Studio does, weak and marked `_strengthenOnPublish` (made strong when the Studio publishes the draft); the in-memory dataset of the tests (`MemoryStore`) refuses the same. The checker of the tests knows the `reference`, `slug`, `date` and `datetime` kinds and the `unique()` and `custom()` rules, and `referenceProblems` fails a reference that points at nothing in the seed
- Its art is the Notion pictures, brought into a folder outside the repo by a command of its own (`content:art`) and placed by `--art-dir` like any art
- Its tests are the same four files as a game's (`data`, `schema`, `run`, `seed`), plus the ones of the picture download; the Studio has its own (`pnpm --filter platform-studio test`)

## Starting the pipeline for another game

1. `pnpm new-game <slug>` then `pnpm go-live <slug>` give the game its package, its Sanity project, its Studio and its write token (`apps/web/.env.local`); the skill `game-new` runs them for the owner, with `pnpm game-rules` for the rulebook PDFs and `pnpm setup-env`. A rulebook that comes later goes in with `pnpm game-rules <slug>`.
2. Define the document types in `games/<slug>/apps/studio/schemaTypes/` with a `constants.ts` for the lists the seed shares, and register them in `sanity.config.ts` (`gameTypes`, and `collections` for the lists in the Studio's sidebar). The skill `game-sanity-create` (`.claude/skills/`) asks the owner which lists the game needs before any schema and holds the rules of the forms. Cards are filed by category, one document type (and so one list in the Studio) per kind of card, never one type with a `kind` field. Within a category the key is the simplest one, the one the editor reads in the list (a 7, a +4); where the engine's own key differs, the seed maps one to the other.
3. Add `@pbgo/content-kit` and `@pbgo/studio-kit` (`workspace:*`) and `vitest` (`catalog:`) to the game's dev dependencies, with the `typecheck` (`tsc --noEmit && tsc --noEmit -p content`), `test` (`vitest run`) and `content:seed` (`node --disable-warning=ExperimentalWarning content/seed.ts`) scripts and a `vitest.config.ts` that includes `content/**/*.test.ts`. `games/exploding-kittens` is the smallest model.
4. Write `content/config.ts` (slug, project id), `content/seed.ts` (`runSeedCli` with the game's `buildSeedDocs` and `ART_SLOTS`), `content/tsconfig.json` and `content/data/`: the game's documents, and `art-manifest.ts` with its image slots. There is nothing to copy from the kit: it stays where it is.
5. Run the tests, then follow the process above.

## Known limits

- The seed fills but never reconciles: a value changed in the Studio that the seed now says differently is reported, not merged.
- Only the types the seed manages are checked for leftovers (the "not in the seed" list).
- An upgrade of `sharp` can change the bytes of a normalised image: a re-run then uploads a new asset and reports the old picture as kept.
- Art that arrives without a source cannot be credited. The credits line names the authors and links the publisher, nothing about the artwork until that is known.
- The schema checker used by the tests (`schema-check.ts`) checks a `reference` field's shape and, with `referenceProblems`, that it points at a document of the seed of a type the field takes; it cannot say whether the target is published. A game's types still link seeded documents by a plain key (a draft cannot be published before what it points at, and a card and a color would wait for each other in no order), as the Exploding Kittens edition does for its card types; the platform's types use references and publish in an order (`docs/platform-sanity.md`).
