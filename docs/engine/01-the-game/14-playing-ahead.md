# Playing ahead

A player who already knows what they will do can say so before their turn: they pick it, and it plays itself when the turn comes. The table goes faster and nobody waits for a move that was ready.

## The rules

- **It never leaves the player's screen.** The server learns the move when it is played, and the others see nothing before.
- **It can be put back.** The same thing pressed again puts it back, another one replaces it, and so does playing something else on the turn.
- **It waits a beat.** The move is played 0.7 s after the turn has come and the last move has been played out (`PLAY_AHEAD_BEAT`), which leaves the time to change one's mind.
- **It is dropped when the rules forbid it.** A card that no longer follows the lead suit falls back into the hand, and the player chooses as on any turn.
- **The hand has no light before the turn.** The light of a card says that it is one's turn. A card that can be picked ahead is in the state `ready`, which lies as a card at rest ([Cards](../02-components/04-cards.md#states)), and the one picked is `selected`.
- **Nothing that asks a second question.** A card that needs a target or a choice is played on the turn.

A move played ahead is a move like another: in a normal game it can be [taken back](13-taking-a-move-back.md).

## In a board

The rules of the turn (`turn.ts`) say what can be picked and when, and `usePlayAhead` of `@pbgo/core/components/game/use-play-ahead` keeps the pick:

```ts
const ahead = usePlayAhead<number>({
  phase: step.kind === "play" ? "turn" : step.kind === "ahead" ? "ahead" : "closed",
  busy: busy || sending || held,
  allowed: (card) => step.kind === "play" && step.playable.includes(card),
  play: (card) => void send({ type: "play", card }),
})
```

| Name | What it is |
| --- | --- |
| `phase` | `ahead`, the turn has not come and a card can be picked; `turn`, it is the player's turn; `closed`, neither, and what was picked is dropped |
| `busy` | The board still plays the last move out, or a move is on its way |
| `allowed` | Whether the rules allow the pick, asked on the turn |
| `play` | Sends the move |
| `picked`, `press`, `clear` | What is picked, the press that picks it or puts it back, and what drops it when the player plays something else |

Skull King has it: any card but the Tigress, who asks what she is played as.
