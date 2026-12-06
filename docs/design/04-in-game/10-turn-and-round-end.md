# End of a turn and of a round

A turn and a round end by themselves. Nobody presses a button to pass the turn on, to count a round or to deal the next one: the game goes on at the pace of the table, the same in every game, and it goes on when a player is away, and when all of them are.

```specimen
round-break
```

## The end of a turn

- A turn ends with its last move. There is no "End turn" button: a game whose rules let a player stop (stay, pass) has that as a move of its own, beside the hand ([Floor buttons](../../engine/02-components/25-floor-buttons.md)).
- The table plays the move to its end first: the card lands, the pile settles. Then the turn passes, after a beat of 0.4 s in which nothing moves.
- Passing the turn is three things at once, and nothing else: the picture and the name at the head of the banner change, the crown goes to the plate of the next player, and what they can play lights up.
- "Your turn" is announced over the table only when the viewer was not looking at it: the first turn of a round, and a turn that comes back after more than 20 s. A turn that follows straight on is said by the banner and the lights alone.
- A player who is away is played for by the server after the takeover's delay, with the move the engine gives (`autoPlayFor`). The table shows that move like any other.

## The end of a round

A round ends in four beats, in this order. The engine does all of it in the one action that ends the round and the board plays it out.

| Beat | What the players see | How long |
| --- | --- | --- |
| The last move | The move that ended the round, played like any other | The pace of the move |
| The count | What the round gave, on the table: the hidden cards turn over, the cards that score light up, the points fly to the plates | The game's own, 4 s at most |
| The break | The ring at the head of the banner counts down, "Round 3 is over", and each plate shows the points of the round before the total | 6 s (`ROUND_BREAK_SECONDS`) |
| The next round | The table is swept, "Round 4" is announced, the cards are dealt, the first turn begins | The pace of the deal |

- The count is shown on the table, with the cards and the plates. There is no window of scores between two rounds: the scores line by line are a view of the end screen ([Game over](07-game-over.md)).
- During the break the plate of a player reads the points of the round, signed and big, then their total: "+18 87" (`roundPoints` of the plate on the table, [Seats](../../engine/02-components/03-seats.md#the-plate); `RoundPoints` is the same in markup). A round that gave a player nothing reads "0", dimmed. After the break the plate reads the total alone.
- The ring (`BreakRing`) takes the place of the player's picture at the head of the banner, since it is nobody's turn. It is the size of that picture, empties clockwise, and has the whole seconds left in its middle.
- The break has no button. It is long enough to read four plates and short enough that nobody waits: 6 s in every game, never an option of the lobby.
- The last round has no break and no announcement: after the count, the end screen opens.

## Who deals

- The engine deals. The action that ends a round counts it, starts the clock of the break (`startBreak(at, countSeconds)`: the count the board plays, then `ROUND_BREAK_SECONDS`) and waits for nobody; `nextDeadline` gives the end of the break with the system action that deals (`breakDeadline`), and the platform plays it ([Timers](../../engine/02-components/20-timers.md)).
- No client deals, so the next round does not depend on a tab being open: the first request that looks at the table after the break plays the deal, whoever makes it.
- The board gives the break to the banner (`rest` of `Ticker`: the round that is over and `deadlineAt`), which draws the ring and "Round 3 is over" once the count has played out. A game that has its own word for a round gives it with its number (`unit`: "Hand 3"), and the line reads "Hand 3 is over".
- A game keeps no dealer unless its rules give the dealer something to decide. Who begins the next round is the rule of the game (the winner of the last one, the next seat), kept in the state.
- The log has one line for the end of a round and one for the deal, both said by the game in its own words.

## Motion

- `calm` games fade the points onto the plates; `lively` games let them fly from the cards with a short spring. Reduced motion shows the points at once, and the ring steps once a second in place of running.
- Nothing in the break moves but the ring: the table stays as the count left it, so that it can be read.
