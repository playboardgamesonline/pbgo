# Bet moment

A bet is a moment of the game, not a button. When it is the viewer's turn to bet, a short sentence that says what is asked and, under it, a row of numbers slide down from the top edge of the screen, and the viewer presses a number: the bet is made at once, with no confirmation, and they go back up. Nothing opens it. One component of core draws it, `BetMoment` (`packages/core/components/game/bet-moment.tsx`); a game mounts it in the `overlay` of `GameHud`. It is opt-in: a game that asks its bet with its own pieces on the table (Skull King's bid cards, [Bets and choices](../../engine/02-components/12-bets-and-choices.md#with-the-games-own-pieces)) does not mount it. Pili Pili and Skull do.

```specimen
bet-moment
```

## The sentence and the row

- `prompt` is the sentence over the numbers, in the game's words and its display font, short enough for one line ("Bet the tricks you will win"). It is the same as the `prompt` of the `Ticker`, which reads it to a screen reader, so here it is only drawn.
- `airy` draws the sentence larger and lower, for a table with the room at every number of players (Skull); its camera then keeps `betRoom(viewport.height, true)`.
- One button per number, from the least bet to the most (`betValues(0, tricks)`), in order.
- The buttons are round and have no border: a soft disc of the table's ink, the number in the game's display font. Under the pointer and when pressed it lights in the game's accent (`primary`); the keyboard's focus is a ring.
- A long row (more than nine numbers, more than six in a window narrower than 80rem) takes smaller buttons, and past twelve two lines of the same length, the cross staying at the right of both. It never reaches the logo, the turn or the list of the players at its sides: it breaks into one more line instead (`BET_LINE`). A game says nothing for it.
- A number the rules forbid now (the total of the last bettor, a mission's rule) stays in its place, off (`allowed`): the row reads the same at every turn, and the viewer sees which number they may not say. It is not left out.
- `context` is an optional small figure beside the row (the total bet so far).
- `pass` is a cross at the right of the numbers, behind a thin line, for a game where the viewer may pass in place of betting (Skull): `{ label, onPress }`, pressed once.
- The button that takes a move back stands under the row while it is there (`TakeBack`).
- While a move is on its way (`disabled`), nothing can be pressed.

## When it shows

- On the viewer's turn to bet only. On another player's turn there is nothing to press and nothing is drawn: the banner says whose turn it is.
- It stands over the top middle of the screen, between the turn banner at the left and the corner of the players at the right, with the header's top margin (`short` keeps it compact). The cookie banner floats over it like over the rest ([In-game rules](../01-guidelines/04-in-game-rules.md)).
- The board keeps the top of the window free for it: `headroom: betRoom(viewport.height)` (`@pbgo/core/lib/bet-room`) given to `fitCamera`, so that the sentence and the row cover no player across the table, on a phone held sideways too.
- In a tablet held upright, whose top corners hold the turn and the players, it stands under the turn, its sentence on two lines when it is long.
- It slides down 28 px as it fades in and goes back up as it fades out (`BET_MOMENT`); under reduced motion it only fades.

```tsx
<BetMoment
  open={step.kind === "bet"}
  values={betValues(0, step.tricks)}
  allowed={step.allowed}
  disabled={sending}
  prompt={words.promptBet}
  label={words.bet}
  onPick={(amount) => send({ type: "bet", amount })}
/>
```

`label` is the game's word for a bet: it names the row and each of its buttons for a screen reader ("Bet 2").

## The sentence alone

`PromptMoment` (same file) is the sentence with no numbers, at the same place, for a choice that is made on the table and that a player would not see coming (Skull: the disc to lose). Words are never laid flat on the table for this: the camera flattens them.

```tsx
<PromptMoment open={!!moves?.discard} prompt={words.promptDiscard} />
```
