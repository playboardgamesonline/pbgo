# Versions

The engine is what every game shares: the engine kit (`@pbgo/engine-kit`), the table (`@pbgo/table`) and the code of `@pbgo/core` that runs them. It has one version, `ENGINE_VERSION` of `@pbgo/engine-kit`. The rules of one game are not part of it.

## The four numbers

| Number | Goes up when |
| --- | --- |
| **0**.6.0.1 | The engine is ready to be called stable (1), then when the contract changes in a way that every game has to follow |
| 0.**6**.0.1 | The kit gains a piece or a capability that games can use |
| 0.6.**0**.1 | A piece that exists behaves in another way, in every game that has it |
| 0.6.0.**1** | A correction, with nothing new to learn |

When one goes up, the ones after it go back to 0. A pull request that changes the kit moves the number and adds what it brought at the top of the list below; a test keeps the two together (`version.test.ts`).

## v0.14.0.0

- **A hole in the table**: `Sinkhole` opens under a card or a disc that leaves the game, lets it fall and closes over it ([Staging](02-components/30-staging.md)).
- **A long bet stays between the corners**: past nine numbers the row of `BetMoment` takes smaller buttons, then two lines, and no longer covers the logo or the list of the players on a tablet or a phone ([Bet moment](../design/04-in-game/11-bet-moment.md)).

## v0.13.1.0

- **A table that stays sharp**: fewer pixels are drawn only on a device that stays slow, and only where that makes it faster. A browser that saves the battery no longer blurs the cards for the rest of the game ([The table](02-components/01-table.md)).

## v0.13.0.0

- **Who says something of a thing on the table**: `AvatarGroup` floats the avatars of the players over it, overlapping when they are several ([Seats](02-components/03-seats.md)).
- **A button that comes up over a thing**: `TagButton` is a pill with its words over a card or a pile that was pressed, for an action asked twice ([Floor buttons](02-components/25-floor-buttons.md)).
- **Two lines in a round button**: a `word` of two or three words is set in two lines ("END / TURN").

## v0.12.0.0

- **A coloured edge for the cards**: `edge` of the body of a `CardLook` draws the edge of every card in one colour, so that the cards of a pile are told apart when their faces are dark to their borders. A game that gives none looks as before ([Cards](02-components/04-cards.md)).

## v0.11.0.0

- **A break as long as what it shows**: `countSeconds` of the `rounds` of a flow can be worked out from the state, and `readSeconds` is a game's own time to read a round, none when its board shows the next one by itself ([The flow of a move](01-the-game/15-the-flow.md)).

## v0.10.0.0

- **A game with no turns**: `turns={false}` of `GameHud` leaves the crown out of the list of the players, and `turnMarker` of a seat shows a picture of the game over a player who asks for something, such as a raised hand.
- **The end of a round in the game's words**: `line` of the ticker's `rest` says more than that the round is over ("Level 3 cleared").
- **A count before everybody plays**: `Countdown` (`@pbgo/core/components/game/countdown`) counts 3, 2, 1 big in the middle of the board, up to the deadline of the engine's clock.
- **Buttons of the hand that stand out**: a round `HandAction` can wear a cut-out `picture` of the game or a short `word` over its faint disc, `pale` makes that disc white, `lit` makes it breathe while it waits for the viewer, and `beside` lays buttons side by side.
- **Room between round buttons**: `apart` of the settings of a `HandAction` is the gap between two of them side by side.
- **The letters a title font does not have**: `--font-title-rest` of a game's styles names the font that stands behind an uploaded one, for its accents.
- **A table out of the world**: the place `trance` is a soft glow whose faint rays drift slowly, with a few stars and bubbles in the air, over a night sky of slow clouds in the cloth (`sky` of an ambience) ([Ambience](02-components/40-ambience.md)).
- **A table that wins together**: the camera no longer turns to the side when the winners sit across from one another.

## v0.9.0.1

- **The length and the undo, checked**: a game whose definition has no `goalFor` or no `takeBack` fails the test of the boards and `pnpm check:game`, unless it says why ([What every game does](04-build-a-game/11-what-every-game-does.md)).
- **The template** has both, with their tests.

## v0.9.0.0

- **The length of a game**: a game says what ends it at a short, a usual and a full length, `goalFor`, and a table plays the one of its speed ([Parameters](01-the-game/07-parameters.md#speed)).
- **Starting a game again**: the players of a game in play can vote for a new one from the menu, in every game.
- **A pinch zoom** no longer shrinks the board on an iPhone, and the screen of a phone stays on while a game is played.

## v0.8.0.0

- **A mark beside a name**: a plate is centred with what stands after the name when it is given its width, `trailingWidth` ([Seats](02-components/03-seats.md)).
- **A card given by a player**: a card held up can come from the hand of the player who gives it, `from` of `CardFocus` ([Card focus](02-components/34-card-focus.md)).

## v0.7.0.1

- **Round cards**: a card whose corners take the whole of a square (`radius` half of its side) is a true circle, for the discs of a game.

## v0.7.0.0

- **A light on every table**: a board that gives no `ambience` has the lamp of the house, and one that gives no `vignette` has the vignette of every table; `null` leaves them out ([Ambience](02-components/40-ambience.md)).
- **What every game does, checked**: the moments, the history told with the table, the pause between two rounds, the pack of a round and the line of the turn are read in the code of each game by a test and by `pnpm check:game` ([What every game does](04-build-a-game/11-what-every-game-does.md)).
- **The template** has the break between two rounds, a moment of information and a history that waits for the table.
- **The logo of a private game**: a game with no Sanity project gives its publisher's logo in `SETTINGS_DEFAULTS`.

## v0.6.0.1

The first version with a number.

- **The flow of a move**: `defineFlow` checks and plays the moves of every game ([The flow](01-the-game/15-the-flow.md)).
- **Results**: `scoreOfRounds` and `rankedResults` for the games played in rounds ([Score](02-components/09-score.md)).
- **Tables in progress**: the stored states of every live game are replayed by a test ([State](01-the-game/09-state.md#the-tables-in-progress)).
- **The table**: one kit for the pictures, the layout and the motion of every board ([Table](02-components/01-table.md)).
- **Transitions**: the opening, the end of a round and the end of a game are the kit's ([Transitions](02-components/38-transitions.md)).
- **Events**: the log and the announcements wait for what the table shows ([Events and the log](01-the-game/12-events-and-the-log.md)).
