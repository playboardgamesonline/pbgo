# The games on the kit

Which blocks of the kit each game reads. A block that a game does not read yet is work to do on that game, not a choice of the game: the kit is the same for all. "n/a" is a block the game has no use for.

| Game | Banner rows | Break between rounds | Pace | Reading a card | Whole games with `simulate` | Hand on the screen | Held hands | Seat angles of the kit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Courtisans | n/a | n/a | its own | n/a | yes | yes | yes | no |
| Flip 7 | yes | yes | yes | n/a | yes, and on the clock | n/a | n/a | no |
| Skyjo | yes | yes | yes | n/a | yes, and on the clock | yes | n/a | no |
| Love Letter | yes | yes | yes | page lens until its board moves | yes, and on the clock | yes | yes | no |
| Time Bomb | yes | n/a | yes | n/a | yes | n/a | n/a | no |
| Odin | yes | yes | yes | n/a | yes, and on the clock | yes | yes | yes |
| dnup | yes | yes | yes | n/a | yes, and on the clock | yes | yes | no |
| Hanabi | yes | n/a | yes | yes | yes | yes | no | no |
| Trio | yes | n/a | yes | yes | yes | yes | yes | yes |
| Skull King | yes | yes | yes | yes | yes, and on the clock | yes | yes | yes |
| Flip 7: With a Vengeance | yes | yes | yes | n/a | on the clock | yes | n/a | yes |

## The columns

| Column | The block | Read as | Page |
| --- | --- | --- | --- |
| Banner rows | The info of a turn as rows of the banner, an icon, a label and a value | `TurnInfo` of core | [Turn banner](../design/04-in-game/09-turn-banner.md) |
| Break between rounds | The rest of six seconds after a round, ended by the clock, which deals | `startBreak` in the engine, `rest` of the `Ticker` | [The break between two rounds](02-components/20-timers.md#the-break-between-two-rounds) |
| Pace | The beats every board shares | `PACE` in the game's `pacing.ts` | [Pace](02-components/33-pace.md) |
| Reading a card | A card of the table clicked to be read, in 3D | `CardFocus` of the kit | [Reading a card](02-components/34-card-focus.md) |
| Whole games with `simulate` | The kit's driver of a game played at random, and once more on the server's clock | `simulate` in `simulation.test.ts` | [Whole games](04-build-a-game/07-testing.md#whole-games) |
| Hand on the screen | The viewer's hand held at the bottom left of the screen | `ScreenHand` | [The hand on the screen](02-components/07-zones.md#the-hand-on-the-screen) |
| Held hands | The other players' cards as a small standing fan of backs | `HeldHand` | [Held hands](02-components/07-zones.md#held-hands) |
| Seat angles of the kit | Where the seats stand, by number of players; "no" is a variant of the game | `SEAT_ARCS` | [The angles of the kit](02-components/03-seats.md#the-angles-of-the-kit) |

## What is left

- Courtisans is the oldest board. Its banner has no row: the game has no round and nothing to say that the table does not show. Its beats are its own, the opening above all (the mat unrolls, the hands are dealt, the missions come last), and are gathered in its `pacing.ts`; none is a beat of the kit's `PACE`.
- Hanabi draws the other players' hands face up, as the game asks, with a zone of its own and not `HeldHand`.
- The seat angles of the kit are read by Odin, Trio, Skull King and Flip 7: With a Vengeance. The other boards have a variant of their own, and a new game may bring another ([Variants](02-components/03-seats.md#variants)).
- Time Bomb deals inside the move that ends a round and has no break: its flow is its own.

When a game moves onto a block, its row changes in the same pull request.
