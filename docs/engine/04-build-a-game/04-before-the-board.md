# Before the board

A board looks like the game on a real table. So before a line of the scene is written, the game is looked at as people play it, what lies on the table is listed, and the owner validates the list. This page is that step: it comes after the engine, which says what exists, and before [Composing a board](05-composing-a-board.md), which says how it is drawn.

## Look at a real table

This is done early, before the forms and the art, by the skill `game-table-study`, which writes `table.md` in the game's folder: the views, the zones, the elements and the picture files the board needs. A game that has one starts here from the sketch.

- Find the game being played: three photos at least, taken from above or from a seat, with every kind of component in sight and a hand held. The publisher's page and press kit first, then reviews and BoardGameGeek's image gallery of the game.
- A digital version of the game, where one exists, is looked at too, for what it kept of the table and what it left out. It is a reference, never a model to copy, and no file is taken from it.
- The photos are references. Their links go in the game's `CLAUDE.md`, under "The table"; no photo is copied into the repo, into Sanity or onto the board.
- From the photos, three things are written down in a sentence each: what a player has in front of them, what lies in the middle, and what a player holds.

## The elements

Every component of the box that reaches the table is one row. The rows come from the component list of the rules spec (`docs/games/<slug>/rules.md`), so nothing is invented and nothing is forgotten, and each names the piece of the kit that draws it.

| Column | What it says |
| --- | --- |
| Element | The component, in the words of the rulebook: the draw pile, a favor token, the score pad |
| Count | How many the box has, and how many are on the table at once |
| Whose | One for the table (shared), or one for each seat |
| Where | In the middle, in front of its player, or in the hand |
| Drawn with | The piece of the kit: `Card`, `Pile`, `Piece`, `Counter`, `Track`, `Sheet`… ([Components](../02-components/index.md)) |
| Seen by | Everybody, its player alone, or nobody (a back) |
| Pressed | What pressing it does, or nothing |

- A component that only keeps count (a score pad, a pencil, point tokens used as a tally) is not put on the table: the plate of a player says their points ([Seats](../02-components/03-seats.md)).
- A component the kit has no piece for is a row all the same, marked as a gap. The gap is closed in the kit first, as a piece every game can use ([Not built yet](../03-not-built-yet.md)), never by a piece of the game's own.
- An element is listed once, with its states (face up, face down, turned), not once for each state.
- A count that lies on the table is not said again elsewhere, and a count no player has a use for is not shown.

## The table itself

- The table is the kit's surface: a cloth of the game's colour, with no edge ([Surface](../02-components/01-table.md#surface)). Its colour is the game's theme, set by the owner.
- There is no playmat by default. A mat is on the list only when the box has one (a board, a mat that the rules lay cards on), or when the owner asks for one at this step.
- Nothing decorative lies on the table: no logo, no pictogram, no frame in the middle. What is on the table is a component of the game or a piece of a seat.

## Where things lie

The photos decide the places, within the rules every board keeps ([Rules of the board](../02-components/26-rules-of-the-board.md)):

- A player is one line along the axis of their seat: the plate, what they played, the cards they hold.
- The viewer's hand is held at the bottom left of the screen, big enough to read, with the actions that have no object beside it.
- What a player played lies in their own space, in front of them. What is everybody's lies in the middle.
- The camera stands as near as the table allows, and the table does not press against the edges of the window.

A card game takes the board every card game has ([The board of a card game](../02-components/32-card-game-board.md)), and the sketch says only what is its own.

One sketch is enough: a top view with a box for each element, at the smallest and at the largest number of players.

## The gate

Nothing of the scene is written before the owner has said yes to three things, shown together in one message:

| Shown | What the owner checks |
| --- | --- |
| The photos | That this is the game, in the edition of the rules spec |
| The list of elements | That every row is wanted on the table, that nothing is missing, and whether there is a mat |
| The sketch | That each thing lies where a player would look for it |

- The answer is kept in the game's `CLAUDE.md`, under "The table": the links, the list as validated, the day.
- A change of the list after the gate goes through the owner again, as one question.

## What this step does not decide

- The pictures: they are the owner's, in the game's Sanity ([Game data](../01-the-game/08-game-data.md)). A missing picture is asked of them by its name, with `pnpm check:assets`, and never drawn or imitated: until it comes the slot's name shows on a bare card, in development only, and the game does not go live.
- The motion and the pace: they are the kit's, the same in every game, with a few knobs for a game ([Tuning](08-tuning.md)).
- The words: the banner, the log and the plates have their pages ([In-game](../../design/04-in-game/index.md)).
