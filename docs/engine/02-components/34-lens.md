# Lens

What is printed small on a card cannot be read at the size the card has on the table. A card that does nothing when pressed is read by a click: it is zoomed out of the place it lies into the middle of the screen, and a click lays it back. The lens is the same in every game. Shared: the store in `packages/core/lib/lens.ts`, `Lens` in `packages/core/components/game/lens.tsx`.

## What the visitor sees

- A click on a card that has no other press zooms it: the face comes out of the card, from where it was clicked, into the middle of the screen, over a light veil.
- A click on it, a click anywhere else or Escape lays it back where it lies. The click that closes the lens plays nothing.
- The face is the one the table painted: the same picture, the same words in the visitor's language, the same fonts.
- Nothing comes up under the pointer. A card is never previewed on hover, in any game.
- A card that goes away while it is zoomed (it is played, a reveal ends, it can now be pressed) is laid back by itself.
- A visitor who asks for less motion gets the card in the middle at once, and back at once.

## Which cards

| A card | A click |
| --- | --- |
| Can be played, picked or chosen now | Does that: the press of the game comes first |
| Lies face up and does nothing when pressed: a card played, a card of the discard, a card of the viewer's hand out of their turn | Zooms it |
| Lies face down, with something to read on its back (the notes of a card of Hanabi) | Zooms it |
| Lies face down with nothing to read | Nothing |

A game whose faces read at the size of the table (a number, a suit) has no lens: Skyjo, Flip 7, Odin.

## The card held up in 3D

A game can hold the card up on the table itself instead of the page: `CardFocus` of `@pbgo/table` (`staging/card-focus.tsx`), as Courtisans holds its missions and Love Letter holds every card it lets be read (the owner's call, 2026-12-13). The card flies out of the place it lies to the middle of the screen, big, square to the viewer and leaning a little after the pointer, while the table goes dark behind it (`Veil`); a click on it, a click anywhere else or Escape sends it back to its place.

| `CardFocus` takes | Role |
| --- | --- |
| `card` | `{ id, front, back }`, the card held up, or null. Its `id` is the card's id on the table |
| `size` | The size of the cards of the table |
| `onClose` | Lays it back |

While a card is held up, the board keeps its entry in its zone with `hidden: true` under another `key` and no `id` (a `Card` that is `hidden` keeps its slot, is not drawn and takes no pointer): the card with its id leaves the zone for the screen and comes back to it, and nothing beside it moves. `CARD_FOCUS` holds its size, its height, its lean and how dark the table goes.

What is shown to the viewer alone (a card a Priest looks at, a Baron's comparison, a Guard's question asked of them) is drawn the same way: real cards in the middle of the screen over a darkened table.

## In a board

The scene says which card with `toggleZoom`, and the HUD mounts `Lens` once. As in Trio's board:

```tsx
// scene.tsx
import { closeZoom, closeZoomUnless, toggleZoom } from "@pbgo/core/lib/lens"

const zoom = (face: Face) => () => toggleZoom({ id: face.id, face: faces.face(face.number).image as HTMLCanvasElement })

// the lens lets go of a card that no longer lies where it was zoomed from, and of any card when the board goes
useEffect(() => closeZoomUnless(alive), [alive])
useEffect(() => () => closeZoom(), [])

<Card id={`card-${face.id}`} front={faces.face(face.number)} onPress={zoom(face)} />
```

```tsx
// game.tsx
import { Lens } from "@pbgo/core/components/game/lens"

<Lens />
```

| `toggleZoom` takes | Role |
| --- | --- |
| `id` | The card: the id of a card of the view, or a name of the board's own for a card that has none (a bid card). The same id again lays it back |
| `face` | The canvas the face (or the back) is painted on. The lens is drawn in its proportions and at its pixels |
| `notes` | A canvas drawn over the face, with where it lies (`top` or `bottom`) and the share of the card's height it takes: the notes of a card of Hanabi |

| Function | Role |
| --- | --- |
| `closeZoom()` | Lays the card back: before a move is sent, and when the board goes |
| `closeZoomUnless(ids)` | Lays the card back unless it is one of `ids`, the cards that still lie where they can be zoomed |
| `useLens()` | The card zoomed, or null: for a board that draws something of its own while a card is read |

`Lens` takes one prop, `radius`, the corner of the card as CSS (`"4%"` by default; a narrow card gives two radii, `"8.5% / 3%"`).

## Rules

- The lens is a page element in the layer of the HUD, above the table and the room of the cookie banner, and no part of the scene: the store has no three.js, so a zoom never draws the board again.
- A card that is zoomed keeps its press for the game: `onPress` is the zoom only while the card has nothing else to do.
- A board writes no lens of its own and keeps no copy of this one. What a game's cards need and the lens lacks is added here.
