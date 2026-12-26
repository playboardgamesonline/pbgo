# Présages · Play Board Games Online

Présages (Omens), at `/omens`. **Local only**: the art is the publisher's and the rights are not settled, so this branch (`local/omens`) is never pushed to the public repository. `live` stays false in the registry.

Play it: `pnpm dev`, then `http://localhost:3100/omens/preview/play?players=4` (no database, no account, no Sanity). `&scenario=` opens a situation of `packages/engine/src/debug.ts` (`turn`, `bout`, `round`, `over`, `dream`, `law`, `secret`, `absolute`, `jealousy`, `wrath`, `betrayal`), `&seat=` another seat.

## Structure
- `packages/engine`: `@omens/engine`, the rules. 4 to 6 players in teams made by the Absolutes, first team with 2 rounds. `catalogue.ts` holds the 35 cards, `flow.ts` the moves, `round.ts` the deal, the lightnings and the end of a bout, `machine.ts` what is worked out from the state
- `src/lib/words.ts`: the words of the board in English and French, our own wording of the effects. They become the texts of the Sanity project the day it is seeded
- `src/components/board`: `scene.tsx` (the table), `layout.ts` (every measure), `turn.ts` (a card is selected, then its zone is pressed), `pacing.ts` (how long a bout stays to be read), `art/` (the faces, the back and the marks of the teams)
- `src/components/game/game.tsx`: the HUD, the moments, the history and the end screen
- `apps/studio`: the Studio of the project `32lh42h9`, still the template's: its forms and its seed are to be made

## Art
`art/cards.jpg` is one sheet of 7 by 5 faces in the order of `CARD_KEYS`, cut from the publisher's files that the owner handed over (`_ASSETS/catalog/games/omens/ressources/`). Drawings by Ben Renaut, Spiral Éditions. The French words are printed on the cards.

## Rules as coded
The spec and the open points are private, in the project's files (`pipeline-assets/omens/rules.md`). The readings that matter:
- the player in front of whom a card lies resolves its lightning, whoever played it
- the Law binds every card played after it, not the cards exchanged, and does nothing when nobody is left to play
- Betrayal gives another card than the one taken, and Wrath asks for a different card
- Mischief is of every colour, Pride works even when it is discarded, the card discarded with Luck has no effect

## Left before it can go live
The rights, the validation of the readings, the Sanity content (cards, texts in four languages, rules), the sounds, and `check-board.config.mjs`.

## Commits
Gitmoji format: `<emoji>(omens): <description>`
