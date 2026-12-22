# Ambience

The light of the place a game is played in, and what floats in its air: the panes of a tall window, the moon through leaves, a ship's lantern, a lamp, a pattern cut out of the game's own cards. Try them in the [ambience lab](/docs/playground/ambience), on the real board of each live game: its engine, its layout and its cards, at any number of players. On production the boards of the lab are for the gamemaster, signed in.

## The rules

- **On the cloth and on the cards.** The light multiplies the cloth, as a real light does, so the motif shows through. It lies on the cards of the table too, as much as `cards` says: a card is darker out of the light and never brighter in it, so a white face never burns. The viewer's hand, held at the screen, stays as it is.
- **Slow.** Nothing comes round to where it was at a pace the eye can learn. A player who looks for it sees it, one who plays does not.
- **One place for each game, and its own.** Two games do not share a pattern. A pattern that shows something (lace, leaves, letters) is cut out of the game's own pictures, never drawn for it. The place is the game's world, and its light never says anything of the game: no change of light for a turn or a round.
- **Less motion.** A visitor who asks for less motion has the light, still, and nothing that floats.
- **A device that cannot keep up** loses the rays first (`FRAME_BUDGET`).
- **Laid for the game's own table.** The light is placed on the board as the game lays it, at its smallest and its largest number of players, never on an invented one.

## Using it

```tsx
<Table surface={surface} vignette={TABLE_VIGNETTE} ambience={AMBIENCES.ship}>
```

| Place | The light | In the air |
| --- | --- | --- |
| `window` | Two tall windows, their panes across the table, that dim when a cloud goes by | Dust, which shines where it crosses the light |
| `garden` | The moon through two layers of leaves that slide over each other | Fireflies |
| `ship` | A lantern that swings, the bars of its cage across the table | Dust |
| `hearth` | A fire at one side of the table, which trembles | Embers |
| `water` | The net of light under moving water | Nothing |
| `lamp` | One round, steady pool, under a lamp hung over the table | Nothing |
| `blinds` | The street at night through the slats of a blind | Dust |
| `glass` | Leaded glass, whose panes are not all as clear | Nothing |
| `cutout` | The sun through a pattern of the game itself | Dust |
| `snow` | A pale sky through branches | Snow |

A game takes a place as it is, or with settings of its own: `{ ...AMBIENCES.window, color: "#ffd0a0" }`.

| Setting | What it is |
| --- | --- |
| `light` | What the light passes through: `none`, `window`, `leaves`, `lantern`, `water`, `hearth`, `lamp`, `blinds`, `glass`, `cutout` |
| `color`, `strength` | The colour of the light, and how much brighter the cloth is in it (at 1 twice as bright, at 2 four times, for a very dark cloth) |
| `cards` | How much the light lies on the cards too, 0 to 1 |
| `size`, `x`, `z`, `angle` | How wide it lies, where, and how far it is turned |
| `sway`, `speed` | How much it moves, and how fast: 1 is the kit's own |
| `rays` | How much of the light is seen in the air, 0 to 1 |
| `motes`, `count`, `glow`, `moteSize`, `moteColor` | What floats (`none`, `dust`, `embers`, `fireflies`, `snow`), how many, how bright, how big, and its colour |

## A pattern of the game

The light `cutout` passes through a picture of the game's Sanity project, most often the back of its cards, read as a plate cut out of card: the lace of Trio's back is a paper banner hung in the sun, the back of Courtisans a stained glass window. The board says how its picture is read (`cutout` of `Table`), and the picture is loaded only by a table with this light.

```tsx
const CUTOUT: Omit<Cutout, "url"> = { ink: "light", levels: [30, 70], open: "ground", layout: { kind: "row", across: 3, tall: 0.42, gap: 0.06 }, around: true }

const cutout = useMemo(() => ({ ...CUTOUT, url: catalog.backUrl }), [catalog.backUrl])
<Table cutout={cutout} ambience={AMBIENCES.cutout}>
```

| Field | What it is |
| --- | --- |
| `ink`, `levels`, `reach`, `crop` | Which pixels are the pattern, as for the motif of a table, and the part of the picture that is read |
| `open` | What the light passes through: the pattern (`ink`), or what is around it (`ground`) |
| `layout` | `row`: copies side by side, once on the table. `tile`: copies that cover it |
| `around` | For a row, whether the light also falls around the copies |
| `panes` | How much less light the dark parts of the picture let through, 0 to 1 |

## How it is drawn

Three or four draws of the graphics card, and no work for the page on a frame. The shapes of the light are painted by arithmetic (`gobo`), with no picture to load but the game's own for a `cutout`, and its movement is a few slow waves (`swayAt`). The cards read the same light in their own material (`TABLE_LIGHT`).
