# What every game does

The games of the platform look and play like one family: Courtisans, Flip 7, Skyjo, Love Letter, TimeBomb, Odin, dnup, Hanabi, Trio, Skull King, Flip 7: With a Vengeance, Pili Pili, Skull, Présages, Schadenfreude. A new game joins that family. This page is what they share, the owner's rules behind it, and the brief that is asked before a new game's board is drawn. A board that breaks a line here is a task, whatever else passes; `pnpm check:game <slug> --stage board` checks what a machine can see of it. What is wired beside the board (moments, history, pace, pause, line of the turn, length of the game, undo) is one list, `EVERY_GAME` of `packages/games/src/game-wiring.ts`: a test fails for a game that leaves one out, unless it says there why it has no use for it (`GOES_WITHOUT`; a private game says it in a `wiring.json` of its own folder).

`template/` follows every line below, so a fresh `pnpm new-game` already looks like a sibling. What a game changes is its colours, its art, its zones and its rules, never the family's way of doing things.

## The brief

Asked once, at the start of the board step (`engine-board`, step 2), in one batch, each question with the default below so that "ok" is enough. The answers go into the game's `CLAUDE.md`, under "Brief", and every later step reads them there.

| # | Question | Default |
| --- | --- | --- |
| 1 | **The closest game of the family.** Which live game plays most like this one? Its board is the model of the layout and of the interactions. | From the table of references below |
| 2 | **Players.** The fewest and the most at a table, and the counts to check (the fewest, a middle one, the most). | The rules spec; the platform seats 12 at the most |
| 3 | **What a player holds.** A hand (how many cards at most, sorted how), cards in front of them, a grid, nothing. | A hand held on the screen, sorted |
| 4 | **What lies in the middle.** Piles, a trick, a market, a board; whether the box has a mat. | No mat unless the box has one |
| 5 | **What a player does.** Each action of the rules and how it is pressed: a card on a zone, a card on a player, a pick among values, an action with no object. | The interactions below |
| 6 | **What a player is told.** What another player's move did to the viewer (a card given, a look, a guess) and every private reveal. | An info moment for each (`useInfoMoments`) |
| 7 | **Powers.** Which cards have a text a player must read. | A `hint` on each, from the `effect` of its Sanity form |
| 8 | **Rounds.** How a round ends and the next is dealt. | Dealt by itself, the cards packed between two rounds (`round` of the `Table`) |
| 9 | **The look.** The box colour, the art the motif of the table is cut from, the fabric, the official fonts (read from the rulebook with `pdffonts`), the player colours. | From the official files, never a pick of ours |
| 10 | **Celebration.** What falls on the table at the end. | Confetti in the seat colours; a fall of the game's own when its world has one (Hanabi fireworks, Love Letter petals, Skull King coins) |
| 11 | **Expansions and modes.** Which exist, which the engine plays now. | Listed in the lobby when the engine plays them, "Coming soon" otherwise |
| 12 | **Length.** What ends the game at a fast, a usual and a slow table. | The rulebook's at a slow one, about three quarters of it at the usual speed, half at a fast one (`goalFor`) |
| 13 | **Aids.** What a helper may show (only what the player could know or count themselves). | None until the game is playable and the owner asks |

## The references

| The game plays like | Its board is the model |
| --- | --- |
| Tricks, bids or bets | `games/skull-king` |
| Shedding sets onto the middle | `games/odin`, `games/dnup` |
| A grid of one's own cards | `games/skyjo` |
| Push your luck, a line in front of each player | `games/flip-7` |
| A card that targets a player, private looks | `games/love-letter` |
| Hidden roles, cards dealt in front of everyone | `games/timebomb` |
| Cooperation, hands others see, clues | `games/hanabi` |
| Placing cards in shared and own domains | `games/courtisans` |
| Asking for cards, sets revealed | `games/trio` |

A board's files are copies: the model is read, its shape kept, its zones replaced. The kit is never copied into a game ([Rules of the board](../02-components/26-rules-of-the-board.md)).

## The look

- **Avatars are round.** `UI_THEME.seat.shape` is `"disc"`; every value of `UI_THEME` points at a token of the theme (`var(--foreground)`, `var(--accent-game)`…), the end-of-game card has a `2rem` corner. `template/src/lib/ui-theme.ts` is the one to keep.
- **Colours come from the box.** `SETTINGS_DEFAULTS.theme.surface` is the colour of the box front itself, taken at about 72 % of its lightness and saturation (the exact colour is "too light and fizzy" on a table); the others are measured pixels of the publisher's files, each named in a comment. The player colours too: light enough to read on the table, far apart in hue, none of them the table's or the accent's.
- **Fonts are the publisher's**, read from the rulebook PDF and uploaded to the game's settings (Gamemaster › Visual): the HUD and the names on the table read them (`useLettering`). A free official font, or its nearest free cousin, never a pick of ours; `styles.css` names no font.
- **The table** is `gameCloth(colour, motif, fabric)` with `TABLE_VIGNETTE`: the colour of the game, a motif cut from the game's own art (its card back, its rulebook, its box) at a low opacity, and one fabric for the game's world. No wear, no fingerprints, no rings, no shadow under the cards that lie on it.
- **The motif is an idea of this game**, not one picture strewn over the cloth (the owner, 2026-12-26). It says something that only this game says: the symbols of its suits set in a ring, its boards laid edge to edge as a floor of tiles, its tokens grouped as its cards count them. Two games never share a layout. Every shape is cut from the publisher's files, only its place, its size and its one colour are ours. A motif of several pictures is laid out once as a square that repeats with no seam (2048 pixels, transparent, one colour) and laid with `tableMotif(picture)`, which gives it the opacity of the house (`MOTIF_OPACITY`, 0.17); a dense one, or one of large full shapes, takes a share of it (`tableMotif(picture, 0.8)`), never more. A simple one is a `motif` layer, as faint. A layout that works: one large picture with smaller ones in a ring round it, set in quincunx, with air between. It is judged on the board, at the first look: a player must be able to say what it shows, and never mistake it for a card.
- **The light** is the light of the game's world (`ambience` of the `Table`, [Ambience](../02-components/40-ambience.md)), one place for each game; a table that gives none has the lamp of the house, and `pnpm check:game` fails for it, as for a cloth with no motif of the game.
- **The logo** stands at the top left of the screen: the one of the game's settings.
- **The line of the turn** opens with a picture of the game, the back of its cards or a token (`picture` of `TurnInfo`).
- **No mat** unless the box has one. Nothing decorative in the middle.

## The table

- **The camera** is fitted to the window (`fitCamera` with `nearFit`): as near as it can be, the table in the middle, clear of the platform's boxes and of the cookie banner's strip. `nearFit(viewport, players)` is told how many sit, and how many `teams` share a score (`nearFit(viewport, players, 2)`): on a phone the list of the players lies over the table, and the camera then keeps the cards and the hands out from under it, a little to the left of the middle when the table is larger there.
- **The seats** follow `SEAT_ARCS` at every count. Every player is one line along the axis of their seat: the plate (round avatar, name, the line under it), then what lies in front of them, then their hand. Names face the middle.
- **The viewer's hand** is held on the screen (`ScreenHand`): three quarters of each card above the bottom edge, a gap from the left edge (`inset`), a centred fan with no yaw and no roll, near the middle of the screen (`anchor`) when nothing of the table lies under it.
- **The others' hands** are small fans of backs that stand (`HeldHand`), 0.8 of a card on the table, with their round shadow.
- **Counts nobody uses** are not written (no count under a discard pile nobody draws from).

## The interactions

- **A card of the hand is picked, never played, by a click**: it rises a little. A click on the place it goes plays it: the zone where it lands, lit wide (`ZoneGlow`, `Hotspot`), or the player it targets, haloed. It can be dragged there too (`useHandDrag`, `useDropZones`). Several cards are picked in order, then the zone.
- **A card lying on the table is held up in 3D** by a click (`CardFocus`), never a card of the hand.
- **An action with no object** (pass, stay, rotate) is a small round button with an icon alone (`TABLE_ICONS`), by the hand (`HandAction icon`) or, when it is about the cards in front of the player, just right of them (`LineAction`), never a bordered button with words, never a pad on the table.
- **A choice among values** (a bet, a guess) is a moment of the game, not a button that opens a window: the values are offered when the step comes, as round borderless buttons or as cards of the game on the table.
- **No instruction is written.** The banner says whose turn it is and the state the table cannot show; what to do is said by what lights up. (Courtisans is the one exception the owner made.)
- **Cards that cannot be played** are darkened by the kit's rule (`useUnplayable`); nothing that decides for the player is ever shown.

- **A move that told nobody anything can be undone** for a few seconds at a normal table: the engine says which (`takeBack`), the platform draws the button ([Taking a move back](../01-the-game/13-taking-a-move-back.md)).
- **A move is sent with `useMoves`** (`@pbgo/core/components/game/use-moves`), never with a call of the API of its own: a double press sends one move, a move whose answer was lost is made sure of without ever being played twice, and a refusal is a toast that also reads the table again. `sending` says a move is on its way, and `send` resolves to true when the table took it, which is when a board lets go of what was picked.

## What holds when something breaks

- **An error of the board** does not take the page with it: the platform draws the board again from the table as it is, by itself the first time, with a button when it stops again within twenty seconds (`BoardBoundary`). The game is on the server, so nothing is lost.
- **A browser that gives no 3D** (hardware acceleration off, a graphics card it refuses, graphics that crashed too often) shows no board at all: the platform looks before the player can say "I'm here" (`lib/graphics.ts`), and again when a board stops, and says what to do in place of the board (`NoGraphics`), with buttons to try again and to leave. It counts once on the gamemaster's Health page.
- **A table that goes blank** (a phone that comes back from the background, a graphics card that resets) is drawn on a new canvas (`GraphicsGuard` of the `Table`). A board keeps nothing in the canvas that the view and the log do not say.
- **A device that cannot keep up** is given fewer pixels, a step at a time, and the last step is taken back when it made nothing faster (`FRAME_BUDGET`).
- **A page that comes back** (woken up, back online, its channel open again) reads the table at once (`useLiveGame`).

## The moments

- The opening ritual, the deal, the pack between two rounds, the camera to the winner and the fall at the end are the kit's (`round` and `celebration` of the `Table`): a game wires them, never redraws them ([Transitions](../02-components/38-transitions.md)).
- Every move is paced from the lines of the log (`paceOf`, `useMoveClock`), and the announcements wait for it ([Pace](../02-components/33-pace.md)).
- What another player did to the viewer is an info moment ([Info moments](../02-components/39-info-moments.md)). Announcements are one short fixed phrase each, never one picked at random.
- The motion is the kit's (Supple, `CardLook` with `CARD_BODY` and `CARD_MOTION`), and less motion is honoured ([Motion](../02-components/36-motion.md)).
- Between two rounds the table rests: nobody deals, the clock of the break does (`rounds` of the flow, `rest` of the `Ticker`), and what the round gave is read meanwhile ([Timers](../02-components/20-timers.md)).
- The history says a line once the table has shown it (`useToldLog`).
- The end screen, the rating and the share photo are core's.
- [The moments of a game](10-moments.md) is the grid each of these is judged on.

## Words and content

- Every word on the table and in the HUD is the game's Sanity, by key, in the visitor's language with English as the fallback. Faces, backs, mats and motifs are the publisher's pictures in the game's Sanity, never painted in code.
- A phone sees the board turned and full screen like every game ([Mobile](../../design/04-in-game/01-screens-and-game-flow.md)).
