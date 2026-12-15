# Transitions

The big moments of a game are the same in every game, in its own colours: the opening, the end of a round, the end of the game and a moment of the game told to everyone. Their numbers are one object, `TRANSITIONS` in `packages/table/src/transitions/settings.ts`, tuned in the [transitions lab](/docs/playground/transitions) and fixed there once for all: a game never sets its own. They move in the motion language of the kit (Supple, [Motion](./36-motion.md)).

| Moment | What the table does | Kit |
| --- | --- | --- |
| Opening | What lies on the table comes in, one thing after the other: the cards of the draw pile fall one by one, from the bottom, at uneven intervals, straight down a tall tower onto their place, faster as they fall: unseen at the top of the tower, a quarter seen halfway, three quarters at its foot, whole once they lie (`towerOpacity`), then the deal | `dropPlan`, `towerOpacity`, `PackShuffle` |
| End of a round | The table stays as it ended for a moment, the cards fly to the middle at random moments and land scattered, each turned a little, each turning face down in its own part of the flight and leaning a little to one side as it does; the top one first, they square up into a pile, which rises and goes down onto the draw pile (no card ever passes through another), the table breathes (`roundEnd.pause`), then the next deal | `PackShuffle`, `packPlan` |
| End of the game | The camera goes to the winner's place, a little closer, and the table darkens around it; two winners who sit apart keep the camera where it is, both places lit; something falls on the winners and stays on the table: confetti, coins, petals or streamers, or fireworks for Hanabi, in the colours the game gives (`colors`, read from its own material; coins with none are gold) | `WinnerCamera`, `winnersFocus`, `TableSpot`, `Confetti`, `Coins`, `Petals`, `Streamers`, `Fireworks` |
| A moment of the game | A few words in the line of "your turn", at the top, with the player's seat; never a stamp | the `turn` announcement |

A visitor who asks for less motion gets each moment at its end at once: the draw pile there, the pack on it, what falls already down, no camera move.
