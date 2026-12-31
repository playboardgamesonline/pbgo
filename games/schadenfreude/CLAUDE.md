# Schadenfreude · Play Board Games Online

Schadenfreude, served by `apps/web` at `/schadenfreude` outside production until it is live (`live` in `packages/games/src/registry.ts`). The owner chose a public beta on 2026-12-27. No picture of the game is ever in the repo: they live in its Sanity project only.

## Status
- Rules spec: `docs/games/schadenfreude/rules.md`, from the publisher's booklet (8 pages, English), found on 2026-12-26; one open point
- Table study: in the project's files, not in the repo
- Engine: done, tested (`packages/engine`), three to five players
- Board: playable, on the kit: the 50 faces and the back, the score track and the five markers in 3D, read from the game's Sanity project. Where one is missing the card is the kit's mark of a missing picture, and can still be played
- Sanity: project `cd3ps8i8`, Studio https://schadenfreude.sanity.studio, published on 2026-12-27 on the owner's yes: 50 `card`, `game` (motif, back, track, markers, reference cards), `texts`, `settings`. The seed is `content/`, the reader `src/sanity/catalog.ts`. The faces come from the sheet the owner gave: to replace in the Studio by the publisher's files when there are some
- Rights: the 2026 edition is by Office Dog, a studio of Asmodee North America; the design is by Studio Turbine (ctr) and the art by Weberson Santiago. No agreement is known

## Engine plan
- State: ids and numbers only. The points of each finished round are kept, the totals are worked out (the floor at 0 is applied round after round, `trackOf`)
- A card is named by what it is (`axe:-3`, `jester:10`): no two are the same and a hidden one is never sent, so no opaque id is needed
- `trick.ts`: the suit to follow, who takes, what is kept, what cancels. `scoring.ts`: the pile, the track, the winner. `machine.ts`: what the state is waiting for. `round.ts`: the deal and the end of a round
- The game ends beyond the 40 points of the box, 30 at a fast table (`goalFor`); a card played can be undone until the round is counted (`takeBack`)
- The next round is dealt by the clock of the break, never by a player
- An absent player plays the middle one of the cards they may play

## Brief (defaults taken while the owner was away, 2026-12-26, all to confirm)
1. Closest game: Skull King (tricks), without bids
2. Players: 3 to 5, checked at the three counts
3. Held: a hand of twelve at the most, sorted by suit then value; the cards kept face up in front of each player, with their reference card at the left, in the colour of their marker (the owner, 2026-12-31); a press holds it up. Only its side for 4 and 5 players is known (drawn in the booklet), so a table of three has none (`hasAids`)
4. Middle: the score track of the box on its side, in the farther half (the owner, 2026-12-31, from photos of real tables; the booklet only says to put it on the table), its foot at the left, with the marker of each player on the space of their total (41+ beyond 40, a row on the ground before the first point); the discards face down at its left; the trick in front of it, one row in the middle of the table. No mat. The plate says "23 / 40"
5. The surface: `game.motif` is no pattern but a texture, the backgrounds of the real cards laid over one another tone on tone (`motif.ts`)
6. Press: a card of the hand, then the trick (or drag). A card can be picked before one's turn
7. Told: a whole trick stays in the middle with the card that takes it lit, then goes to its winner; a pair that cancels turns dark, then leaves
8. Rounds: dealt by themselves
9. Look: the red of the box, the yellow of its castle, the colours of its five markers. The cards are the publisher's, never ours. Fonts, in the `settings` of Sanity: Germania One for the names and titles, Alike for the text (both OFL), the free cousins of the booklet's Cinder and Masqualero, which are paid, as is Gorgias, the numbers of the cards
10. Aids: `unplayable-cards` only

## Structure
- `src/components/board/`: `scene.tsx`, `layout.ts`, `camera.ts`, `pacing.ts` (when each thing of a move happens), `taken.ts` (what the table shows of a trick that was just taken), `textures.ts` (the pictures of the cards), `score-track.tsx` with `track-spaces.ts` (where each space is on the picture) and `markers.ts` (the blocks cut along the outlines of `markers.json`)
- `src/components/game/game.tsx`: the screen around the table · `src/lib/history.ts`: the lines of the history

## Try it
`pnpm dev`, then `/schadenfreude/preview/play?players=4&seat=1`. Situations: `scenario=nearForty`, `jesters`; `turns=<n>` plays ahead

## Not done
- No sounds
- Sharper pictures: a face is 210 px wide, the track 361
- The side for three players of the reference cards, and sharper backgrounds for the other: ask the publisher
- `live`, `indexable`, `beta` and `launchedAt`, on the owner's word only

## Glossary (FR → EN)
manche → `round` · pli → `trick` · couleur → `suit` · couleur demandée → `led` · bouffon → `jester` · main → `hand` · cartes gardées → `pile` · s'annuler → `cancel` · dague, potion, hache, heaume → `dagger`, `potion`, `axe`, `helm`

The conventions of every game are those of `template/CLAUDE.md` and `template/docs/GAME_GUIDE.md`.
