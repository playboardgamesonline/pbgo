# Reading a card

What is printed small on a card cannot be read at the size the card has on the table. A card **of the table** that does nothing when pressed is held up by a click: it flies out of the place it lies to the middle of the screen, big, in 3D, while the table goes dark behind it, as Courtisans holds its missions. A card **of the viewer's hand** is never held up. The rules are the same in every game (the owner's, 2026-12-14). Shared: `CardFocus` in `packages/table/src/staging/card-focus.tsx`.

## What the visitor sees

- A click on a card of the table that has no other press holds it up: the card itself (the same mesh, by its id) flies from its place to the middle of the screen, square to the viewer, and leans a little after the pointer; the table behind it is darkened by a veil (`Veil`).
- A click on it, a click anywhere else or Escape lays it back where it lies, by the same flight. The click that lays it back plays nothing.
- Nothing comes up under the pointer. A card is never previewed on hover, in any game.
- A card that goes away while it is held up (it is played, a reveal ends, it can now be pressed) is laid back by itself.

## The viewer's hand

| A card of the hand | A click |
| --- | --- |
| Can be played or picked now | Picks it: the card rises a little (the `selected` state, `lift` of the hand) and the game's next press plays it ([Card game board](32-card-game-board.md)) |
| Can do nothing now | Nothing. Under the pointer it comes forward over its neighbours (`raise` of the hand), and that is all: it is held on the screen big enough to be read already |

A card of the hand never flies to the middle of the screen, and the board never zooms one in a page element.

## Which cards of the table

| A card | A click |
| --- | --- |
| Can be played, picked or chosen now | Does that: the press of the game comes first |
| Lies face up and does nothing when pressed: a card played, the top of the discard, a card revealed, a bid shown, a teammate's card | Holds it up |
| Lies face down with nothing to read | Nothing |

A game whose faces read at the size of the table (a number, a suit) need not hold its cards up: Skyjo, Flip 7, Odin.

## In a board

The scene keeps the card held up in its own state, keeps the card in its zone meanwhile `hidden` under another key (so that the card with its id leaves the zone and comes back to it: the table remembers where a card was by its id), and mounts `CardFocus` once. As in Trio's board:

```tsx
const [focus, setFocus] = useState<Face | null>(null)
const zoom = (face: Face) => () => setFocus((now) => (now?.id === face.id ? null : face))
const held = (face: Face, card: ZoneCard): ZoneCard => (focus?.id === face.id ? { ...card, key: `held-${face.id}`, id: undefined, hidden: true } : card)
// laid back when it no longer lies face up on the table
if (focus && !zoomableIds(drawn).includes(focus.id)) setFocus(null)

<Zone cards={trios.map((face) => held(face, { key: `card-${face.id}`, id: `card-${face.id}`, front, back, onPress: zoom(face) }))} />
<CardFocus card={focus ? { id: `card-${focus.id}`, front: faces.face(focus.number), back: faces.back } : null} size={CARD_SIZE} onClose={() => setFocus(null)} />
```

| `CardFocus` takes | Role |
| --- | --- |
| `card` | `{ id, front, back }`: the id the card has on the table, and its two faces; `null` when nothing is held up |
| `size` | The size of the game's card |
| `onClose` | Lays it back: a click on it, anywhere else, or Escape |

`CARD_FOCUS` holds its look: `size` (the card's height, a share of the picture's half height), `y` (how high its middle stands), `tilt` (how far it leans after the pointer) and `veil` (how dark the table goes). `Card` takes `hidden`: it keeps its slot, is not drawn and takes no pointer.

## Rules

- Only a card of the table is held up, never a card of the hand.
- A card held up keeps its press for the game: `onPress` holds it up only while the card has nothing else to do.
- Before a move is sent, the board lays the card back.
- A board writes no focus of its own and no page lens. What a game's cards need and `CardFocus` lacks is added here. The page lens of core (`Lens`, `toggleZoom`) is left for Love Letter until its board moves to `CardFocus`, and goes then.
