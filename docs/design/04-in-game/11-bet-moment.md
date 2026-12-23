# Bet moment

A bet is a moment of the game, not a button. When it is the viewer's turn to bet, a row of numbers slides down from the top edge of the screen, and the viewer presses one: the bet is made at once, with no confirmation, and the row goes back up. Nothing opens it, and no sentence says what to do: the numbers are the question. One component of core draws it, `BetMoment` (`packages/core/components/game/bet-moment.tsx`); a game mounts it in the `overlay` of `GameHud`. It is opt-in: a game that asks its bet with its own pieces on the table (Skull King's bid cards, [Bets and choices](../../engine/02-components/12-bets-and-choices.md#with-the-games-own-pieces)) does not mount it. Pili Pili is the first game that does.

```specimen
bet-moment
```

## The row

- One button per number, from the least bet to the most (`betValues(0, tricks)`), in order.
- The buttons are round and have no border: a soft disc of the table's ink, the number in the game's display font. Under the pointer and when pressed it lights in the game's accent (`primary`); the keyboard's focus is a ring.
- A number the rules forbid now (the total of the last bettor, a mission's rule) stays in its place, off (`allowed`): the row reads the same at every turn, and the viewer sees which number they may not say. It is not left out.
- `context` is an optional small figure beside the row (the total bet so far), never a sentence.
- While a move is on its way (`disabled`), nothing can be pressed.

## When it shows

- On the viewer's turn to bet only. On another player's turn there is nothing to press and nothing is drawn: the banner says whose turn it is.
- It stands over the top middle of the screen, between the turn banner at the left and the corner of the players at the right, with the header's top margin (`short` keeps it compact). The cookie banner floats over it like over the rest ([In-game rules](../01-guidelines/04-in-game-rules.md)).
- The board keeps the top of the window free for it: `headroom: betRoom(viewport.height)` (`@pbgo/core/lib/bet-room`) given to `fitCamera`, so that the row covers no player across the table, on a phone held sideways too.
- It slides down 28 px as it fades in and goes back up as it fades out (`BET_MOMENT`); under reduced motion it only fades.

```tsx
<BetMoment
  open={step.kind === "bet"}
  values={betValues(0, step.tricks)}
  allowed={step.allowed}
  disabled={sending}
  label={words.bet}
  onPick={(amount) => send({ type: "bet", amount })}
/>
```

`label` is the game's word for a bet: it names the row and each of its buttons for a screen reader ("Bet 2").
