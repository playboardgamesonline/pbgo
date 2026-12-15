# Transitions

The big moments of a game are the same in every game, in its own colours: the opening, the end of a round, the end of the game and a moment of the game told to everyone. Their numbers are one object, `TRANSITIONS` in `packages/table/src/transitions/settings.ts`, tuned in the [transitions lab](/docs/playground/transitions) and fixed there once for all: a game never sets its own. They move in the motion language of the kit (Supple, [Motion](./36-motion.md)).

| Moment | What the table does | Kit |
| --- | --- | --- |
| Opening | What lies on the table comes in, one thing after the other: the mat unrolls (a game that has one), the draw pile drops in card by card, each in its own time, then the deal | `MatUnroll`, `dropPlan`, `PackShuffle` |
| End of a round | The table stays as it ended for a moment, the cards gather one by one, at random, into a pack; it is cut and shuffled by hand, flat (bunches from the top of two piles onto a third: no card is bent or passes through another), it goes to the draw pile, the table breathes (`roundEnd.pause`), then the next deal | `PackShuffle`, `packPlan` |
| End of the game | The camera goes to the winner's place, a little closer, and the table darkens around it; two winners who sit apart keep the camera where it is, both places lit; something falls on the winners and stays on the table: confetti, coins, petals or streamers, or fireworks for Hanabi | `WinnerCamera`, `winnersFocus`, `TableSpot`, `Confetti`, `Coins`, `Petals`, `Streamers`, `Fireworks` |
| A moment of the game | A few words in the line of "your turn", at the top, with the player's seat; never a stamp | the `turn` announcement |

A visitor who asks for less motion gets each moment at its end at once: the mat and the draw pile there, the pack on it, what falls already down, no camera move.
