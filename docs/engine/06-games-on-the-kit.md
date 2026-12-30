# The games on the kit

Which blocks of the kit each game reads. A block that a game does not read yet is work to do on that game, not a choice of the game: the kit is the same for all. "n/a" is a block the game has no use for.

| Game | Banner rows | Break between rounds | Pace | Reading a card | Whole games with `simulate` | Hand on the screen | Held hands | Seat angles of the kit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Courtisans | n/a | n/a | its own | its own | yes | yes | yes | no |
| Flip 7 | yes | yes | yes | n/a | yes, and on the clock | n/a | n/a | no |
| Skyjo | yes | yes | yes | n/a | yes, and on the clock | yes | n/a | yes, at 4 to 6 |
| Love Letter | yes | yes | yes | yes | yes, and on the clock | yes | yes | no |
| Time Bomb | yes | n/a | yes | n/a | yes | n/a | n/a | no |
| Odin | yes | yes | yes | n/a | yes, and on the clock | yes | yes | yes |
| dnup | yes | yes | yes | n/a | yes, and on the clock | yes | yes | no |
| Hanabi | yes | n/a | yes | yes | yes | yes | its own | no |
| Trio | yes | n/a | yes | yes | yes | yes | yes | yes |
| Skull King | yes | yes | yes | yes | yes, and on the clock | yes | yes | yes |
| Pili Pili | yes | yes | yes | yes | its own, and on the clock | yes | yes | yes |
| Flip 7: With a Vengeance | yes | yes | yes | n/a | yes, and on the clock | yes | n/a | yes |
| Skull | no | yes | yes | n/a | no | yes | yes | yes |

The blocks of the feel of a game, from the same table:

| Game | Card body and motion | Dragging a card | Card hints | Aids | Sorted hand | Moments of a line | Round sweep | Opening and end of the game |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Courtisans | its own (velvet mat) | yes | yes | `card-powers` | yes | no | n/a | yes |
| Flip 7 | yes | yes | yes | `card-powers`, `discard-view` | n/a | yes | yes | yes |
| Skyjo | yes | yes | n/a | none | n/a | no | yes | yes |
| Love Letter | yes | yes | yes | `card-powers`, `guess-hints`, `unplayable-cards` | n/a | no | yes | yes |
| Time Bomb | yes | n/a | n/a | none | n/a | no | yes | yes |
| Odin | yes | yes | n/a | `unplayable-cards` | yes | no | yes | yes |
| dnup | yes | yes | n/a | `unplayable-cards` | its own (pure file) | no | yes | yes |
| Hanabi | yes | yes | n/a | `clue-notes`, `discard-view` | n/a | no | n/a | yes |
| Trio | yes | n/a | n/a | none | yes | no | n/a | yes |
| Skull King | yes | yes | yes | `card-powers`, `unplayable-cards` | yes | no | yes | yes |
| Pili Pili | yes | yes | yes | `card-powers`, `unplayable-cards` | its own (the engine sorts it) | no | yes | yes |
| Flip 7: With a Vengeance | yes | yes | yes | `card-powers`, `discard-view` | n/a | yes | yes | yes |
| Skull | yes | yes | n/a | none | n/a | yes | no | yes |

## The columns

| Column | The block | Read as | Page |
| --- | --- | --- | --- |
| Banner rows | The info of a turn on one line of the banner, a picture of the game, a label and a value | `TurnInfo` of core | [Turn banner](../design/04-in-game/09-turn-banner.md) |
| Break between rounds | The rest of six seconds after a round, ended by the clock, which deals | `startBreak` in the engine, `rest` of the `Ticker` | [The break between two rounds](02-components/20-timers.md#the-break-between-two-rounds) |
| Pace | The beats every board shares | `PACE` in the game's `pacing.ts` | [Pace](02-components/33-pace.md) |
| Reading a card | A card of the table clicked to be read, in 3D | `CardFocus` of the kit | [Reading a card](02-components/34-card-focus.md) |
| Whole games with `simulate` | The kit's driver of a game played at random, and once more on the server's clock | `simulate` in `simulation.test.ts` | [Whole games](04-build-a-game/07-testing.md#whole-games) |
| Hand on the screen | The viewer's hand held at the bottom left of the screen | `ScreenHand` | [The hand on the screen](02-components/07-zones.md#the-hand-on-the-screen) |
| Held hands | The other players' cards as a small standing fan of backs | `HeldHand` | [Held hands](02-components/07-zones.md#held-hands) |
| Seat angles of the kit | Where the seats stand, by number of players; "no" is a variant of the game | `SEAT_ARCS` | [The angles of the kit](02-components/03-seats.md#the-angles-of-the-kit) |
| Card body and motion | The thickness of a card, its landing and its turn | `CARD_BODY`, `CARD_MOTION` | [Motion](02-components/36-motion.md) |
| Dragging a card | A hand card dragged onto its zone, the click then click kept | `useHandDrag` | [Dragging](02-components/19-dragging.md) |
| Card hints | The power of the card under the pointer, above the hand | `hint` of `ZoneCard` | [Card hints](02-components/35-card-hints.md) |
| Aids | The helpers a player can switch off | `aids` of the registry, `useAid` | [Aids](02-components/37-aids.md) |
| Sorted hand | The viewer's hand in the order a player holds it | `sortHand` | [The board of a card game](02-components/32-card-game-board.md) |
| Moments of a line | Points or a pictogram that pop, a burst, a shake, a total that counts | `PointsPop`, `PicturePop`, `Burst`, `Shake`, `useCount` | [Staging](02-components/30-staging.md) |
| Round sweep | The cards of a round gathered into a pack before the next deal | `round` of `Table` | [Transitions](02-components/38-transitions.md) |
| Opening and end of the game | The opening ritual, the camera to the winners and what falls | `Table`, `celebration` | [Transitions](02-components/38-transitions.md) |

## What is left

- Courtisans is the oldest board. Its banner has no row: the game has no round and nothing to say that the table does not show. Its beats are its own, the opening above all (the mat unrolls, the hands are dealt, the missions come last), and are gathered in its `pacing.ts`; none is a beat of the kit's `PACE`. A mission is read in 3D by its own code, which `CardFocus` was drawn from, and its velvet mat keeps the cards of its own look.
- Hanabi draws the other players' hands face up, as the game asks, with a zone of its own and not `HeldHand`.
- The seat angles of the kit are read by Odin, Trio, Skull King, Pili Pili, Flip 7: With a Vengeance and Skyjo from four to six players. The other boards have a variant of their own, and a new game may bring another ([Variants](02-components/03-seats.md#variants)). No board seats its players along a rectangle yet (`seats({ shape: "rect" })`).
- Time Bomb deals inside the move that ends a round and has no break: its flow is its own.
- dnup sorts its hand in `turn.ts`, a file that the game's screen reads outside the board's chunk, so it keeps its own sort (by value, the other value, then id: the kit's rule) rather than import the kit there.
- The moments of a line are Flip 7's and Flip 7: With a Vengeance's, the two games where a line busts, stays and scores. The other games have none yet: what each would pop, burst or shake is a choice per game.

When a game moves onto a block, its row changes in the same pull request.
