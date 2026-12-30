# The Game

The Game (Steffen Benndorf, NSV; in French by OYA). Live in public beta since 2026-12-30, on the owner's word; a made-up table for the gamemaster is at `/gamemaster/the-game/preview/play`. No picture of the game is in the repository: they live in its Sanity project (`7o5sn0tg`, Studio https://the-game.sanity.studio). Its rules follow the rulebook.

Try it with no database and no account: `pnpm dev`, then `http://localhost:3100/the-game/preview/play?players=3` (`&seed=5`, `&turns=9`, `&scenario=deckEmpty|lastCards|wants|over`, `&seat=1`, `&bare` for no bar).

## Rules as coded
- The basic game of the rulebook, 1 to 5 players, cooperative: two rows up from 1, two down from 100, 98 cards; 8 cards alone, 7 for two, 6 from three on. Two cards a turn at least, one once the draw pile is empty; exactly ten the other way goes back. The game is over as soon as the player whose turn it is cannot lay what the turn takes. Won with the 98 cards laid.
- Options, both of the rulebook, off by default: `expert` (three cards a turn at least), `smallHands` (one card fewer in hand).
- **Our readings**: the players agree on who begins, so before the first turn anybody can press the button that begins (the first press counts). What the rules let players say without a number (the rulebook, p. 4) is one thing: "I'd like to play here". A press on a row while somebody else plays brings up a button with these words, a press on it floats the player's avatar over the pile for everybody, themselves included, several as a group (`AvatarGroup`, `TagButton` of the kit; the owner, 2026-12-30, in place of the words "Not here" and "Small step"). The same way takes it back, and it goes by itself once the player has had their own turn. A turn ends with the round button by the hand ("END TURN", in two lines on a clear white disc as in The Mind), which says "I BEGIN" before the first turn, by itself when the hand is empty.
- The score is the cards laid out of 98. The rulebook counts the cards left (under ten is excellent), which the last announcement says.
- Not coded: On Fire, and the Extreme, Joker and Ranges variants of the anniversary edition.

## Length and undo
A game is one deal, so every speed plays the whole of it. A card laid can be taken back while the turn goes on (`takeBack`).

## Table
The owner's picks of 2026-12-30, from a photo of a real table: the burnt orange cloth with the stains of the orange bands of the cards and nothing else (he took the skulls and arrows off, then asked for these stains; `motif` of the Studio, a square of 2048 pixels that repeats with no seam, put together from the two bands of the card's own ground, drawn at `STAINS`); the draw pile at the left, then the two rows that go up, piles over their 1, and the two that go down, piles under their 100 (`MIDDLE`); a white edge a pixel thin on the cards, with a gap between those of the draw pile (`BODY`, `DECK_LOOK`), none in the viewer's hand; the light of a barred window with embers over the cloth (`LIGHT`, the place `window` of the kit); the rows a card can be laid on lit by one line each that fades at both ends, as the lanes of Courtisans (`RowLight`).

## Moments
- A card that goes exactly ten back bursts on its pile ("−10", "+10"); the empty draw pile is announced once; a player who would like to play on a pile, said during the viewer's turn, is a moment of information. `&scenario=jump` gives the viewer a card to go ten back with.

## Code
- `packages/engine/src`: a card is its number over a thousand in the state (`cardNumbered`, `valueOf`), so that a secret card is never mistaken for a count. The hands of the others and the draw pile are secret.
- `src/components/board`: `layout.ts` (a ring for each number of chairs), `textures.ts` (`useFaces`: the pictures of the cards, from Sanity; one it does not have shows its key), `rows.tsx` (the light of a row), `scene.tsx`.
- `src/lib/words.ts`: the names of the words of the board (`WORD_FIELDS`), written in the four languages in `content/data/board-words.ts`, read from Sanity with the pictures (`catalog.words`).
- `src/sanity`: the query and `getClientCatalog`, which `loadGameData` gives the board. The board reads what is **published**: with drafts only, every card shows its key.
- `apps/studio/schemaTypes`: `card` (`card-2` to `card-99`: a value and its picture) and `game` (the two start cards, the back, the pattern of the cloth).
- `content/`: the seed, drafts only. `pnpm --filter @pbgo-game/the-game content:seed --art-dir <folder> --dry-run`, then `--apply`; a file is named after its slot (`card-42.png`, `start-up.png`, `start-down.png`, `card-back.png`, `motif.webp`, `logo.png`). The art folder and the pieces are outside the repo. The four rulebooks went in with `pnpm game-rules`.

## Pictures
The original edition (the dark skull on orange), the one of the owner's folder. **Put together from the publisher's own pieces, on the owner's word of 2026-12-30** (an exception to his rule of 2026-12-26 against home-made art): nothing is invented, no picture is drawn. Each card is one finished picture of 900 × 1386 in Sanity.
- The ground of the 98 numbers: the cards 90 and 2 of NSV's `10039812_TheGame_Original_Content.png` for the colours, the 42 of `…_Box_Lay.png` for the fine drawing, straightened and laid over one another, their numbers taken off. The little that no card shows, under the corner numbers, is grain of the same band.
- The skull, on every face: the publisher's own banner (`BACKGROUND_01.jpg` of the owner's `_ASSETS` folder) and the last frame of NSV's `the_game_02.mp4`, laid over the straightened cards and given the colours each card has there. The orange bands exist on the cards alone: their flat tones are cleaned of the weave and their edges made crisp.
- The digits: the vectors of NSV's rulebook (`digits.ts` of the pieces), at the size and the place of the printed 42 and 90. Which numbers carry a dot is read from the printed 99 and applied to every number that can be read upside down.
- The starting cards: `…_Content.png` and `…_CloseUp.png`. The forehead behind the 100, hidden in every picture, comes from the 1 and from the number cards.
- The back: `…_Content.png` and the Natureline close-up, its title from the front of the box.

## Not done
- Sounds, the favicon and the share image, `pnpm check:board`. The Spanish and the German words are translations, for the owner to read.

## Fonts
Read in the rulebook: FF Dirty Seven Two (titles and figures; Neville Brody, web licence sold), for which League Gothic stands, and Interstate Condensed (text; sold), for which Overpass stands. A bought font goes into the game's Sanity settings, never in the repository.
