# Ambience

The light of the place a game is played in, and what floats in its air: the panes of a tall window, the moon through leaves, a ship's lantern, palms, bamboo, the slats of a blind. Try them in the [ambience lab](/docs/playground/ambience), on the real board of each live game: its engine, its layout and its cards, at any number of players. On production the boards of the lab are for the gamemaster, signed in.

## The rules

- **On the cloth and on the cards.** The light multiplies the cloth, as a real light does, so the motif shows through. It lies on the cards of the table too, as much as `cards` says: a card is darker out of the light and never brighter in it, so a white face never burns. The viewer's hand, held at the screen, stays as it is.
- **Natural.** The light passes through what stands in the way of a real one: a window, a blind, a tree. Never through a drawing, a logo or a card of the game: the owner refused it (2026-12-23).
- **Slow.** Nothing comes round to where it was at a pace the eye can learn. A player who looks for it sees it, one who plays does not.
- **One place for each game.** Two games that are played one after the other do not have the same shadow. The place is the game's world, and its light never says anything of the game: no change of light for a turn or a round.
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
| `orchard` | The round spots of the sun under a tall tree | Dust |
| `palms` | The sun through the fronds of a palm | Nothing |
| `bamboo` | The moon through a bamboo grove | Fireflies |
| `blinds` | The low sun through the slats of a blind | Dust |
| `snow` | A pale sky through branches | Snow |

A game takes a place as it is, or with settings of its own: `{ ...AMBIENCES.window, color: "#ffd0a0" }`.

| Setting | What it is |
| --- | --- |
| `light` | What the light passes through: `none`, `window`, `leaves`, `lantern`, `water`, `hearth`, `canopy`, `palm`, `bamboo`, `blinds` |
| `color`, `strength` | The colour of the light, and how much brighter the cloth is in it (at 1, twice as bright) |
| `cards` | How much the light lies on the cards too, 0 to 1 |
| `size`, `x`, `z`, `angle` | How wide it lies, where, and how far it is turned |
| `sway`, `speed` | How much it moves, and how fast: 1 is the kit's own |
| `rays` | How much of the light is seen in the air, 0 to 1 |
| `motes`, `count`, `glow`, `moteSize`, `moteColor` | What floats (`none`, `dust`, `embers`, `fireflies`, `snow`), how many, how bright, how big, and its colour |

## The ground

The table can be set on something else than the cloth of its game: `GROUNDS` in `packages/table/src/table/ground.ts` has `sand`, a beach whose sand the wind rippled, and `snow`, a field by night. A ground is a colour and a relief lit as the cloth is, so every light falls on it, and it does not carry the motif of the game. It is dark enough for the names to be read on it. The ambience lab sets it on the real board of each game; no game has one.

## How it is drawn

Three draws of the graphics card, and no work for the page on a frame. The shapes of the light are painted by arithmetic (`gobo`), with no picture to load, and its movement is a few slow waves (`swayAt`). The cards read the same light in their own material (`TABLE_LIGHT`).
