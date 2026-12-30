# Ambience

The light of the place a game is played in, and what floats in its air: the panes of a tall window, the moon through leaves, a ship's lantern, palms, bamboo, the slats of a blind. Try them in the [ambience lab](/docs/playground/ambience), on the real board of each live game: its engine, its layout and its cards, at any number of players. On production the boards of the lab are for the gamemaster, signed in.

## The rules

- **On the cloth and on the cards.** The light multiplies the cloth, as a real light does, and a dark cloth sends a little of it back, so that the light is seen there too. It lies on the cards of the table too, as much as `cards` says: a card is a little darker out of the light and never brighter in it, so a white face never burns and the cards stay the brightest things on the table. The viewer's hand, held at the screen, stays as it is.
- **Natural.** The light passes through what stands in the way of a real one: a window, a blind, a tree. Never through a drawing, a logo or a card of the game: the owner refused it (2026-12-23).
- **Never water.** No reflection of water, no pool and no sea, whatever the game: the owner refused it for every table (2026-12-26). The kit has no such light.
- **Discreet.** A light is felt before it is seen (the owner, 2026-12-23). It lies large, `size` well past the table, so that a pane or a branch crosses the board rather than a whole window or plant standing on it, and out of focus (`blur`), so that its detail cannot be read. A shadow always lets light through. It is the cloth's colour that is seen first: a light close to that colour keeps it saturated, one far from it turns it grey.
- **The table is dark, the air is lit.** Out of the light the cloth is darker than its own colour (`shade`), which is what makes the light, its rays and its dust seen without a stronger light. The rays are beams told apart from one another, never a veil over the whole table.
- **One light, behind the viewer.** The light of every table comes from over it, behind the viewer and to their right (`LIGHT_FROM`): the rays, the cards and the dust are all lit from there (the owner, 2026-12-23).
- **The rays are the gobo's.** A ray is the light of the openings it passes through, so it stands over the patches it makes on the cloth. They are few, wide and faint, as the shapes on the cloth are, and it is the dust they light that shows them: out of a ray, dust is hardly seen.
- **The motif stays.** The printed motif of the table is the game's own and shows under every light: it is the shadow that gives way, larger and fainter.
- **Slow.** Nothing comes round to where it was at a pace the eye can learn. A player who looks for it sees it, one who plays does not.
- **One place for each game.** Two games that are played one after the other do not have the same shadow. The place is the game's world, and its light never says anything of the game: no change of light for a turn or a round.
- **Less motion.** A visitor who asks for less motion has the light, still, and nothing that floats.
- **A device that cannot keep up** loses the rays first (`FRAME_BUDGET`).
- **Laid for the game's own table.** The light is placed on the board as the game lays it, at its smallest and its largest number of players, never on an invented one.

## Using it

```tsx
<Table surface={surface} vignette={TABLE_VIGNETTE} ambience={AMBIENCES.ship}>
```

A table is never flat: with no `ambience` it has the lamp of the house (`HOUSE_LIGHT`), still and neutral, which suits any cloth. It is what a board has until it is given the light of its own world. `ambience={null}` leaves the light out, for a table that is lit another way.

| Place | The light | In the air |
| --- | --- | --- |
| `window` | Two tall windows, their panes across the table, that dim when a cloud goes by | Dust, which shines where it crosses the light |
| `garden` | The moon through two layers of leaves that slide over each other | Fireflies |
| `ship` | A lantern that swings, the bars of its cage across the table | Dust |
| `hearth` | A fire at one side of the table, which trembles | Embers |
| `orchard` | The round spots of the sun under a tall tree | Dust |
| `palms` | The sun through the fronds of a palm | Nothing |
| `bamboo` | The moon through a bamboo grove | Fireflies |
| `cherry` | The branches of a cherry tree in blossom, from one side | Nothing |
| `courtyard` | The late sun past a prickly pear and an agave, their middles left to the light | Dust |
| `roses` | A climbing rose: its stems, its leaves and a few open flowers | A few petals, that fall, lie a while and are gone |
| `lamp` | A lamp hung low over the middle, still: a clean pool of light, for a table whose material is what there is to see | Nothing |
| `blinds` | The low sun through the slats of a blind | Dust |
| `snow` | A pale sky through branches | Snow |
| `trance` | Nowhere: a soft glow that drifts slowly over a cloth that is a night sky (`sky`: clouds of two colours that slide over each other, small stars) | Stars that twinkle, small bubbles that rise |

A game takes a place as it is, or with settings of its own: `{ ...AMBIENCES.window, color: "#ffd0a0" }`. The lights of the live games are kept in one list, `TABLE_LOOKS` (`@pbgo/table/table-lights`), by its slug: its board lays it (`<Table ambience={tableLight("odin")}>`) and the lab starts from it. A game that is not live gives its own with `lightOf({ place: "hearth", strength: 0.3 })`, from the same file.

**A plant is few leaves, large and faint.** The lights that pass through one (`leaves`, `canopy`, `palm`, `bamboo`, `cherry`, `nopal`, `roses`) are for a game whose world has that plant, not a default. `lightOf` keeps them at least 52 wide and 3 out of focus, and at most 0.26 strong (`PLANT_SHADE`), whatever the game asks: a small leaf repeated over the table reads as a pattern, a large soft one as shade.

| Setting | What it is |
| --- | --- |
| `light` | What the light passes through: `none`, `window`, `leaves`, `lantern`, `hearth`, `canopy`, `palm`, `bamboo`, `cherry`, `nopal`, `roses`, `blinds`, `halo` |
| `color`, `strength` | The colour of the light, and how much brighter the cloth is in it (at 1, twice as bright) |
| `shade` | How much darker the cloth is than its own colour out of the light, 0 to 1. The cards are not darkened |
| `cards` | How much the light lies on the cards too, 0 to 1 |
| `size`, `x`, `z`, `angle` | How wide it lies, where, and how far it is turned |
| `blur` | How far out of focus it is, in 256ths of its size: 0 draws the panes and the leaves, 8 leaves only where the light and the shade are |
| `sway`, `speed` | How much it moves, and how fast: 1 is the kit's own |
| `rays` | The beams of the light in the air, which fan out from the near right of the table and drift slowly, 0 to 1 |
| `motes`, `count`, `glow`, `moteSize`, `moteColor` | What floats (`none`, `dust`, `embers`, `fireflies`, `snow`, `petals`, `stars`), how many, how bright, how big, and its colour |

## How it is drawn

Four draws of the graphics card, and no work for the page on a frame. The shapes of the light are painted by arithmetic (`gobo`), with no picture to load, and its movement is a few slow waves (`swayAt`). The cards read the same light in their own material (`TABLE_LIGHT`).
