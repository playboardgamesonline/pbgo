# The board of a card game

A card game has one board, whatever the game: the viewer's hand in the corner of the screen, what each player played in front of them, what is everybody's in the middle. This page is that board as a whole. Each part has its own page, linked from here, and the rules that hold for every board are on [Rules of the board](26-rules-of-the-board.md).

## The picture

```text
┌──────────────────────────────────────────────────────────┐
│ banner                 hand        hand                  │
│                        plate       plate                 │
│                        played      played                │
│        hand                                    hand      │
│        plate played       the middle    played plate     │
│                        draw    discard                   │
│                                                          │
│                           plate                          │
│ ┌──┬──┬──┬──┬──┐         played                          │
│ │  │  │  │  │  │ ✕                                       │
└─┴──┴──┴──┴──┴──┴─────────────────────────────────────────┘
  the viewer's hand, with its actions beside it
```

## Three places

A card is in one of three places, and where it lies says whose it is.

| Place | What lies there | Drawn with |
| --- | --- | --- |
| The hand | What a player holds and the others do not see | `ScreenHand` for the viewer, `HeldHand` for the others ([Where cards are](07-zones.md)) |
| A player's own space | What that player played, won or keeps: their row, their grid, their set, their bid | A `Zone` in the frame of the seat, between the plate and the hand ([Where the plate stands](03-seats.md#where-the-plate-stands)) |
| The middle | What is everybody's: the draw pile, the discard, a shared row, the trick | `Pile` and `Zone` ([Decks and piles](06-decks-and-piles.md), [A trick](07-zones.md#a-trick)) |

- A card played goes to the space of the player who played it, not to a heap in the middle, so the table says who played what without a word.
- A trick is the one thing played that lies in the middle, each card toward the seat it came from, since the cards of a trick are compared with one another.
- A card keeps one `id` from place to place, so it glides from the hand to its slot and from its slot to a pile ([Poses and motion](05-poses-and-motion.md)).

## The viewer's hand

The viewer's hand is held at the bottom left of the screen, in every card game ([The hand on the screen](07-zones.md#the-hand-on-the-screen)).

- The cards are big: a third of the height of the screen, the top three quarters of each in sight above the bottom edge (`SCREEN_HAND_SETTINGS`).
- The fan is light and opens from the middle of the hand, and the value of every card can be read at any size of hand.
- The hand is sorted, as every player sorts theirs: by colour or suit, then by value (`sortHand` of `@pbgo/table`). It is the default, with no switch and no aid. A board keeps the engine's order only where the order is part of the game: a hand whose places say what was told of each card, a hand the rules keep in one order, the card just drawn kept last.
- A card that can be played is `interactive`, the picked ones are `selected`: the table lights and lifts them ([States](04-cards.md#states)).
- The cards move as paper does: a quick, mechanical lift with a little spring, no shine and no growth under the pointer (`CardLook`, [A game's own look](04-cards.md#a-games-own-look)).

## What the viewer does

Nothing on the board is a button when an object can be pressed instead.

| The viewer wants to | They press |
| --- | --- |
| Play a card | The card, which rises a little and shows its power, then where it goes: the player it picks, or the zone it is played into, lit while the card is picked |
| Play several cards | The cards, which stay picked, then their own space, which is lit while the picked cards can be played ([Zone lights](29-zone-lights.md)) |
| Draw, or take the discard | The pile, under its action label ([Over a pile](27-action-labels.md#over-a-pile)) |
| Choose a player | That player's cards ([Choosing a player](25-floor-buttons.md#choosing-a-player)) |
| Read a card of the table that does nothing when pressed | The card: it is held up in 3D in the middle of the screen over a darkened table, and a click lays it back; a card of the hand only rises ([Reading a card](34-card-focus.md)) |
| Stay: an action about the cards in front of the player | A small round icon button on the table, just right of those cards: `LineAction` ([Beside the player's own cards](25-floor-buttons.md#beside-the-players-own-cards)) |
| Pass, turn the hand: an action with no object | A small round icon button just right of the hand: `HandAction` with an `icon` ([Beside the hand on the screen](25-floor-buttons.md#beside-the-hand-on-the-screen)) |

- There is no Play button and no word written in a zone: the light of the zone is the instruction.
- Pass is a grey cross (`TABLE_ICONS.pass`), Stay an open hand held up (`TABLE_ICONS.stay`). An icon button has no text and no rim; a word is kept for an action no icon says.
- Nobody deals. A round that ends rests for six seconds, then the clock deals the next one ([The break between two rounds](20-timers.md#the-break-between-two-rounds)).
- A zone a card is played into is wide: it takes in every card already lying there and the place the next one lands, with room all round, so that the card is seen to land inside it. A player's own space is lit the same way, the whole of it.
- The light of a zone is clean: a crisp line, a coloured fill (the inside is lit too, not only the rim) and a tight glow, softly rounded, with no halo, no stars and no shimmer (`look` of an `Aura`: `stroke`, `fill`, `blur`, `shimmer: 0`; the kit's `CLEAN_ZONE`). A player that can be chosen, in a game whose cards are barely lit, is lit the same way, round their cards and their plate, brighter under the pointer (`ZoneGlow`, [Zone lights](29-zone-lights.md#the-light-of-a-zone-that-can-be-chosen)).

## The other players

Each of the others is one line along the axis of their seat, in the frame of the seat: the plate, their own space, their hand ([Seats](03-seats.md)).

- Their hand is a small standing fan of backs that says how many cards they hold and nothing more (`HeldHand`, [Held hands](07-zones.md#held-hands)).
- A held card is 0.8 of a card that lies on the table (`HELD_CARD_RATIO`, `heldFanFor`): what is played reads first.
- The seats stand at the angles of `SEAT_ARCS`, by number of players: straight across at two, a half turn at four, a full turn at eight ([The angles of the kit](03-seats.md#the-angles-of-the-kit)), unless the table has a reason for a variant ([Variants](03-seats.md#variants)).
- A plate has on the screen the size it has at a table of six, whatever the number of players: a table of two does not have bigger names than a full one (`plates` of the `Table`, `plateScale`: [Where the plate stands](03-seats.md#where-the-plate-stands)).

## The middle

- The draw pile and the discard lie side by side in the middle, with what the rules share beside them.
- A pile writes its own count under it. A count that no player has a use for is left out (`label={false}`): the face-down discard of dnup, the draw pile of Skyjo.
- No number is written under a set that was played: the cards say their value.
- Nothing decorative lies in the middle, and there is no playmat unless the box has one ([Before the board](../04-build-a-game/04-before-the-board.md#the-table-itself)).

## The camera and the spacing

- The camera stands as near as the table allows (`fitCamera`), with the air of `TABLE_AIR` over and under the table, so that nothing presses against the top or the bottom of the window ([Fit the camera to the window](02-camera.md#fit-the-camera-to-the-window)).
- The spacing is even and judged on the screen: from the block of an opponent to the piles is as far as from the piles to the block of the viewer.
- The corner of the hand is the hand's: no plate, pile or play area lies under it at any number of players, which the board's `layout.test.ts` checks on the shapes as the camera sees them.

## What a game decides

The board above is the same for every card game. A game gives the rest:

| A game gives | Where |
| --- | --- |
| The size of its cards, their faces and their back | `textures.ts` ([Faces and textures](04-cards.md#faces-and-textures)) |
| The shape of a player's own space: a row, a grid, a set, a bid | `layout.ts`, in the frame of the seat |
| What lies in the middle | `layout.ts` |
| The colour of the table and of the lights | The game's theme ([Surface](01-table.md#surface)) |
| The radii of its ring at the fewest and at the most players | `layout.ts` (`seats`) |
| Its own values over the kit's, where its cards ask for them | `CardLook`, `heldFanFor`, `{ ...SCREEN_HAND_SETTINGS, room }` |

A look that a game wants and the kit cannot give is a knob added to the kit, with the kit's value as its default, then set by the game. A board keeps no copy of a piece of the kit to change it.
