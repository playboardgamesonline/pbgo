# Components

A game is made of components, and the same few are put together over and over. A die is some faces, a shape and a value on each face, and it rolls with physics; a card is a 3D element with a face and a back, a value and maybe a power; a pile is cards that are drawn from or counted; a text field opens a window to write in. Perudo is dice, a bet and a cup; Skull King is cards, a bet and tricks; King of Tokyo is dice, cards and counters. No game is of a kind: each is its components put together, so a component is built once, whatever the games that use it, and a game that comes after starts from what is there.

Each component has two sides, what the engine keeps of it in the state and what the board draws, and a page says both.

To see every component at once, open the [playground](/docs/playground): one table with all of them on it.

The board of a game is a 3D scene drawn with react-three-fiber on one canvas, and none of it is DOM. `@pbgo/table` gives every game the same table: a canvas with its camera, an endless table, cards that glide, fly and bend, the helpers that say where cards go and the zones that place them. The plate of a player, with its name, its avatar and its crown, standing on the side of the player's cards that faces the middle of the table, is the shared `Seat`; the viewer's hand, held at the bottom left of the screen as Courtisans holds its own, is the shared `ScreenHand`, and the cards the others hold are the shared `HeldHand`, a small fan of backs in the frame of the seat like the name, each player a line from the middle of the table outward: the plate, the play area, the hand. What depends on a game's look (its pictures, its layouts, its camera) is written per game in the `board/` folder of its binding, and `template/src/components/board/` is the reference.

The tools are in `packages/table/src` and `pnpm --filter @pbgo/table test` runs their tests. The exports of `packages/table/src/index.ts` are the whole API of the package; a file can hold more than it exports, and a page says so when a piece is internal.

Hover a card of the hand to lift it, press it to play it to the middle, and change the number of players under the table.

```specimen
scene-board
```

## The building blocks

What each component is, what the engine holds of it, what the board draws, and where it stands. The ones marked "to build" are what no tool provides yet: each is a small component of its own, built one at a time and used by every game that needs it.

| Component | What it is | In the engine | On the table | Standing |
| --- | --- | --- | --- | --- |
| Card | A 3D element with a face and a back. A game gives each card a value, a power, a picture: they are its data, in its engine and its Sanity project | An opaque id in the state, the deck helpers, a view that hides what a viewer may not see | `Card`, with its states | Built: [Cards](04-cards.md) |
| Pile and deck | Cards that are drawn from, counted or named | `deck`, `draw`, `deal`, `reshuffleDiscard` | `Pile`, or a `Zone` over a pile layout | Built: [Decks and piles](06-decks-and-piles.md) |
| Zone and hand | A place where cards lie, in a layout; the viewer's hand held at the bottom left of the screen, and the cards the others hold, a small fan of backs that stands with a small round shadow | A list in the state | `Zone`, the layouts `fan`, `row`, `pile` and `grid`, `ScreenHand`, `HeldHand`, `HandShadow` | Built: [Where cards are](07-zones.md), [Layout helpers](08-layout-helpers.md) |
| Die | Some faces, a shape and a value on each face, rolled with physics | `rollDie`, `rollDice`, `rerollDice` | `Die`, `DiceTray`, `DieModel` | Built: [Dice](10-dice.md) |
| Text field | A field on the table that opens a window to write in | `cleanText`, `INVALID_TEXT` | `TextField`, `askText` | Built: [Text field](11-text-field.md) |
| Number field and choice field | A bet, a quantity, a face, an option: a field on the table that opens a window to choose, alone or with others (a bid) | `cleanNumber`, `cleanChoice`, `cleanChoices` | `NumberField`, `ChoiceField`, `ask`, `askNumber`, `askChoice` | Built: [Bets and choices](12-bets-and-choices.md) |
| Stepper | A number changed by two arrows, which repeat when held: a count, a bet, in the game's look and without a window | `cleanNumber`, the same rules | `Stepper` | Built: [Bets and choices](12-bets-and-choices.md#stepper) |
| Slider | A number in a wide range chosen by dragging a knob along a rail, or pressing the rail | `cleanNumber`, the same rules | `Slider` | Built: [Bets and choices](12-bets-and-choices.md#slider) |
| Sealed answer | A bid or a vote that is given and not yet known: a card face down at a seat, turned over together with the others | `Submissions`, `submittedFlags`, `revealSubmissions` | A `Card` at the seat of the player, face down until the view gives the answers | Built: [Bets and choices](12-bets-and-choices.md#a-bid-made-with-cards) |
| Paper | A piece of paper on the table with a few words that can be pressed: what the fields are drawn as, and a button on the table | | `Paper` | Built: [Bets and choices](12-bets-and-choices.md#fields-that-open-a-window) |
| Floor button | A button drawn flat on the table: a tinted pad with an outline whose borders lift under the pointer or the keyboard focus, for an action that has no object: Stay, Deal | `onPress`, the `disabled` state | `FloorButton` | Built: [Floor buttons](25-floor-buttons.md) |
| Hotspot | An invisible area of the table that chooses a player: it takes the pointer and the keyboard, and the cards under it glow | `onPress` | `Hotspot`, `LightPool`, the states of a `Card` | Built: [Floor buttons](25-floor-buttons.md#choosing-a-player) |
| Action label | The word that says what pressing an object does ("Draw" over the draw pile), floating above the object, facing the camera, with a small arrow that points down at it. It is pressed like the object and lit with it | `onPress` | `ActionLabel`, the `action` of a `Pile`, `pileAboveAt`, `pileFootprint`, `cardRise` | Built: [Action labels](27-action-labels.md) |
| Glide | A group of the table that glides to where it is asked to lie, with everything it holds (cards, piles, pads, words): a part of the board that makes room for another | Where a part of the table lies | `Glide`, `glideStep`, `GLIDE_RATE` | Built: [Poses and motion](05-poses-and-motion.md#a-group-that-glides) |
| Aura and light band | A glow round a zone, and a band of light that fades away from one end, drawn flat on the table for a place that is lit or a lane that is open | Whether a place can be played | `Aura`, `LightBand`, `AURA_LOOK`, `BAND` | Built: [Zone lights](29-zone-lights.md) |
| Picture | A flat image that lies on the table: a sticker, a sign, an arrow, a soft disc under a number, with a stamp that lands it with a thump | | `Picture`, `PICTURE`, `Stamp`, `STAMP` | Built: [Pictures](31-pictures.md) |
| Seat | A player's place, facing the middle of the table, and their line along its axis, turned with the seat: the plate (name, info line), the play area and the hand | The players, `waitingFor` | `Seat`, `PlayerSeat` | Built: [Seats](03-seats.md) |
| Text on the table | Words and numbers written flat | A number or a word in the view | `TableText` | Built: [Score](09-score.md) |
| Table and camera | The surface everything lies on, and the way it is seen | | `Table` | Built: [Table](01-table.md), [Camera](02-camera.md) |
| Playmat | A bounded mat laid on the table: a rounded rectangle with a rim, a picture on its face and a cloth over it, that can be rolled up and roll out | Whether the opening has begun | `Playmat`, `PlaymatProps`, `PlaymatCloth`, `PLAYMAT`, `Unroll` | Built: [Playmat](01-table.md#playmat) |
| Piece and stack | A token, coin, tile, cube, pawn or meeple: a shape, a colour, pictures and a place that changes; pieces of one kind in a pile | A place in the state, a count | `Piece`, `Stack`, `PieceModel` | Built: [Pieces](13-pieces.md) |
| Counter | A number that goes up and down: life, coins, points. It counts to each new value and shows what changed | A number in the state, `changeCounter` | `Counter`, alone, written on a piece or beside a `Stack` | Built: [Counters](14-counters.md) |
| Staging | What a board does with time on the table: a sequence of states that plays on a clock (the end of a game), something that comes onto the table, and the dark that makes one thing stand out | The phase of the game, the results | `useSequence`, `Appear`, `Veil` | Built: [Staging](30-staging.md) |
| Track | A row of spaces that a marker walks along: a score track, a board that runs round, the steps of a climb | A position in the state for each marker, `moveAlong` | `Track`, `TrackMarker`, and the helpers that lay the spaces out | Built: [Tracks](15-tracks.md) |
| Board | A grid of squares or hexagons whose cells can be pressed, with the pieces on them | `squareBoard`, `hexBoard`, and the searches `reachable`, `shortestPath`, `regionOf`, `lineBetween`, `rayFrom` | `Board`, `squareCells`, `hexCells`, and a `Piece` or a `TrackMarker` on a cell | Built: [Boards](16-boards.md) |
| Cup | A cover that hides dice, is shaken and slammed down, tilted to be looked under, lifted away, or tipped to pour them out | A hidden roll: the roll kept in the state, a view that hides it | `Cup`, and the `Die`s under it or thrown from it | Built: [Cups](17-cups.md) |
| Bag | Tokens of several kinds that are drawn at random without being seen | A count for each kind, `drawFromBag`, `bagSize` | `Bag`, and the `Piece`s that come out of its mouth | Built: [Bags](18-bags.md) |
| Timer | A clock that ends a step: the time left is shown, and at the deadline the game plays for whom it waits for | A `Timer` in the state, `begin`, `nextDeadline` and a system action | `Timer`, an hourglass | Built: [Timers](20-timers.md) |
| Drawing | Strokes a player draws on a sheet of paper and the others see: lines of points in a colour and a width | `cleanStroke`, `addStrokes`, `undoStroke` and the shared codes `INVALID_DRAWING` and `DRAWING_FULL` | `Sketch` | Built: [Drawing](21-drawing.md) |
| Map | Places joined by roads: the cities and routes of a map, the corners and sides of a board where a settlement stands and a road runs | `graph`, `cornerGraph`, `longestTrail`, and the searches of the boards along its roads | `RoadMap`, `hexPoints`, `squarePoints`, `edgePlace` | Built: [Maps](22-maps.md) |
| Sheet | Paper with boxes that players mark and fill: the scorecard of a dice game, the sheet of a roll-and-write. The boxes that can be chosen are ringed, and pressing one names it | An array of what each box holds, and `cleanChoice` for the box a player names | `Sheet`, `gridCells`, `cellAt` | Built: [Sheets](23-sheets.md) |
| Tiles | A thing with an edge on each side, laid next to the others where the sides match, in one of its turns: the tiles of Carcassonne, dominoes. The roads and cities of the whole layout are joined across them | The tiles that are laid as `{ at, tile, turns }`, `tiling`, `placements`, `turnEdges`, `distinctTurns`, `features` | `Piece` of the model `square` or `hex`, `tileYaw`, a `Board` over the free cells, `anchor` and `opacity` | Built: [Tiles](24-tiles.md) |
| Drag | Picking a card or a piece up and dropping it on a zone or a cell | Nothing new: a drop is an action, checked like a click | `draggable`, `dropOn` and `onDrop` of `Card` and `Piece`, `DropZone`, `useDrag`, and `drops` of a `Board` | Built: [Dragging](19-dragging.md) |
| Sound | The effects a game declares and the moments they play at: a card under the pointer, pressed, flying off and landing, and a line of the log that no card shows | Nothing: the log says what happened | `Card`, `useLogSounds`, `SHARED_EFFECTS` of core | Built: [Sounds](28-sounds.md) |

## The pages

- [Words and names](00-words-and-names.md): what sits in what on a board, and the word each part goes by.
- [Table](01-table.md): the canvas, the lights, the endless surface, the playmat laid on it, the share photo and the coordinates.
- [Camera](02-camera.md): the settings, the entrance, the rig.
- [Seats](03-seats.md): the ring of seats around the table, each facing the middle, the plate of the player who sits at one (name, avatar, crown, score), standing above their play area and their hand on one line along the axis of the seat, and the picture beside a nickname.
- [Cards](04-cards.md): a card in the state and on the table, its faces, its kinds and its states.
- [Poses and motion](05-poses-and-motion.md): where a card lies, how it gets from one pose to another and where it starts from.
- [Decks and piles](06-decks-and-piles.md): drawing, dealing and reshuffling in the engine, and the pile on the table.
- [Where cards are](07-zones.md): the places of a card, the hand on the screen, the hands the others hold and the zones that lay cards out.
- [Layout helpers](08-layout-helpers.md): `fan`, `row`, `pile`, `grid` and `inFrame`, and the boxes that measure what a layout covers.
- [Score](09-score.md): the points during a game, and the text that shows them.
- [Dice](10-dice.md): a roll of the seeded stream in the engine, and a die of any shape and values that rolls with physics onto the number on the table.
- [Text field](11-text-field.md): the text a player writes, cleaned and bounded in the engine, a field on the table that opens a window to write in.
- [Bets and choices](12-bets-and-choices.md): a number or an option a player names, checked in the engine, fields on the table that open a window to choose and the windows themselves, and the game's own pieces to ask in its look: bid cards sealed until everybody has bid, a stepper, a slider.
- [Pieces](13-pieces.md): tokens, tiles, cubes, pawns and silhouettes that stand where the state says, glide, fly and turn over, and the stacks they make.
- [Counters](14-counters.md): a number that goes up and down, kept between two ends in the engine, and counted up or down on the table with what changed floating beside it.
- [Tracks](15-tracks.md): a marker's position along a row of spaces in the engine, and the spaces, the plates and the markers that walk along them on the table.
- [Boards](16-boards.md): the cells of a grid of squares or hexagons in the engine, with who is next to them, how far they are and the way across, and the cells and the pieces on them on the table.
- [Cups](17-cups.md): a roll that is hidden in the engine by the view, and a cup on the table that covers dice, is shaken, tilted, lifted and tipped over to pour them.
- [Bags](18-bags.md): tokens drawn at random from counts kept in the state, and the bag the tokens come out of.
- [Dragging](19-dragging.md): a card or a piece picked up with the pointer and let go on a zone or a cell, and what the engine does with the drop.
- [Timers](20-timers.md): the clock of a step in the engine, a deadline the server plays, and the hourglass that shows the time that is left.
- [Staging](30-staging.md): a sequence of states that plays on a clock, something that comes onto the table, and the dark that makes one thing stand out.
- [Drawing](21-drawing.md): the strokes a player draws, kept as bounded data on a grid in the engine, and the sheet of paper that the pointer draws on and the others read on the table.
- [Maps](22-maps.md): places and roads in the engine, with the corners and the sides of a board, the longest road, and the map on the table that offers what can be chosen.
- [Sheets](23-sheets.md): boxes to fill on a sheet of paper, kept as an array in the engine, and the sheet on the table that rings the boxes that can be chosen and writes what each holds.
- [Tiles](24-tiles.md): tiles with an edge on each side, laid where the sides match in the engine, with where each one fits and the roads and cities of the whole layout, and the tiles on the table with the cells they go on.
- [Floor buttons](25-floor-buttons.md): buttons drawn flat on the table, whose borders lift under the pointer or the keyboard focus, with a keyboard stand-in and a reduced-motion state, and the invisible hotspot that chooses a player.
- [Zone lights](29-zone-lights.md): a glow round a zone and a band of light that fades away from one end, drawn flat on the table for a place that is lit or a lane that is open.
- [Pictures](31-pictures.md): a flat image that lies on the table, cut out by its texture, taking no press, and the stamp that lands it with a thump.
- [Sounds](28-sounds.md): the effects a game declares, the sounds a card makes by itself and the sounds of the lines of the log.
- [Rules of the board](26-rules-of-the-board.md): what holds for every board, whatever the game.
- [The board of a card game](32-card-game-board.md): the one board of every card game as a whole: the viewer's hand in the corner of the screen, what each player played in front of them, what is everybody's in the middle.
- [Pace](33-pace.md): how long each thing of a move takes, with the beats every board shares, a game's own values over them, and what waits for a move to end.
- [Reading a card](34-card-focus.md): a card of the table clicked to be read, held up in 3D in the middle of the screen over a darkened table and laid back by a click; a card of the hand only rises.
- [Card hints](35-card-hints.md): what a card does, told above the hand while the card is looked at or picked, in the game's words from its Sanity project.
- [Motion](36-motion.md): the one motion of every card of every game (the Supple style): how far and how fast a card rises under the pointer and once picked, its light, its flights and landings, and what changes for a visitor who asks for less motion.
- [Aids](37-aids.md): what the screen of a game shows a player to help them (the card powers, a game's own aids such as the notes of Hanabi), on until a player switches one off for themselves, for every game at once: where they switch it and where the choice is kept.
- [Moments of information](39-info-moments.md): what another player did to the viewer (a Guard's question, an Assassin, a clue), said on the viewer's screen alone in one small card: who, one fixed sentence of the game's words, and what it is about.
- [Ambience](40-ambience.md): the light of the place a game is played in, and what floats in its air.
- [Action labels](27-action-labels.md): the word over an object that says what pressing it does, with a small arrow that points down at it, pressed and lit like the object.

What no tool draws or holds yet is on [Not built yet](../03-not-built-yet.md), with what holds instead. The players and the turn are in [The game](../01-the-game/index.md).
