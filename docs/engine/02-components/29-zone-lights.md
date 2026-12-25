# Zone lights

Two lights that the table draws on its own surface, for a place that is lit and a lane that is open: an **aura**, a glow round a zone, and a **band of light** that lies on the table and fades away from one end. Both are shaders on a plane that lies flat on the table, take no click, and fade in and out as the strength a game gives them changes. A place that can be pressed is a `Hotspot` or a `DropZone` under them ([Dragging](19-dragging.md), [Floor buttons](25-floor-buttons.md)): the light says where, and the pointer is the hotspot's. The colours are the game's own; the table has none. Shared: `packages/table/src/floor/aura.tsx` and `light-band.tsx`, with what is pure in `zone-light.ts` and `zone-light.test.ts`.

Move the sliders: the glow changes strength, colour, stars and speed, and the two bands swell and fade.

```specimen
scene-zone-lights
```

## Aura

An aura is a glow round a rectangle of the table, such as the zone a player may play on, or the zone of the player who won. It is a rim of light with a slow wave and a chase of light going round it, a soft halo going out from it, and stars that twinkle along it, in a colour and a brighter colour that the game gives. It is drawn on a plane that is bigger than the zone by `AURA_SHAPE.reach` on every side, which is as far as the glow goes, and it fades out at the edge of that plane so that it has none.

| Prop of `AuraProps` | Role |
| --- | --- |
| `size` | `{ width, depth }`: the rectangle it goes round, in world units. The rim lies `AURA_SHAPE.inset` inside its edge, with corners of `look.radius` (`AURA_LOOK.radius`, 0.35) |
| `frame` | Where the zone lies and which way it faces, a `Spot` (the middle of the table, unturned, when not given) |
| `y` | How high it lies above the table (`AURA.height`): over the zone's own surface and under what stands on it |
| `strength` | How strong it is, 0 and up. 0 draws nothing and 1 is the usual glow. It settles on a new value in a fraction of a second (`AURA.settle`), and below `AURA.hidden` it is not drawn at all |
| `color`, `bright` | The colour of the glow (a warm gold), and the brighter one its rim and its stars turn to (a pale gold) |
| `additive` | It adds its light to the table (default), which a light glow needs. False lays it over the table, which a dark glow needs |
| `look` | A `Partial<AuraLook>`: how bright its `edge` is, how far its `halo` goes, how many `stars` there are, how closely they lie (`density`), how big they are (`size`), how fast it all moves (`speed`), how much the wave and the chase of light play over the rim (`shimmer`, 0 for a steady rim), how round its corners are (`radius`), an `intensity` over it all, and for a clean zone how tight the rim's glow is (`blur`, in world units), a crisp line on the rim (`stroke`, its width, 0 for none) and a flat fill inside (`fill`, its opacity, 0 for none). What is not given is `AURA_LOOK`, whose `stroke` and `fill` are 0, so a game that gives neither keeps the soft glow |

- **Strength is a state.** A game says what the aura should be (0 for a zone that cannot be played on, 0.55 for one that can, 1 for one the pointer is over), and the aura follows. It never snaps.
- **Tuning.** The look is read on every frame, so the knobs a debug panel offers for it (`AURA_FIELDS`, with `useSettings`: [Tuning](../04-build-a-game/08-tuning.md)) move it live.
- **Reduced motion.** A visitor who asks for less motion (`usePrefersReducedMotion`) gets the glow still, at its strength at once: the wave, the chase and the twinkle stop, and it does not fade in.

## The light of a zone that can be chosen

`ZoneGlow` (`zone-glow.tsx`) is an aura in the clean look of a card game (`CLEAN_ZONE`: a crisp line, a coloured fill inside, so that the zone reads as lit and not only outlined (the owner, 2026-12-13), and a tight glow, softly rounded, no halo, no stars, no shimmer: dnup's Play Areas, the owner's "luminous but clean, no big blur" of 2026-12-02) round a zone that can be chosen, whose strength is the state of the zone, the states of `Card` (`choiceGlow`: `CHOICE_GLOW.interactive` while it can be chosen, `hover` under the pointer or the keyboard focus, `pressed` while it is down, `selected` once picked, nothing in any other state) and whose colour is the game's colour of a card in that state (`UI_THEME.card`, as `useCardBlooms` reads it), its bright colour that one taken toward white. A game gives it the size, the place and the state, never a colour. It is dark while nobody may play (`usePlayHeld`: the table opens, puts a round away or deals).

| Prop of `ZoneGlowProps` | Role |
| --- | --- |
| `size` | `{ width, depth }`: the rectangle it goes round, in world units |
| `frame` | Where it lies and which way it faces, a `Spot` (`hotspotOf({ frame, box })` gives it for a box of a seat) |
| `state` | The state of the zone, a `CardState`: a board says `effectiveState("interactive", touch)` with what the visitor does to the `Hotspot` of the zone |
| `y` | How high above the table it lies (`AURA.height`), under the cards that lie in it |

- **A light of the table, not of a card.** It is as strong in every game, whatever the game's cards look like: a game whose `CardLook` barely lights a card that can be chosen still shows what can be chosen. A player that can be chosen (Flip 7: With a Vengeance: their cards and their plate) is lit with it, and so is a row of cards that can be chosen one by one (its Steal, Discard and Swap: the cards of each line the viewer may take one of, round the cards alone, since a card is pressed and not the player).
- **It takes no pointer.** The `Hotspot` of the zone, or the cards in it, take it; the board passes the state.

## Light band

A band of light is a strip that lies on the table and is at its fullest at one end and fades away toward the other: the lane a card may be played along, the column of a table that is lit or put out. A light band adds its light to the table; a dark one lies over it (`additive` false) and is black or a deep colour.

| Prop of `LightBandProps` | Role |
| --- | --- |
| `frame` | Where its bright end lies and which way it runs from there, a `Spot`: along the frame's own -z, which is away from the viewer when it is not turned, so a yaw of half a turn (`Math.PI`) runs it toward the viewer |
| `width`, `length` | How wide it is along the frame's x and how long it is from its bright end to where it has faded out, in world units |
| `y` | How high it lies above the table (`BAND.height`) |
| `color`, `edge` | The colour of the band, and the colour of its two sides, a hair brighter or darker (`color` when not given) |
| `fade` | How fast it fades toward its far end: the power of what is left of its length (`BAND.fade`, 1.6). More is a shorter band |
| `strength` | How strong it is, 0 and up (`BAND.strength`, 0.85). 0 draws nothing, and it settles on a new value in a fraction of a second (`BAND.settle`) |
| `pulse`, `speed` | How much it swells and dims, as a share of its strength (`BAND.pulse`, 0.15), and how fast, in radians a second (`BAND.speed`, 1.6): `bandTarget` |
| `additive` | It adds its light to the table (default). False lays it over the table |

- **Steady for a visitor who asks for less motion.** The pulse stops and the band takes its strength at once.
- **A band takes no click.** A lane that can be pressed is a `Hotspot` over the band, and the game raises the band's `strength` when the pointer is over it, so the light and the pointer are two things the game joins.
- **Both are flat.** They lie a hair over the table (`AURA.height` and `BAND.height`, 0.014), over the surface's pool of light and under the cards, which rest at `RESTING_HEIGHT`, so a card is never hidden by its own light. A light that lies over a bounded mat laid on the table (a playmat) is given a `y` above its thickness, and one that is to lie over the cards, a `y` above them.

## Limits

- The glow of an aura is a function of the distance to a rounded rectangle, so the zone it goes round is a rectangle, not an outline of any shape, and it lies flat. A glow round a card is the card's own state ([Cards](04-cards.md)), and a pool of light with no card in it is a `LightPool` of a hotspot.
- The stars are on a jittered grid in the zone's own frame and twinkle with the clock, so two auras of one look are the same stars.
- Neither takes a texture: the look is made of the shader's own functions and the colours, so a change of the game's colours is the whole of the work of dressing them.
