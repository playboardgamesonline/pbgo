# Présages · Play Board Games Online

Présages (Omens), at `/omens`. Live in public beta since 2026-12-31, on the owner's word. Its content was published in Sanity on 2026-12-26.

Play it: `pnpm dev`, then `http://localhost:3100/omens/preview/play?players=4` (no database, no account; the pictures come from Sanity, published documents only). `&scenario=` opens a situation of `packages/engine/src/debug.ts` (`turn`, `bout`, `round`, `over`, `dream`, `law`, `secret`, `absolute`, `jealousy`, `wrath`, `betrayal`), `&seat=` another seat.

## Structure
- `packages/engine`: `@omens/engine`, the rules. 4 to 6 players in teams made by the Absolutes, first team with 2 rounds (1 at a fast table, `goalFor`). `catalogue.ts` holds the 35 cards, `flow.ts` the moves, `round.ts` the deal, the lightnings and the end of a bout, `machine.ts` what is worked out from the state
- `src/lib/words.ts`: the names of the words of the board. The words are in Sanity (`texts`, and the name and effect of each `card`), in four languages, from `content/data`; the booklet is in French only, so the English, the Spanish and the German are ours
- the table as the owner wants it (2026-12-29): the viewer's hand whole at the left of the screen, one size for every card that lies on the table and a smaller one for the hands of the others (2026-12-31), the discard in one pile face down at the right of the viewer, whose name and card stand as near the middle as the others' (2026-12-30), a card that is given or shown held up in the middle of the screen before it goes into the hand (`Reveal`, `Travel` of `pacing.ts`), the hand of each of the others standing at the middle of the card of their team, its symbol in sight (never lying flat, 2027-01-02), little air round the table so that the cards are large (`MARGIN` of `camera.ts`), at four players the four cards played in a cross round the middle (`mid` of `RINGS`), and two places to choose on each player, their card or their name with their hand (`personBox`)
- `src/components/board`: `scene.tsx` (the table), `layout.ts` (every measure), `turn.ts` (a card is selected, then its zone is pressed), `pacing.ts` (how long a bout stays to be read), `textures.ts` (the pictures of the catalog on the cards)
- `src/components/game/game.tsx`: the HUD, the moments, the history and the end screen
- `src/sanity`, `src/lib/catalog.ts`: what the board reads from Sanity. A picture that is not published shows as a stand-in with its key
- `apps/studio`: the Studio of the project `093zdodk` (https://omens.sanity.studio): one `card` per face and the `game` document (back, the two sides of each team's card and its symbol, motif of the table)
- `content`: the seed, `pnpm --filter @pbgo-game/omens content:seed --dry-run --art-dir <folder>`, one file per slot of `content/data/art-manifest.ts`

## Art
Every picture is in the Sanity project, none in the repo. The 35 faces, the back, the two sides of the three team cards and the logo are the files the owner supplied, as they are; the symbol of a team is the disc of its card, cut out. The lettering is Alice, the font of the booklet and of the effects on the cards. The motif of the table is one square that repeats with no seam: Day and Night, each among the four seasons (Spring, Summer, Autumn, Winter), and the eye of the back between them. It is only cut-outs of the faces and the back in one colour, laid tone on tone under the light of a garden at night (`LIGHT` of `scene.tsx`). Drawings by Ben Renaut, Spiral Éditions. The French words are printed on the cards.

## Rules as coded
- 4 to 6 players. Each gets one Absolute (30 to 35), which makes the teams: at 4 and 5 the highest and the lowest play together against the others, at 6 it is 30 with 35, 31 with 34 and 32 with 33. The highest starts
- hands, Absolute included: 5 cards at 4, 5 and 4 at 5 (the team of three has 5), 4 at 6
- a bout: everybody plays a card in front of them, the highest wins (the Mirror: the lowest, Sadness: the second highest). A lightning is played at once, an hourglass at the end of the bout, all together. The winning card and the discarded ones leave, the others go back to the hand
- a player with no card left wins the round for their team, else, of the players with one card, the one whose card is the highest. 2 rounds win the game, 1 at a fast table

The readings, to validate:
- the player in front of whom a card lies resolves its lightning, whoever played it
- the Law binds every card played after it, not the cards exchanged, and does nothing when nobody is left to play
- Betrayal gives another card than the one taken, and Wrath asks for a different card
- Mischief is of every colour, Pride works even when it is discarded, the card discarded with Luck has no effect

## Left
The agreement of the publisher (none is known), the owner's word on the readings above, a reading of our English, Spanish and German by a speaker, the English rulebook (the booklet is in French only), and, in the platform's catalog, the icon and the front of the box. `pnpm check:board omens` plays the board (`check-board.config.mjs`).

## Commits
Gitmoji format: `<emoji>(omens): <description>`
