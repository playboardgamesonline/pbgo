# Présages · Play Board Games Online

Présages (Omens), at `/omens`. Playable from the preview; `live` stays false in the registry until its content is in Sanity and the readings below are validated.

Play it: `pnpm dev`, then `http://localhost:3100/omens/preview/play?players=4` (no database, no account, no Sanity). `&scenario=` opens a situation of `packages/engine/src/debug.ts` (`turn`, `bout`, `round`, `over`, `dream`, `law`, `secret`, `absolute`, `jealousy`, `wrath`, `betrayal`), `&seat=` another seat.

## Structure
- `packages/engine`: `@omens/engine`, the rules. 4 to 6 players in teams made by the Absolutes, first team with 2 rounds. `catalogue.ts` holds the 35 cards, `flow.ts` the moves, `round.ts` the deal, the lightnings and the end of a bout, `machine.ts` what is worked out from the state
- `src/lib/words.ts`: the words of the board in English and French, our own wording of the effects. They become the texts of the Sanity project the day it is seeded
- `src/components/board`: `scene.tsx` (the table), `layout.ts` (every measure), `turn.ts` (a card is selected, then its zone is pressed), `pacing.ts` (how long a bout stays to be read), `art/` (the faces, the back and the marks of the teams)
- `src/components/game/game.tsx`: the HUD, the moments, the history and the end screen
- `apps/studio`: the Studio of the project `32lh42h9`, still the template's: its forms and its seed are to be made

## Art
`art/cards.jpg` is one sheet of 7 by 5 faces in the order of `CARD_KEYS`, assembled from the picture files the owner supplied, none of them drawn or redrawn by us. `art/teams.png` is cropped from the team aids of the same set. `art/logo.png` is the publisher's logo, given by `SETTINGS_DEFAULTS.logo`. `art/motif.webp` is the motif of the table, one square that repeats with no seam: Day and Night, each among the four seasons (Spring, Summer, Autumn, Winter), and the eye of the back between them. It is only cut-outs of `cards.jpg` and `back.jpg` in one colour, laid tone on tone under the light of a garden at night (`LIGHT` of `scene.tsx`). Drawings by Ben Renaut, Spiral Éditions. The French words are printed on the cards. The pictures are in the code for now: they move to the Sanity project with the rest of the content.

## Rules as coded
- 4 to 6 players. Each gets one Absolute (30 to 35), which makes the teams: at 4 and 5 the highest and the lowest play together against the others, at 6 it is 30 with 35, 31 with 34 and 32 with 33. The highest starts
- hands, Absolute included: 5 cards at 4, 5 and 4 at 5 (the team of three has 5), 4 at 6
- a bout: everybody plays a card in front of them, the highest wins (the Mirror: the lowest, Sadness: the second highest). A lightning is played at once, an hourglass at the end of the bout, all together. The winning card and the discarded ones leave, the others go back to the hand
- a player with no card left wins the round for their team, else, of the players with one card, the one whose card is the highest. 2 rounds win the game

The readings, to validate:
- the player in front of whom a card lies resolves its lightning, whoever played it
- the Law binds every card played after it, not the cards exchanged, and does nothing when nobody is left to play
- Betrayal gives another card than the one taken, and Wrath asks for a different card
- Mischief is of every colour, Pride works even when it is discarded, the card discarded with Luck has no effect

## Left before it can go live
The agreement of the publisher, the validation of the readings, the Sanity content (cards, texts in four languages, rules), the sounds, and `check-board.config.mjs`.

## Commits
Gitmoji format: `<emoji>(omens): <description>`
