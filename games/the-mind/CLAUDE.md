# The Mind

The Mind (Wolfgang Warsch, art by Oliver Freudenreich, NSV; in French by OYA). Live in public beta since 2026-12-30, on the owner's word; a made-up table for the gamemaster is at `/gamemaster/the-mind/preview/play`. No picture of the game is in the repository, nor its title font: they live in its Sanity project (`042cie4c`, Studio https://the-mind.sanity.studio). Its rules follow the rulebook.

Try it with no database and no account: `pnpm dev`, then `http://localhost:3100/the-mind/preview/play?players=3` (`&seed=5`, `&scenario=level4|mistake|lastCards|reward|asked|thrown|lastLevel|over`, `&seat=1`, `&bare` for no bar).

## Rules as coded
- The basic game of the rulebook, 2 to 4 players, cooperative: 12, 10 or 8 levels, a life for each player, one star. At level n everybody gets n of the 100 cards, shuffled anew. There are no turns: anybody plays their lowest card when they feel it is time.
- A card played over lower ones costs one life, however many there were; they are all set aside, face up, and the table gathers. The last life lost ends the game.
- A star: more than half of the players who have cards raise their hand (the owner, 2026-12-30; the rulebook asks for all of them), then each player shows their lowest: the card is held up over their hand for all to read, goes back to the hand once everybody is ready again, and is played in its turn like any other (the owner, 2026-12-30; the rulebook sets it aside). Clearing level 2, 5 or 8 gives a star (three at most), level 3, 6 or 9 a life (five at most).
- **Our readings**: laying one's hand on the table is a button, asked before each level and after each mistake, star or stop. Players with no card left are not asked about a star. A star is a vote with raised hands (the owner, 2026-12-30): a player raises theirs (the shuriken by the hand, or a press on the stars), every hand is seen over its player, a player can say no, and once too many did for the majority every hand goes down, as when a card is played. A cleared level rests for the break of the kit, then the clock deals the next one, and everybody says they are ready again: the last one starts a count of 3 seconds (phase `counting`, `Countdown`), and the cards are played when the clock ends it. `stop` is in the engine, with no button on the board since the owner's list of the buttons (2026-12-30). A life is never taken by choice, so it has no button either.
- **Length**: a fast table plays half of the levels (6, 5 or 4), any other the whole of them (`goalFor`). No move can be taken back: every one tells something.
- Not coded: the blind mode for a table that has won, and The Mind Extreme.

## Time
- Nobody is told whose card is the lowest, so `waitingFor` names everybody who has cards, and nobody ever wears the crown of the turn (`turns={false}` of `GameHud`; the owner, 2026-12-30).
- A player who is played for (`autoplay.ts`) never costs the table a life: their card is played when it is the lowest of the table, a moment after the last one that grows with the gap. The made-up players of the preview play this way, so there a mistake is always the viewer's, and a table that stands still waits for the viewer.
- Silence is part of the game: the platform offers to play for the others after 3 minutes here (`turnTimeout` of `SETTINGS_DEFAULTS`), not 1.

## Between two levels (`level-moment.tsx`, the owner, 2026-12-30)
The card the level gave is held up in the middle, then goes to the lives or the stars; the card of the next level comes up face down from the bottom of the screen, never from the pile of the levels (the owner, 2026-12-30), turns over with its announcement, is read for a moment and goes to its place; the cards are dealt once it lies there, never before (the owner, 2026-12-30). The break of the engine is as long as that (`NEXT_LEVEL_SECONDS`, 4.5 s, 6 s after a card won), so a change of `LEVEL_MOMENT` goes with it. The end is a score, neither a win nor a loss; its screen will be made again later, the crown stays.

## Buttons by the hand (the owner, 2026-12-30)
The first button never moves, whatever the hand holds: the hand ends at `HAND_END`, left of the middle, and grows to the left, so that the two buttons stand near the middle. It says READY, then PLAY, in pale letters over a faint, transparent white disc (`pale`) with no rim, in every language (the owner, 2026-12-30: no tick, arrow, picture or solid disc); a screen reader hears the words of the game. At its right, the shuriken of its card, cut out, over the same disc, which breathes while somebody asks for it, with a small cross over it to refuse. A player who is ready has READY over their name, in their colour, laid on the table and turned as their name is (`readyPlace`). One press plays: the button, the lowest card or the pile, and two presses closer than 350 ms are one.

## Table
Plain blue cloth, no motif (the owner took the rabbits off, 2026-12-30), under the place `trance` of the kit: a soft light that drifts slowly, as Skull King's lantern does, a few stars and bubbles, and a night sky in the cloth (`sky`: slow blue and violet clouds, small stars, twice as large and paler than the kit's since the owner asked for a quieter sky, 2026-12-30), asked for the same day because the plain blue was too poor. It is there to decorate and never takes the eye: the first one, bright, with strong rays and an orange foot, was turned down the same day.

## Code
- `packages/engine/src`: a card is its number over a thousand for each level (`cardNumbered`, `valueOf`), so that no secret card is mistaken for a count or for a card of the level before.
- `src/components/board`: `layout.ts` (the pile, its two sides), `textures.ts` (`useFaces`: the pictures from Sanity, the digits laid on the ground of the numbers; one it does not have shows its key), `scene.tsx`. The lowest card can be dragged too.
- `src/lib/words.ts`: the names of the words of the board (`WORD_FIELDS`), written in the four languages in `content/data/board-words.ts`, read from Sanity with the pictures (`src/sanity`, `catalog.words`). READY and PLAY are the same in every language.
- `apps/studio/schemaTypes`: `level` (`level-1` to `level-12`) and `game` (the ground and the digits of the numbers, the life, the star and its cut-out, the back). `content/`: the seed, drafts only, `pnpm --filter @pbgo-game/the-mind content:seed --art-dir <folder> --dry-run`, then `--apply`; a file is named after its slot (`content/data/art-manifest.ts`).

## Pictures
**The 100 numbers are put together from pieces of real cards, on the owner's word of 2026-12-30** (an exception to his rule of 2026-12-26 against home-made art). Levels, lives, stars and the back are the publishers' own cards, cut out and straightened, no more.
- The ground of the numbers: 42 (NSV `10037680_TheMind_Original_Content_02.png`), 82 and 1 (Pandasaurus `TM_Full.jpg`) laid over one another, their numbers taken off. The very middle, hidden on all of them, is a soft white.
- The digits, `digits.png`: 0 from 100, 1 from 1, 2 and 4 from 42, 5 and 7 from 75, 6 from 16, 8 from 82, 9 and the dot from 98. The large 3 comes from the blurred 23 of the rulebook, so its edge is smoother than the others. The small 3 of the corners is unreadable everywhere: it is the top of the small 2 on the bottom of the small 5.
- The back: `…_Content_02.png`. The life and the star: pictures of the cards the owner sent on 2026-12-30.
- The 12 levels: one picture of the twelve cards the owner sent on 2026-12-30 (2000 pixels wide, about 260 by 390 a card), straightened, lightly sharpened, the ground of the card made plain black.

## Not done
- `?turns=` past the 6th move can fail in the sandbox (it plays for the first player who holds cards, not for the lowest card): use `&scenario=level4`.
- Sounds, the favicon and the share image, `pnpm check:board`. The Spanish and the German words are translations, for the owner to read.

## Fonts
Read in the rulebook: ArmyChalk (titles; Heath Kane, 1997, freeware, fontspace.com, the `displayFontFile` of the Sanity settings), with League Gothic for its missing accented letters (`--font-title-rest`), and Interstate Condensed (text; web licence sold), for which Overpass stands.
