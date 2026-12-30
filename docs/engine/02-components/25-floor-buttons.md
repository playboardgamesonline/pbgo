# Floor buttons

A floor button is for an action that has no object on the table, such as dealing or skipping: a choice between objects is made by pressing the objects ([Rules of the board](26-rules-of-the-board.md)). It is a button drawn flat on the table, not floating over it: a pad of a colour with a thin outline and its label, on the felt like a card or a plate. Deal is a floor button; Hit is not, since it has an object, the draw pile ([Action labels](27-action-labels.md#over-a-pile)), and Stay is a round icon [beside the viewer's own cards](#beside-the-players-own-cards). Its colour is a tone of the game's theme, `primary` or `neutral`, never a colour a board types ([Tones](#tones)). A player is not chosen with one: that is a [hotspot](#choosing-a-player) over their cards. At rest the pad is a tint with an outline. Under the pointer, under the keyboard focus and while it is held, its border lifts off the table: the rim rises, a soft shadow shows under it and the fill brightens. A canvas takes no keyboard, so each pad that can be pressed also puts one real, hidden button in the page, which the Tab key reaches (`useStandIn`, which a `Card` that can be pressed uses too). The table's side is `packages/table/src/floor/`: `floor-button.tsx` draws it, `hotspot.tsx` is the invisible area that chooses a player, `lift.ts` holds what is pure (how far the rim has lifted, the colours at each stage) and `lift.test.ts` tests it.

Move the pointer over the buttons, or press Tab to walk the keyboard focus through them, and Enter or Space to press. Switch them off to see them lie flat and dim.

```specimen
scene-floor-buttons
```

## The parts of a floor button

| Part | What it is | Where it comes from |
| --- | --- | --- |
| Pad | A rounded rectangle lying on the table: a tint of the tone at rest, brighter and more opaque as the rim lifts. A quiet pad, the neutral tone's, takes no colour of its own: a faint dark veil over the felt in place of a tint, which fills in a little as the rim lifts | `tone` |
| Rim | The outline of the pad. Flat and thin at rest, a raised wall with a darker side under the pointer or the focus, pressed down a little while it is held. A quiet pad's outline is soft and see-through, and shows more as the rim lifts | `rim`, the lift |
| Shadow | A soft dark spot under the rim that shows as it rises | the lift |
| Label | The words, written flat on the pad with `TableText`, which rise with the rim so the wall does not bury them | `label`, in the game's words |
| Hit area | The whole pad, invisible, what the pointer reaches | `width`, `depth` |
| Keyboard stand-in | One visually hidden `<button>` per pad that can be pressed: it takes Tab, says its name and presses with Enter or Space | `ariaLabel` or `label` |

## On the table

A `FloorButton` is shared: `packages/table/src/floor/floor-button.tsx`. The props are `FloorButtonProps`:

| Prop | Role |
| --- | --- |
| `at` | `{ x, z, yaw? }`: where the pad's centre lies and the way it faces. A pad of a seat takes the yaw of the seat |
| `width`, `depth` | The pad's size in world units, `width` along its own x axis and `depth` along its own z axis. A button is as deep as the pile it sits beside |
| `tone` | `primary` (the default) for the action that goes on, `neutral` for the quieter ones, which are drawn quiet: the outline and the lettering come from it, and the game's theme gives each its colour ([Tones](#tones)). A board types no colour |
| `label` | What is written on the pad, in the game's words and the visitor's language: the action it does. Required: a choice between objects is made by pressing the objects, not by a pad with no label |
| `labelHeight` | The size of the letters in world units (default 0.55). A label too long for the pad, a word in another language, is set smaller to fit it on one line (`fitLabel` in `lift.ts`) |
| `ariaLabel` | What a screen reader says and what the keyboard focus lands on; `label` when not given. |
| `onPress` | A click, a tap, or Enter or Space on the focused pad calls it. Without it the pad is drawn and takes no press |
| `disabled` | The pad lies flat and dim, takes no pointer and is left out of the Tab order |
| `rim` | How high the rim rises, in world units (default `RIM_HEIGHT`, 0.2) |

- **Nothing is drawn while nobody may play**: the table opens, puts a round away or deals the next one (`usePlayHeld`), and a button that says "Stop" then belongs to no turn.
- **Hover, focus and press** all lift the rim; a held press lowers it a little (`LIFT_LEVELS`, `liftTarget` in `lift.ts`). Keyboard focus shows the lift only for a focus the browser draws a ring on (`:focus-visible`), so a pointer press does not leave a pad lifted. A disabled pad never lifts.
- **Reduced motion.** The rim glides in about a sixth of a second (`stepLift`). A visitor who asks for less motion (`usePrefersReducedMotion`, as every block of the table) gets the lifted state at once, with no glide: the rim is up or it is down, never on its way.
- **Layers.** The pad lies over the mat and under the cards; the label is drawn over the pad and the rim. The hit area is a flat plane just above the table, so a card or a plate lying over a pad is pressed through only where the board lets it.
- **Spacing.** A board lays its pads out with one gap, the same between a pad and a pile, between two pads and between a pad and the next thing: `FLOOR.gap` in Flip 7's `layout.ts`. Check them with a pure test (the boxes, not a screenshot): `floorPlan` and its tests are the model.
- **Words.** Nothing is written in the block. The label and the accessible name come from the game's words ([Words and names](00-words-and-names.md)), so a pad whose word is missing reads `[missing: <key>]` on the table, as every text does.

## Beside the hand on the screen

An action that is the viewer's own and has no object (pass) can be held with their hand rather than laid on the table: `HandAction` stands a floor button up in the frame of the `ScreenHand`, just right of the hand's last card, and keeps it there as the hand grows and shrinks and the camera moves. It takes what a floor button takes (`label`, `tone`, `onPress`, `disabled`, `ariaLabel`) and what places it: the `view` the `ScreenHand` gives its children, the `count` of cards, the `card` size and the `hand` settings the hand is laid out with, and `index` for several buttons stacked upward. Its size and gaps are shares of the height a card of the hand is drawn at (`HAND_ACTION_SETTINGS`), and `handActionPlace` is the pure rule.

```tsx
<ScreenHand settings={HAND}>
  {(screen) => (
    <>
      <Zone layout={screenHandLayout(hand.length, screen, CARD, HAND)} size={CARD} cards={cards} />
      {myTurn && <HandAction view={screen} count={hand.length} card={CARD} hand={HAND} tone="neutral" label={words.pass} onPress={pass} />}
    </>
  )}
</ScreenHand>
```

An action that a glyph says better than a word (pass, turn the hand) gives `icon` to `HandAction`: the button is then a quiet round `IconButton` (a faint disc and the icon, no rim, no glow, no words; brighter and a little bigger under the pointer or the focus, sinking when pressed), and `label` is what a screen reader says. The icons are `TABLE_ICONS` (`rotate`, `pass`: a cross, `stay`: an open hand held up, Lucide's `hand`), path data of a 24 by 24 grid in the style of the platform's icons (Lucide); a game may give its own the same way. Odin's Pass and dnup's Rotate are such buttons.

```tsx
<HandAction view={screen} count={hand.length} card={CARD} hand={HAND} icon={TABLE_ICONS.pass} label={words.pass} onPress={pass} />
```

`word` puts a short word on the disc in place of the icon, two or three words in two lines ("END / TURN"), and `pale` makes the disc a clear white: The Mind's Ready and Play, The Game's End turn.

## A button over a thing that was pressed

An action that a press by mistake must not do, because it tells the others something, is asked twice: a press on the thing brings up a `TagButton` over it, a solid pill with its words that faces the camera, and a press on the pill does it. The board keeps which thing is chosen, one at a time, and a second press on the thing puts the pill away. The Game's "I'd like to play here" over a row is one.

| Prop | Role |
| --- | --- |
| `at` | The point it hangs over, and how high (`y`) |
| `label` | What it does, in the game's words; `ariaLabel` when a screen reader needs more |
| `height`, `room` | The height of the pill, and the widest it may be: longer words are set smaller |
| `fill`, `ink` | The colours of the pill and of its words, white and near black by default |

## A panel next to a player

A choice that is not one press on the table (a colour or a value told to a teammate, out of ten) can be a small panel of the page's own buttons, pinned to the point of the table it is about: `TableOverlay` draws its HTML at `at` (world units), follows the point as the camera moves, stays upright and at the size of the page, and takes the pointer, so a press on it never reaches the table under it. `anchor` says which edge of the panel the point is: `center` (default), `top` (it hangs under the point), `left` or `right` (it stands beside the point, on its right or its left), so that the panel opens away from what it is about. Near an edge of the window the panel slides back inside it, keeping `inset` pixels (12 by default) between it and the edge, so that a panel pinned to a player at the side of the screen never leaves it (`keepInside`). `name` is its `data-table-overlay`, for the browser checks. Hanabi's clue is one: the teammate is pressed (`Hotspot`), then the panel hangs from low on their hand, or beside it for a teammate at a side.

```tsx
{picked && (
  <TableOverlay at={{ x, z, y: 0.05 }} anchor="left" name="clue">
    <ClueBar ... />
  </TableOverlay>
)}
```

## Beside the player's own cards

An action about the cards a player has in front of them, and that has no object to press (stay: keep these cards), lies on the table just right of those cards: `LineAction`, a quiet round `IconButton` in the frame of the seat. The Stay of Flip 7 and of Flip 7: With a Vengeance are such buttons, with the open hand (`TABLE_ICONS.stay`).

```tsx
<LineAction frame={frameOf(line)} box={lyingBox(cards.length, line)} icon={TABLE_ICONS.stay} ariaLabel={words.stay} disabled={!canStay} onPress={onStay} />
```

- `box` is the box of the cards as they lie, in the frame of the seat: the button follows the last card as the line grows. `lineActionPlace` is the pure rule, and its size and its gap are shares of the height of a card (`LINE_ACTION_SETTINGS`).
- The layout of the game keeps the room at the end of the viewer's line free (`lineActionRoom`): a long row moves to the left, then draws its cards closer, so the button never reaches the seat beside it.
- The press reaches a little past the disc, for a finger on a phone.
- It is not there while nobody may play (the opening, the end of a round, the deal), and dim with `disabled`.

## Tones

A button has one of two tones, and the game's theme gives each its colour: `primary` for the action that goes on (Deal, Play) and `neutral` for the quieter ones (Keep, Swap). By default `primary` is the accent of the game's theme and `neutral` its text colour, which the settings change in the gamemaster, so a button follows the colours of the game without a board typing one. A game that wants others says it once, in its `UI_THEME`:

```ts
button: { primary: "accent", neutral: "#b4c6d8" }
```

The `neutral` pad is a quiet one (`floorColours` with `quiet`): it takes no colour of its own, so the table shows through it, and the colour the game gives it only tints its outline and its lettering, which are nearly white. The `primary` pad is the one that is tinted by its tone.

Each is a key of the theme (`accent`, `foreground`, `surface`…) or `#rrggbb` ([Game themes](../../design/04-in-game/03-game-themes.md)). `floorTones` gives the colour each tone stands for and `useFloorTones` reads it for the game shown. The lettering of a button is the table's, in the display font of the game (`useLettering`): a board gives no font, no weight and no colour.

## In Flip 7

| What | Where | Tone |
| --- | --- | --- |
| Stay, a round open hand just right of the viewer's own cards, on their turn ([Beside the player's own cards](#beside-the-players-own-cards)). It lies dim when the viewer holds nothing to bank | `lyingBox()` | `neutral` |
| Deal, one pad across the strip between the two piles and as deep as them, for the dealer of a round that has no clock | `floorPlan().pad` | `primary` |
| Hit is not a button: it is the draw pile, whose top card is pressed, with the word "Hit" over it | `action` of its `Pile` | |
| The area of each seat that can get the action card the viewer holds: a `Hotspot` over the cards and the plate, which lights the cards as the pointer goes over it, and a pool of light where a player has no card yet, see [Choosing a player](#choosing-a-player) | `zones()` (`growAreas` of the kit, `ZONE_PADDING`) | none: the cards are lit by the bloom of their state |

The tones are the game's `UI_THEME.button`, which the game says once ([Tones](#tones)). What the player has to do is shown by what lights up; the ticker's `prompt`, one sentence for each action card, is read out for visitors who do not see the screen, and the table writes none. The game's words for them are `hit`, `stay`, `deal`, `targetFreeze`, `targetFlipThree`, `targetSecondChance` and `targetPlayer` (the accessible name of an area).

## Choosing a player

A choice between objects is made by pressing the objects ([Rules of the board](26-rules-of-the-board.md)), and a player is chosen by pressing their cards. The area that takes the press is a `Hotspot`, which draws nothing: no pad, no rim, no tint, no light under the plate. What shows is the cards, which are in the states of [Cards](04-cards.md#states), and, in a game whose cards are barely lit, the clean light of a zone round the player (`ZoneGlow`, below).

Turn on "Choose a player" and move the pointer over a seat: its cards glow, brighter under the pointer and brightest while pressed. Turn on "Left holds no cards" to see a seat with none lit by a pool of light where its cards would lie.

```specimen
scene-seat
```

| Prop of a `Hotspot` | Role |
| --- | --- |
| `at`, `width`, `depth` | `{ x, z, yaw? }` and the size of the area in world units: the middle of the box of the player's cards and their plate on the table, the yaw of their seat, and the size of that box with a little room all round. The box is in the frame of the seat, so `at` is `pointInFrame(frame, centreOf(box))`: `hotspotOf({ frame, box })` works the three out, `<Hotspot {...hotspotOf(area)} … />` |
| `ariaLabel` | What a screen reader says and what the keyboard focus lands on ("Give the turn to Alix"); the area has no label of its own |
| `onPress` | A click, a tap, or Enter or Space on the focused area calls it. Without it the area takes no press and no pointer |
| `onTouch` | Told what the visitor does to the area (`{ hovered, focused, pressed }`) every time it changes, and `NO_TOUCH` when the area goes: the game states the cards under it from it |
| `hitY` | How high the invisible plane that takes the pointer lies (default `HOTSPOT_HIT_Y`, 0.35, a card's height): above the cards, so the whole area answers, cards included |
| `more` | Other planes that take the press as the area's own does, each from the area's centre along its own x and z, and turned (`yaw`) when it is a card's: where the camera sees a hand that stands past the area. `hotspotOf({ frame, box }, more)` places them from boxes (`seenRoom`) or cards (`seenCardsOfPoses`) of the seat's frame. They lie a hair above the area's own plane, so where one player's cards are seen they win over the room round another's |

- **The game says `interactive`, the table does the rest.** While a player can be chosen, the cards of that player are in the state `interactive`. The game keeps what the area says (`onTouch`) and gives its cards `effectiveState("interactive", touch)`: `hover` under the pointer or the keyboard focus, `pressed` while it is down. A card does not need a handler of its own: the cards lie under the area, which takes the pointer.
- **One area per player: their cards, with the plate inside.** The area holds the player's cards (the room of the biggest hand) and the plate that stands beyond them, on the side that faces the middle, in the frame of the seat, so that it is turned as the seat is, with a padding all round that stops short of the other seats, the piles and the buttons. A press anywhere in it, on a card, on the padding or on the name, chooses the player. The plate never reacts: the name and the avatar do not light up, tint or scale.
- **A seat with no card is chosen too.** A `LightPool` the size of a card, where the cards would lie, is lit in the same states, so an empty area and a full one read alike. It lies flat on the table, takes no pointer and breathes while it can be chosen.
- **A game whose cards are barely lit lights the player.** The light of the cards is the game's (`CardLook`): a card game's snappy look lights a card that can be chosen at a sixth of the table's light, with no breath, which is no light on a card of a seat far from the viewer. Such a board draws a `ZoneGlow` round each player that can be chosen, round their cards and their plate, as they lie, in the state their area's touch gives (`effectiveState("interactive", touch)`): the clean light of a zone (`CLEAN_ZONE`: a crisp line, a faint flat fill, a tight glow), as strong in every game (`choiceGlow`, `CHOICE_GLOW`: lit while the player can be chosen, brighter under the pointer or the keyboard focus, brightest pressed), in the colour of `UI_THEME.card`. A seat with no card has its plate and the place of its first card lit the same way. Flip 7: With a Vengeance does it (`playerLightBox` of its layout, the owner's ask of 2026-12-06: "when I have to target a player there should be some form of highlight"); the area that takes the press stays as it is, its plane given a `hitY` above the cards the pointer raises in that game's look (`areaHitY`: a card that rose above the plane would take the pointer from its area, and the light would go out and come back as the pointer crosses it).
- **The keyboard** reaches the area as it reaches a card that can be pressed: one visually hidden button for each, saying `ariaLabel` (`useStandIn`), and the focus counts as a touch. Reduced motion makes the states instant.
- **Colours** are the game's: `UI_THEME.card` gives each state's bloom its colour and strength, and the table has no colour of its own for a target. A board never types one.
- **Growing the areas.** An area is grown from what it must hold: `growBox(core, frame, avoid, padding)` pads the core on each side (`padBox`) as far as the room lets it, each side stopping short of `avoid`, the shapes on the table it keeps clear of (the plates of the other seats, the piles, the buttons), and the four sides giving back together at the corners; `growAreas(seeds, padding)` does it for every seat of a table and, where two areas overlap, gives back the padding of both a little at a time until they only touch, then narrows an area toward the axis of its seat, never below its plate. A seed is the seat's frame, its `core` (a function of the share of padding that is left, for a board whose core changes with it) and what it avoids. Flip 7 grows its areas this way (`zones()`); a board with room to spare can pad a box once with `padBox` and give it to `hotspotOf`, as Love Letter does (`hotspotPadding`).
- **A hand that stands is pressed where it is seen.** The cards of an opponent's hand stand up, and the camera sees them from above and from the side: at a seat at the side of the table the fan is seen leaning outward, well past the box its poses make on the table. Every area over such a hand takes it where the eye of the camera sees it, so that the hand cursor and the light come wherever the cards are on the screen, in every game. The `Table` knows its camera: `useEye()` is where its eye stands for the window the canvas has now, and `useSeenBox(poses, size, frame, y)` the box of the table that the cards cover as it sees them, on the plane of a `Hotspot` (`HOTSPOT_HIT_Y` by default; [Layout helpers](08-layout-helpers.md)). A board gives it to the area beside its own box, grown by `SEEN_PADDING` (`seenRoom`), as one of the `more` of `hotspotOf` (Love Letter's `seenHand`), or card by card when a hand turned on the table would have a loose box that reaches over the hand beside it (`seenCardsOfPoses`, Hanabi's `seenHand`); a board whose areas are only the hand builds them from the seen box itself (Trio's two ends). The cards under the area let the pointer through to it (`keepsPointer` of [Cards](04-cards.md)). Tested in each board's `camera.test.ts`: for every table and every window, the planes of two seats never meet, nor the middle.
- **Geometry.** Tested with the boxes, not a screenshot: no area overlaps another area, another seat's plate, a pile or the buttons, and an area holds its player's cards and plate (the `layout.test.ts` of Flip 7 and of the template are the models).

## Limits

- The keyboard stand-in is a DOM button placed at the pad's centre. It is hidden from the eye but not from a screen reader, which reads one entry for each pad that can be pressed. A table with many pads at once lists as many buttons.
- The drop shadow is a texture laid under the rim, not a real shadow: it does not follow the light and does not fall on other pads.
- The rim is an extruded outline whose height is scaled, so its wall is as thick as the outline: it reads as a lifted border, not as a block.
