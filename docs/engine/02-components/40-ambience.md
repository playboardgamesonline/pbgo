# Ambience

The light of the place a game is played in, and what floats in its air: the panes of a tall window, the moon through leaves, a ship's lantern, a hearth, water, snow. Try them in the [ambience lab](/docs/playground/ambience), on the real board of each live game: its engine, its layout and its cards, at any number of players. On production the boards of the lab are for the gamemaster, signed in.

## The rules

- **Under the cards.** The light lies on the cloth and multiplies it, as a real light does, so the motif shows through. The cards keep their own light and stay the brightest things of the table.
- **Slow.** Nothing comes round to where it was at a pace the eye can learn. A player who looks for it sees it, one who plays does not.
- **One place for each game.** The place is the game's world, and its light never says anything of the game: no change of light for a turn or a round.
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
| `snow` | A pale sky through branches | Snow |

A game takes a place as it is, or with settings of its own: `{ ...AMBIENCES.window, color: "#ffd0a0" }`.

| Setting | What it is |
| --- | --- |
| `light` | What the light passes through: `none`, `window`, `leaves`, `lantern`, `water`, `hearth` |
| `color`, `strength` | The colour of the light, and how much brighter the cloth is in it (at 1, twice as bright) |
| `size`, `x`, `z`, `angle` | How wide it lies, where, and how far it is turned |
| `sway`, `speed` | How much it moves, and how fast: 1 is the kit's own |
| `rays` | How much of the light is seen in the air, 0 to 1 |
| `motes`, `count`, `glow`, `moteSize`, `moteColor` | What floats (`none`, `dust`, `embers`, `fireflies`, `snow`), how many, how bright, how big, and its colour |

## How it is drawn

Three draws of the graphics card, and no work for the page on a frame. The shapes of the light are painted by arithmetic (`gobo`), with no picture to load, and its movement is a few slow waves (`swayAt`).
