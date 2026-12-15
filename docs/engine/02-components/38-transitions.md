# Transitions

The big moments of a game are the same in every game, in its own colours: the opening, the end of a round, the end of the game and a moment of the game told to everyone. Their numbers are one object, `TRANSITIONS` in `packages/table/src/transitions/settings.ts`, tuned in the [transitions lab](/docs/playground/transitions) and fixed there once for all: a game never sets its own. They move in the motion language of the kit (Supple, [Motion](./36-motion.md)).

| Moment | What the table does | Kit |
| --- | --- | --- |
| Opening | A curtain in the game's colours, cartoon shading and the game's motif, is drawn aside onto the table, the foot first; the deal begins under it | `Curtain` |
| End of a round | The table stays as it ended for a moment, the cards gather into one pack, it is cut and riffled, it goes to the draw pile, the table breathes (`roundEnd.pause`), then the next deal | `PackShuffle`, `packPlan` |
| End of the game | The camera goes to the winner's place, a little closer, and the table darkens around it; two winners who sit apart keep the camera where it is, both places lit; confetti, or fireworks for Hanabi | `WinnerCamera`, `winnersFocus`, `TableSpot`, `Confetti`, `Fireworks` |
| A moment of the game | A few words in the line of "your turn", at the top, with the player's seat; never a stamp | the `turn` announcement |

A visitor who asks for less motion gets each moment at its end at once: the curtain open, the pack on the draw pile, no camera move.
