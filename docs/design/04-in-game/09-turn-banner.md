# Turn banner

> **Proposal, not built yet.** This page is written first, for the owner to validate; the banner of the games is still the one marked "Today" below. Once it is validated, `Ticker` is changed to match and this note goes.

The turn banner is the text at the top left of a game's screen, laid straight on the table: whose turn it is, what the viewer has to do, the information of the turn, then the log. One component of core draws it for every game, `Ticker` (`packages/core/components/game/ticker.tsx`), so its look is changed once, there, and never in a game.

```specimen
turn-banner
```

## What changes

| Line | Today | Proposed |
| --- | --- | --- |
| Whose turn | Capitals, widely spaced, regular weight | Sentence case, semibold, tight spacing: a sentence, read at a glance |
| What to do | Larger than the log, close to the size of the turn line | A step smaller and quieter, right under the turn line it completes |
| Information of the turn | One free sentence in small spaced capitals ("Round 3 · First to 200") | Rows: a pictogram, a label, the value in semibold |
| Log | The size of body text, wide gaps | A step smaller, tighter, quieter than what is above it |

The four lines go from the strongest to the quietest, in the order they are read. The font is still the game's own (`font-display` for the turn line, the body font under it): the scale, the weights and the spacing are the kit's, the same in every game.

## The information of the turn

Under the turn line, a game says what holds for everybody this turn or this round: the number of the round, what ends the game.

**The banner says only what the table does not show.** A count that lies on the table as tokens, a card or a counter is not said again here (the weather card of Galèrapagos lies face up on the table, so the water of the round is read there), and what is about one player goes on that player's plate. A game with nothing to say gives nothing.

What the live games say today, and where it belongs:

| Game | In the banner today | Belongs |
| --- | --- | --- |
| Flip 7, Skyjo | The round, the score that ends the game | Banner: two reference rows |
| Skull King | The round out of ten | Banner: one reference row |
| Odin | The deal, the goal, the colours out of the deal | Banner: two reference rows and a component of its own |
| Hanabi | The turns left, in the last round | Banner: one reference row |
| Time Bomb | The round, the cuts left, the viewer's own wires | Banner: reference rows |
| Love Letter | The round, the tokens to win, "you are out" | "Out" is already on the plate: dropped from the banner |
| dnup | The round, the goal, the play area in use | The play area is lit on the table: dropped from the banner |
| Flip 7: With a Vengeance | The round, then each player's tricks and bid | Tricks and bids go on the plates |
| Trio | The mode of the game | Banner: one row |

Two pieces make it:

- **The reference row**: a pictogram, a label, a value. It covers what nearly every game says (the round, the goal). The label is the game's word, from its Sanity project; the pictogram is one of the kit's.
- **A component of the game's own**, beside the rows, when a row cannot say it: the colours out of a deal as dots, a gauge. It keeps the scale of the rows (their size, their quiet label, their strong value).

## The log

Each game writes the sentences of its log itself, from its own events and in its own words: that stays. Only its look is the kit's, and changes here.
