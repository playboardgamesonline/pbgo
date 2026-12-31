# Skull

Skull by Hervé Marly, illustrated by Tom Vuarchex (Space Cowboys, 2nd edition, 2023): 3 to 6 players bluff with 4 discs each, 3 flowers and a skull. No picture of the game is in the repository: they live in its Sanity project.

`pnpm dev`, then `/skull/preview/play?players=4` (no account, no database). `scenario=` takes a command of `packages/engine/src/debug.ts`: `placed`, `bidding`, `challenge`, `ownSkull`, `matchPoint`, `over`.

## Engine (`packages/engine`)
- One round: everybody lays a disc (`place`), then in turn a player adds a disc or bids (`turn`), the others raise or pass (`bid`), the highest bidder turns discs over, their own first (`challenge`), and the table reads how it ended (`between`, a timer of the engine). Two challenges won (one at a fast table, `goalFor`), or being the last one in, wins.
- `round.ts` ends a challenge and a round. A disc laid, a bid and a pass can be undone (`takeBack`). `machine.ts` says what each player may do (`movesOf`), `view.ts` hides the discs: a covered disc has no type, and the disc a challenger loses is told to them alone.
- Readings where the booklet leaves a choice: the first disc is laid by everybody at once; a bid of every disc on the table begins the challenge at once; the first player of the game is drawn; a player out by another's skull leaves the next round to the owner of that skull.
- Not coded: the "Last Chance" disc.

## Board (`src/components/board`)
- A player is one line from the middle outward: plate, mat, discs held (`layout.ts`, with its test). A disc is a `Card` of the kit as round as it is wide (`DISC`), so it is held, laid and turned over as a card is; the kit draws a true circle for one (`packages/table/src/card/geometry.ts`).
- The discs of a player are centred on their mat, the ones turned over spread on the right of the covered stack. The number in the middle is the bid, then the discs turned over of the ones to find.
- Laying a disc: press it in the hand, or drag it to the mat (the owner, 2026-12-30). It stays there while the server answers, and comes back if it refuses. The bid is the kit's `BetMoment`, with what the viewer may do written over the numbers (`promptTurn`, `promptBid`). Passing is the cross after the numbers, behind a line (`pass` of `BetMoment`).
- A challenger's own discs turn over by themselves (`ownFlip` in `game.tsx`), since the rules leave them no choice; then they press the mats of the others.
- A first challenge won: the last disc is looked at, the winner takes their discs back, then, after a pause on the bare mat, it turns over (`won` of `timelineOf`), before the announcement. The break before the next round is short: `COUNT_SECONDS`, by how the challenge ended, then `READ_SECONDS`.
- One's own skull: the challenger holds all their discs again and gives one up to the round discard in the middle (pick then press, or drag). What to do is written at the top of the screen (`PromptMoment`), never on the table, where the camera flattens the words (the owner, 2026-12-28); the zone is wider than a disc and holds a cross. The disc lies there face down for a moment, then a hole forms in the table under it, swallows it and closes (`Sinkhole` of the kit, `lost` of `timelineOf`; the owner, 2026-12-31). A disc that another player takes goes the same way once its owner has taken them all back, and so does a last disc, from the mat. `discard` names the disc by its id, so the one picked is the one that goes, and nobody else is sent its id or its type: the tests of the engine ("what is secret") compare what the others receive whichever disc is laid or discarded.
- Pictures (`textures.ts`): the five of each player's set, from the catalog (`src/lib/catalog.ts`). They are the publisher's own, cut from the rulebook, nothing redrawn. The discs are 236 px wide, the largest full set found; four of the eighteen exist at 440 px on the publisher's page, left out so that every disc has the same colours and framing.
- Words: `WORD_FIELDS` of `src/lib/words.ts`, written in the four languages in `content/data/board-words.ts`.

## Content (`content/`, `apps/studio`, `src/sanity`)
The seed writes six `discSet` documents, `game` (the pattern of the cloth, the small disc), `settings` and `texts`; the pictures are placed with `pnpm --filter @pbgo-game/skull content:seed --apply --art-dir <folder of the 33 files>`, a file named after its slot (`content/data/art-manifest.ts`). A picture or a word that is not published shows as a stand-in or `[missing: <key>]`.
- Fonts: the names, titles and buttons are in Acme (OFL), the font of the titles of the publisher's booklet, uploaded to the `settings` of the Sanity project (`displayFontFile`). The booklet's text is Helvetica Neue LT Std Condensed, a paid font that is not used here.
