# Turn banner

The turn banner is the text of the information column, at the right of a game's screen ([Screens and game flow](01-screens-and-game-flow.md#the-information-column)), or at the top left of a window too small for the column. It is laid straight on the table: whose turn it is (without the column only: in it, the crown of the players' list says it), the information of the turn, then the log. One component of core draws it for every game, `Ticker` (`packages/core/components/game/ticker.tsx`), so its look is set once, there, and never in a game. The banner below is the games' own markup (`TickerView`), with made-up lines.

```specimen
turn-banner
```

## The lines

The head of the banner is one block: the picture of the player whose turn it is, ringed in their colour, with the turn line and the information of the turn beside it. The picture says whose turn it is before a word is read. Under it runs a hairline in that player's colour, drawn anew when the turn changes. In the column the picture, the turn line and the hairline are not drawn while somebody plays: the crown that turns beside a player of the list says it ([Turn crown](01-screens-and-game-flow.md#turn-crown)), the line is read out alone, and the information of the turn stands over the players, where it never moves, and the lines of a table where nobody plays (it opens, a round is over) stand between the players and the log. The log follows, quieter, its older lines fading.

The font is the game's own (`font-display` for the turn line, the body font under it); the sizes, the weights and the spacing are the kit's, the same in every game. The text has no shadow.

| Line | Look |
| --- | --- |
| Whose turn | The player's picture, then a sentence in sentence case, semibold, the player's name in their colour |
| Information of the turn | Under the sentence, rows side by side: a pictogram, a quiet label, the value in semibold |
| Hairline | One pixel, from the player's colour to nothing |
| Log | A step smaller; the last turn strong, the older ones fainter, each behind a thin bar in its player's colour |

## What to do is not written

A game is made for players who know its rules. The banner never tells the viewer what to do: what can be played lights up on the table, and that is the instruction. The sentence a game gives (`prompt`) is for visitors who do not see the screen: it is read out when it changes and not drawn. One exception, the owner's: Courtisans draws it under the main line (`showPrompt` of `Ticker`), because players watched in replays did not find that a turn is three cards, one in each kind of zone. It is one line (the narrow column alone may set the longest of them on two), and names only the zones left in the turn ("Your domain · the Queen's table"), with no verb and no advice; no other game draws its prompt.

## The information of the turn

Under the turn line, a game says what holds for everybody this turn or this round: the number of the round, what ends the game.

**The banner says only what the table does not show.** A count that lies on the table as tokens, a card or a counter is not said again here (the weather card of Galèrapagos lies face up on the table, so the water of the round is read there), and what is about one player goes on that player's plate. A game with nothing to say gives nothing.

| Game | What its banner says |
| --- | --- |
| Flip 7, Skyjo | The round, the score that ends the game |
| Skull King | The round out of ten |
| Odin | The deal, the goal, the colours out of the deal |
| Hanabi | The turns left, in the last round |
| Time Bomb | The round, the cuts left, the viewer's own wires |
| Love Letter | The round, the tokens to win |
| dnup | The round, the goal |
| Flip 7: With a Vengeance | The round, the score that ends the game (Flip 7's rows) |
| Trio | The mode of the game |
| Courtisans | Nothing; its prompt is drawn on one line behind the back of a card (`promptPicture`), naming who still gets one: "You · the Queen · an opponent" |

Two pieces make it, given to `Ticker` as its `status`:

- **The reference row**, `TurnInfo` (`packages/core/components/game/turn-info.tsx`): quiet words and a value in the game's accent, with one picture of the game's own at the head of the first (`picture`: the back of its cards, a token, a face), never a pictogram of the platform's. It covers what nearly every game says (the round, the goal). The words are the game's, from its Sanity project: the row takes the game's sentence and its values (`text="Round {number}"`, `values={{ number: 3 }}`) and cuts it at the values, so that a language that puts the value first reads right. The rows of a game stand on one line (`OneLine`), in its title font: a line longer than the column shrinks a little and is never cut, so a game says there only what counts in it.
- **A component of the game's own**, beside the rows, when a row cannot say it: the colours out of a deal as dots, a gauge. It keeps the scale of the rows, with `TurnInfoLabel` for its quiet words and `TurnInfoValue` for what is strong.

## The log

Each game writes the sentences of its log itself, from its own events and in its own words. Its look is the kit's.

The newest turn is on top, and the older ones fade. A turn of one move is one line: the player's name, what they did. A turn of several moves names the player once, then lists the moves under the name in the order they were played, behind one bar in the player's colour as tall as the turn. While a turn goes on, each new move is added at its foot. No picture is repeated in the log: the head and the list of the players have them.

In the information column the log is 16rem high at the most, a few turns, and scrolls. In a window too small for the column, at rest it is as tall as its last few turns, or its last lines in a small window (`snug`) and at a table of three, whose player on the left sits right under it. It opens under the pointer or the keyboard, and scrolls.

## While nobody may play

Whose turn it is waits for the table (`usePlayHeld`), like the crown and the sound of the turn: from the opening to the last card dealt, the banner says that the game is getting ready (`waiting`), and while a round is put away and the next one dealt it stays on the round that is over.
