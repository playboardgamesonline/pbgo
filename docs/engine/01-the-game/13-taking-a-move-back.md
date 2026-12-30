# Taking a move back

In a normal game, a player who has just moved has six seconds to undo it, with a button at the top of the table, where the notices show (just under the line of one that is up), or Ctrl/⌘ Z. The engine says which moves can be undone; the platform does the rest, and a board has nothing to write.

## In the engine

```ts
/** A card played may come back to the hand while the turn goes on: once the next card is drawn, its player knows something they did not */
export function takeBack(before: State, action: Action, after: State): boolean {
  return action.type === "playCard" && after.deck.length === before.deck.length && !isOver(after)
}
```

`GAME.takeBack(before, action, after)` answers whether the move that led from `before` to `after` can be undone. A game that leaves it out has none, and says why in `GOES_WITHOUT` ([What every game does](../04-build-a-game/11-what-every-game-does.md)).

A move can be taken back when it told nobody anything that its player did not know before making it. It cannot when it:

- drew, turned over or looked at a hidden card, or drew from the stream of the game;
- made another player show something, or ended a round or a hand that shows cards;
- ended the game (`canTakeBack` refuses it whatever the game says).

| Game | Moves that can be undone |
| --- | --- |
| Courtisans | A card played, while the turn goes on |
| Dnup | Add, play, rotate, take |
| Flip 7 | Stay, give an action card |
| Flip 7: With a Vengeance | Stay, discard, steal, swap, give a card |
| Odin | Play, pass |
| Pili Pili | Bet, play a card, outside the hidden missions |
| Présages | Every choice made with cards that everybody sees, while the round goes on |
| Schadenfreude | Play a card, until the round is counted |
| Skull | Lay a disc, bid, pass |
| Skull King | Play a card |
| Skyjo | Take the discard, put a card over a face-up one, discard |
| The Game | A card laid, while the turn goes on |

Hanabi, Trio, Love Letter, The Mind and TimeBomb have none: every move of theirs tells something.

## Testing the rule

`takeBackProblems` of `@pbgo/engine-kit/testing` checks a move against what each player saw before and after it. Call it from the `onMove` of `simulate`, over whole random games, and expect no problem (`take-back.test.ts` of each game above).

## On the platform

- **Normal games only.** A ranked table offers nothing.
- **Until somebody moves.** Any write to the table ends it: a move, a vote, a player who leaves. A move that the clock or a player who left followed in the same write cannot be undone either.
- **Once.** The move played after taking one back is final.
- **Told to the others.** Every other player reads "Alex took their move back", since cards have just moved the wrong way.
- The undone move leaves the log and no longer counts for the experience of its player.

`PublicGame.takeBack` is `{ playerId, state: "open" | "taken", inMs }`: `open` is sent to the player who moved alone. The times are in `packages/core/lib/take-back.ts` (`TAKE_BACK_MS`, and `TAKE_BACK_GRACE_MS` for a press that arrives late). The server keeps the state from before the move in `game_take_back` (migration `0036`) and puts it back as a new version of the table on `POST /api/<slug>/games/<code>/take-back`.

A table therefore goes back to an earlier state under a greater `version`, and its log can lose its last lines: a board that keeps the greatest `v` it has played plays nothing again, and its cards travel back by themselves.
