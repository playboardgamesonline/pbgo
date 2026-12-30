# Cards

A card has two sides. The engine keeps an id in one place of the state, and the table draws a `Card` with a front, a back and a pose; neither holds what the card is, which is in the game's catalogue (for the rules) and in its Sanity project (its name, its text, its picture). The table's side is shared, in `packages/table/src`; the engine's is written per game.

## A card in the state

- The state holds the id and nothing that can be looked up: no name, text, picture or colour ([Lean state](../01-the-game/09-state.md#lean-state)). In Flip 7, `ids[card]` of `State` in `games/flip-7/packages/engine/src/types.ts` is the id the card at index `card` of the catalogue holds ([Opaque ids](../01-the-game/10-views.md#opaque-ids)).
- What a card is comes from the catalogue: its index gives a face key, and `CARDS` gives the key its `kind`. In Flip 7 the catalogue is `CATALOGUE` in `games/flip-7/packages/engine/src/catalogue.ts`; Exploding Kittens builds its own from the options of the table with `buildCatalogue`. The name, the text and the picture of a key are Sanity's.
- An id is in one place at a time: exactly one in Flip 7, and one or none in Exploding Kittens, where a card set aside at setup is nowhere. `removeFrom` of the kit throws for an id that is not where it should be.
- The view names a card with a `CardFace` of the kit, `{ id, type }`, only to a viewer who may see it (`playerView` in `games/flip-7/packages/engine/src/view.ts`; [Hidden information](../01-the-game/10-views.md#hidden-information)). The cards of a hand or a deck the viewer cannot see are a count, never a list of ids: `cardCount` in the template, `handCount` and `deckCount` in Courtisans, `cards` and `deck` in Exploding Kittens.

`keyOfId`, `faceOfId` and `facesOfIds` of the kit look an id up in the catalogue and give the face the view shows for it. From `games/flip-7/packages/engine/src/machine.ts` and `view.ts`, what a card is for the rules, and a line of the view:

```ts
export function typeOf(s: Pick<State, "ids">, id: number): CardType {
  return CARDS[keyOfId(s.ids, CATALOGUE, id)]
}
// …
cards: facesOfIds(s.ids, CATALOGUE, lineOf(s, seat)),
```

## Kinds of cards

A game can hold cards of different kinds, and its board paints each kind its own way. A kind is defined in the engine or loaded from Sanity, and the view names a card by it. `@pbgo/table` knows no kind: `paintFace` and `standIn` paint what a game gives them, at the `CardSize` the game chose.

| Example | Kinds | Defined in | What the view calls a card |
| --- | --- | --- | --- |
| Flip 7 | `number`, `modifier`, `action` | `CardType` and `CARDS` in `games/flip-7/packages/engine/src/catalogue.ts` | A `CardFace` of the kit: the id and a key of `CARDS`, such as `number-7` or `freeze` |
| Exploding Kittens | `kitten`, `defuse`, `nope`, `action`, `cat` | `CardKind` and `CARDS` in `games/exploding-kittens/packages/engine/src/catalogue.ts` | A `Face` of its own, the same shape |
| Courtisans, courtiers | A family and a role | `FAMILIES`, `ROLES`, `CARDS` and `CATALOGUE` in `games/courtisans/packages/engine/src/catalogue.ts`; the pictures are in Sanity | A `VisibleCard`: the id, the family and the role; a hidden spy has no family (a `Courtier`, with all three, to its holder) |
| Courtisans, missions | A color and a `Condition` | `Mission` in `types.ts` and `MISSIONS` in `missions.ts`; Sanity holds their texts and pictures ([Game data](../01-the-game/08-game-data.md)) | The id of a mission, to its holder; to the others `null` until the game is over |
| La Plus Haute, the template's demo | A color and a value | `Card` in `template/packages/engine/src/demo/types.ts` | The `Card` itself; an opponent's hand is `cardCount` |

- The rules read the `kind` of a card and the `effect` of an action card, never the key of its face. Flip 7 and Exploding Kittens keep both in `CARDS`; Courtisans keeps the family and the role of each card in `CARDS`, under the key `cardKey` gives, and its state holds an id for each card.
- A face key is a contract: it names the card type in the catalogue, in the Studio and in the art files, and it is append only. In Sanity each kind is a document type of its own, never a `kind` field, as `CATEGORIES` lists them for Flip 7 (`games/flip-7/apps/studio/schemaTypes/constants.ts`).
- Kinds can differ in shape: Courtisans' courtiers are taller than wide and its missions wider than tall (`CARD_W` and `MISSION_W` in `layout.ts`). A `Zone` and a `Pile` take one `size` for all their cards, so cards of another shape go in a zone of their own.

## Card

`Card` is a playing card: a rounded plane with a front, a back and a thickness, and the same behaviour in every game. Shared: `packages/table/src/card/card.tsx`, with the props type `CardProps`. What differs from game to game is passed in: the pictures, the size and what is drawn on the face. A game draws its cards through a [Zone](07-zones.md#zone) or a [Pile](06-decks-and-piles.md#pile); a `Card` also works alone, inside a `Table`.

- A card glides to a new `target` by damping. It flies when it appears with a `from`, when the pose memory hands back a pose farther than `JUMP` from `target`, and when its `target` moves farther than `JUMP` in one go and the card is not already near it ([Flight and fold](05-poses-and-motion.md#flight-and-fold)). It ignores the visitor's motion preference; only the camera's entrance reads it.
- Each layer of the card (face, overlay and shine on the front; face, bloom and shadow on the back) has its own offset from the surface, in `FRONT` and `BACK` of `card.tsx`, far enough apart for the depth buffer to tell them apart: a new layer takes an offset of its own. The rim has one colour, fixed in `card.tsx`; it is not a prop. `JUMP`, `FRONT` and `BACK` are internal.

### Props

| Prop | Role |
| --- | --- |
| `id` | The game's own id for the card, a `CardId`; it feeds the [pose memory](05-poses-and-motion.md#pose-memory) |
| `target` | The `Pose` the card lies in. When it changes the card glides there, and when it jumps far the card flies |
| `from` | The `Pose` the card flies in from when it appears; without it the card appears at `target`, or where the pose memory says |
| `front`, `back` | The textures of the two sides |
| `size` | A `CardSize`, the same for every card of a game: cards of one size share their geometry |
| `gloss` | The shine that follows the pointer over the front: `true` for the usual strength, a number for its own |
| `shadow` | Whether the card casts a drop shadow; on unless set to false |
| `above` | Draws the card over everything else, the blooms of other cards included |
| `state` | How the card stands for the player: `base`, `ready`, `interactive`, `selected`, `disabled`, `out`, or `hover` and `pressed` to force them. The table draws the state itself ([States](#states)). Without one the card has none, and the game lifts and lights it with `gloss` |
| `onPress`, `ariaLabel` | The card was pressed (a click, a tap, or Enter or Space on its keyboard stand-in), and the name that stand-in says: the game's word and the card's name. A card in a state that can be pressed must give both, or no key reaches it; a card with no state takes a click or a tap, and no key |
| `speed` | About how many seconds the card takes to settle on a new `target`; smaller is snappier |
| `onHover` | The pointer came onto the card or left it. A card with a `state` lifts and lights itself; one with none only reports the pointer, and the game moves the pose and sets `gloss` ([Clicks and hover](../01-the-game/05-actions.md#clicks-and-hover)) |
| `onArrive` | Called when a flight ends, for instance to remove a card that exists only for its flight |
| `draggable` | The player can pick the card up with the pointer and let it go on the table: it follows the pointer, lifted, and goes back to its `target` when it is let go ([Dragging](19-dragging.md)) |
| `dropOn`, `onDragStart`, `onDrop`, `onDragCancel` | The zones it may be let go on, and what it reports: `onDrop` is called with a `CardDrop`, the zone it was let go on or `null`, and where it lay ([Dragging](19-dragging.md#dragging-a-card-or-a-piece)) |
| `children` | Three.js elements drawn on the face, such as a value or a suit. Their origin is the middle of the face, x to the right and y up, in the card's units; they move, flip and hover with the card |

Press the card to change its `target` between `FACE_UP` and `FACE_DOWN`; the switches are its `gloss` and `shadow` props. The slider writes `shadow` of `CARD_SETTINGS` and starts at its top so that the shadow shows: the default is far fainter.

```specimen
scene-card
```

### States

A card stands in one of seven states, and a game says which: the table draws it, so no board wires hover, lift and light by hand. Shared: `packages/table/src/card/states.ts` (the states and what each does, pure) and `card.tsx` (the drawing).

| State | Who says it | What the table draws |
| --- | --- | --- |
| `base` | The game | Nothing: the card lies as it is, and the pointer lets it by |
| `ready` | The game | A card that can be picked before the player's turn comes ([Playing ahead](../01-the-game/14-playing-ahead.md)): as `base`, with no light, and it rises under the pointer as an `interactive` one does |
| `interactive` | The game | A card that can be chosen now: a soft bloom of light round it that breathes a little. It lies on the table |
| `hover` | The table, or the game | Under the pointer or the keyboard focus: the bloom brightens, the card lifts a little, grows a little and takes the shine. A game says it for a card whose whole area the pointer is over: the [hotspot](25-floor-buttons.md#choosing-a-player) of a player tells the game, which lights their cards |
| `pressed` | The table, or the game | While the pointer is down on it: the brightest bloom, and the card goes back down and shrinks a little, as a button does |
| `selected` | The game | Picked: a steady bloom in a colour of its own, the card raised and grown. Under the pointer it stays picked, and it dips while it is pressed |
| `disabled` | The game | A card that cannot be chosen when others can: darker, with no bloom, no cursor and no press |
| `out` | The game | Its player is out of the round: the card's own grey |

```specimen
scene-card-states
```

- The game says `base`, `ready`, `interactive`, `selected`, `disabled` or `out`. The table raises a `ready` or an `interactive` card to `hover` and `pressed` from the pointer and the keyboard focus (`effectiveState`), so the game keeps no hovered id and moves no pose.
- Only a card that can be pressed (`ready`, `interactive`, `hover`, `pressed`, `selected`) takes a press, and it takes it: the click goes no farther, to the table behind it or a zone over it. A card in any other state lets the pointer by: a card that can be neither pressed nor dragged and has no `onHover` lets both the click and the hover through to what lies behind it (`keepsPointer`), so an area under a hand that stands (a `Hotspot`) lights and shows the hand cursor over the cards. `onPress` is the way to give a press; a card with no state takes one too, from a click or a tap, and keeps that click from the table behind it all the same.
- **The keyboard.** A card that can be pressed and has an `onPress` and an `ariaLabel` puts one real, hidden button in the page, as a floor button does (`useStandIn`, [Floor buttons](25-floor-buttons.md)): Tab reaches it, Enter or Space presses it, and the focus the browser draws a ring on shows the `hover` look. A card with no `ariaLabel` has none, and a warning says so while the game is developed.
- **The bloom** is a light added to the table, a halo behind the card, lit in the colour of the state. It lies on the side of the card that turns from the camera, so it reaches out round a card whichever way it faces: face up, standing up to the camera or face down, so a pile that can be pressed keeps its back up.
- **The lift and the growth** are the state's and are put on the card without touching its place: the pose the game gives, the flight and the pose memory are as they were. The card rises along the vertical whatever way it faces. A card that loses its state while it stands raised, grown or dark settles back as a card at rest (`atRest`), and is left alone once it has.
- **A card takes the pointer where it lies**, as well as where it is drawn: a plane of its own shape at its place, never drawn, which neither rises nor grows with its state (`restingPlace` of `card/press.ts`). The pointer is tested again only when it moves, so a card that rose from under a pointer that stays still would no longer be under it when it is pressed: on the table, the nearer fifth of a card that a game raises a fifth of its height took no press (GAM-80: a card taken with a Steal of Flip 7: With a Vengeance, `press.test.ts`).
- **Reduced motion.** A visitor who asks for less motion gets each state at once and a steady bloom: it does not breathe.
- **A press beside what can be chosen** (the player's own cards, a card that cannot be chosen, the empty table) makes every `interactive` card swell its bloom once, over about a second (`missFlare` of `CARD_STATE_SETTINGS`, `missFlare` and `missFlareSeconds`): what can be played shows itself without a word on the screen. The table notes the press with the plane under everything (`noteMissedPress`, `card/missed-press.ts`), which takes only the presses that nothing above kept. The swell is light, not movement, so a visitor who asks for less motion sees it too. It was added after a six-player Time Bomb whose first player pressed their own wires and the empty table nine times, saw nothing happen and left.
- **The look is the game's.** The bloom's colour and strength come from `UI_THEME.card` of the binding, a state at a time: a colour is a key of the game's theme (`accent` for a card that can be chosen, `foreground` for one that is picked, by default) or `#rrggbb`, and a strength multiplies the table's own (`cardBlooms`, `useCardBlooms`). `CARD_STATE_SETTINGS` holds what the table does for each state (how lit the bloom is, the lift and the growth, how dark a disabled card is, how far the bloom reaches and how fast it settles), which the Card states folder of the debug panel tunes while the game runs (`CARD_STATE_FIELDS`).

### Settings

`CARD_SETTINGS` is one object read on every frame by every card of the page, so the Card folder of the table's debug panel can tune it while the game runs (`CARD_FIELDS` lists the knobs; `thickness` is read when a card is drawn and has none).

| Field | Role |
| --- | --- |
| `gloss` | The opacity of the shine on a hovered card; a card can ask for its own with the `gloss` prop |
| `glossMotion` | How far the shine slides with the pointer |
| `shadow` | The opacity of the drop shadow |
| `flightDuration`, `flightHeight` | Multipliers on how long a flight lasts and how high it arches |
| `easing` | The name of the easing of a flight, one of `EASING_NAMES` of core |
| `thickness` | The thickness of the card, as a fraction of its width |
| `foldable` | How much the card arches in flight, as a fraction of its half height |

### A game's own look

The settings of the states are the table's, for every game: the kit's one motion ([Motion](36-motion.md)). A game never sets its own lift, spring, growth or shine. `CardLook` gives the cards drawn inside it the body and the landing of the platform's cards (`CARD_BODY`, `CARD_MOTION`), and, rarely, a look of the light that is not a motion (Hanabi's light hugs its cards closer: `bloomSpread`). A body with an `edge` draws the edge of the cards in that colour: The Game, whose cards are black to their borders, gives a white one, so that the cards of its draw pile are told apart.

```tsx
<CardLook body={CARD_BODY} motion={CARD_MOTION}>
  <World {...props} />
</CardLook>
```

## Faces and textures

A card shows two textures, and the package paints them. `paintFace` paints any face or back on a canvas, and `standIn` paints the plain face a card shows while its picture is missing. Shared: `packages/table/src/card/face.ts`. The shine, the shadow, the halo and the sparkle are textures the package generates itself.

| Name | Role |
| --- | --- |
| `CardSize` | `{ width, height, radius? }` in world units. The corners are rounded to a share of the smaller side unless `radius` is set |
| `paintFace(key, size, draw, across?)` | Paints a face or a back once for a key and a size, as an sRGB texture with anisotropic filtering. `draw(g, width, height)` gets the 2D context and the canvas size in pixels, and paints the whole rectangle: the card's shape cuts the rounded corners |
| `faceResolution(size, across?)` | The canvas size in pixels for a card size: `across` wide, as high as the proportions ask. Without `across` it is sharp at the size a card has on screen and light on memory |
| `standIn(key, size, options?)` | A plain face, still a texture on the card. `StandIn` holds its options: `color`, a neutral paper by default, and `label`, written across the middle |

- The same key at the same size and resolution gives back the same texture, painted once and kept. Put in the key everything the picture depends on: a card's id for its face (the template's `faceTexture` paints each card once, under the key `card.id`), the colours for a back.
- A missing picture is never a DOM card and never a blank: pass `standIn` the label `[missing: <key>]`, so the gap stays visible. A game's pictures come from its Sanity project; the template, a demo, paints its faces in code.

### Loading the pictures

The pictures of a game are loaded by the package, from the addresses the catalog gives. Shared: `packages/table/src/card/pictures.ts`.

| Name | Role |
| --- | --- |
| `pictureLoader(load)` | The pictures of a board loaded once for the page: `load` is given the addresses (and whatever else is painted), and the same content gets the promise it had. The scene reads it with `use`, so it suspends until the pictures are all in and nothing shows a card half drawn |
| `loadEach(keys, load)` | What `load` gives for each key, by key, loaded side by side: the faces of a catalogue |
| `cardPicture(url, size, across?)` | A picture painted whole over a card, once for its address |
| `flatPicture(url, across)` | A picture that is no card (a sticker, a pictogram, a mat) at its own proportions, with its `aspect`: a picture made of pixels is never enlarged, an SVG is drawn at `across` |
| `decodePicture(url)` | The picture itself, for a face that has something painted over it with `paintFace` (Love Letter's names and texts, Hanabi's notes) |

A picture is asked for twice before the board does without it. `null` is what each of them gives for a picture that is not there or cannot be loaded, and the game puts its stand-in in its place:

```tsx
const pictures = pictureLoader(async ({ faces, back }: { faces: ClientCatalog["faces"]; back: string | null }) => {
  const [facePictures, backPicture] = await Promise.all([loadEach(NUMBERS, (number) => cardPicture(faces[number], CARD_SIZE, ACROSS)), cardPicture(back, CARD_SIZE, ACROSS)])
  return { faces: facePictures, back: backPicture }
})

export function useFaces(catalog: ClientCatalog): Faces {
  const { faces, back } = use(pictures({ faces: catalog.faces, back: catalog.backUrl }))
  return {
    face: (number) => faces[number] ?? standIn(`card-${number}`, CARD_SIZE, { label: missing(`card-${number}`) }),
    back: back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
  }
}
```

## From the view to the board

- The board keys a card by the id the view gives it, as the `key` and the `id` of its `Card`, so the card keeps its identity from one render to the next and flies between zones ([Pose memory](05-poses-and-motion.md#pose-memory)). The id is a number or a string (`CardId`); a card that goes back into hiding gets a new one, so to the table it is another card.
- A count is drawn as that many backs, with no `id`, by a `HeldHand`, which names them by a rule: the one played leaves from the left end, the one drawn comes in at the right ([Held hands](07-zones.md#held-hands)). Nothing remembers them, so a card that turns up named, one played from a hidden hand, comes with a `from` the board gives it (`heldLeftPose`, `heldFrom` in the template). A card the view never names, such as an opponent's draw in Courtisans, is a card of the board's own that goes away on `onArrive` ([How the view feeds the scene](../04-build-a-game/05-composing-a-board.md#how-the-view-feeds-the-scene)).
- The board has a function that turns what the view calls a card into a texture: `faceTexture` in the template, `face` and `mission` of `useTextures` in Courtisans. It reads the view, never the state. A card the viewer may not see is drawn with the back: the template's opponents, and Courtisans' hidden spy, which keeps its id when it is revealed.
- Courtisans looks a courtier's picture up by `cardKey(family, role)` in the catalog from Sanity, and draws a courtier with no picture in the color of its family. A mission is its picture from Sanity with the text in the player's language written over it (`composeMission`); its back is chosen by its color (`missionBack`).
- Shared: `Card`, `CardSize`, `paintFace` and `standIn`. The game's: the size of each kind, the faces, and which face a card gets. Courtisans draws its pictures with its own `useTextures` (the courtiers' and the missions', with the text written over them) and its cards with `Card`.
