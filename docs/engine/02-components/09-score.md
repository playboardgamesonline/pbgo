# Score

The score is the points a board shows while a game goes on. The engine derives each number from its state and puts it in the view; the list of the players at the top right shows it (`standings`) and the board writes it on the table as [text on the table](#text-on-the-table). The references are `games/flip-7/packages/engine/src/view.ts` and `template/src/components/board/scene.tsx`; at the end the numbers become the `Results` of [Victory and results](../01-the-game/06-victory.md#victory-and-results).

## In each game

| Example | Stored | Derived | In the view while the game goes on |
| --- | --- | --- | --- |
| Flip 7 | `rounds[round][seat]`, the points of each finished round | `totalsOf` with `sumRounds`; `roundScore` from `lineScore` | For each seat `score`, what the cards in front of it are worth now, and `total`, what it has banked; `rounds` and `target` |
| The template | `pointsPerRound` on each player | `points`, their sum, built in `view` | `points` and `pointsPerRound` for each player, and `standings` |
| Hanabi | `fireworks`, the cards played | `scoreOf` | `score`, `topScore`, and `sharedScores`: one for the whole table |
| Courtisans | No points | `results`, from `computeStatuses`, `domainPoints` and the missions | None: `results` is `null` until `phase` is `"over"` |
| Exploding Kittens | `out`, the order the players left | `results`, whose `total` counts the opponents a player outlasted | No points: `out`, and `alive` for each player |

## Keeping the score

- Store the points of each round and derive the totals, with `sumRounds` of the kit ([Rounds](../01-the-game/06-victory.md#rounds)): neither Flip 7 nor the template stores a total.
- The view carries every number the board shows. The template's scene writes `j.points` as it comes and adds nothing up.
- The view carries `standings` when the HUD should list the points: one `{ playerId, score }` for each seat, in seat order, the number the game counts (points, tokens of affection, lives…), the same for every viewer. The template builds it from `pointsPerRound`; the conformance test checks it ([Testing](../04-build-a-game/07-testing.md)).
- A score that several players have together is said once, in `sharedScores`: `{ players, score, of? }`, `of` being the most it can reach. A game played on one side has one for the whole table (Hanabi: the score out of 25), a game of teams has one for each team. `players` is in seat order, nobody is in two of them, and the list is the same for every viewer. The two fields can go together: a team score, and what each player brought to it. Teams that are secret are never told this way: TimeBomb gives the defusing wires found, which the whole table follows.
- A score that depends on something hidden stays out of the view until the end: the missions of Courtisans are secret, so `results` is `null` before `phase` is `"over"`.

## Showing the score

- Core lists the points while the game goes, from `view.standings`, in the list of the players at the top right (`TablePlayers`): a game whose view has none shows no number there. The players of one of the `sharedScores` stand together, whatever their seats, behind a thin brace with their one score at its right. At the end it shows them from `view.results`: in the game-over panel, where `detail` of each `PlayerResult` makes the chips, and in the victory announcement ([Game over](../../design/04-in-game/07-game-over.md)). A game gives a picture for each of these sides, in the same order, to `scorePictures` of `GameHud` (the symbol of a team in Présages): it stands at the left of the score.
- On the table the points are the `line` of a `Seat`, a `TableText` under the nickname: the game writes it in the visitor's language, and the template uses `pointsShort` of the skin. A word about the player's state in the round, such as Frozen or Stayed, goes under it as the `status`, written the same way ([Seats](03-seats.md#the-plate)).
- At the end a board may draw `results` on the table: the ending of Courtisans writes the points of each pile with `PilePoints` and each player's total with `Counters`, which grows as the piles resolve (`games/courtisans/src/components/board/ending3d.tsx`).
- Flip 7's `score` and `total` are drawn by no board, since the game has none. A score sheet is a [Sheet](23-sheets.md), and a score that walks along spaces a `Track` with its `TrackMarker`.

## Text on the table

Text lies flat on the table as a texture painted on a canvas: nicknames, points, a counter. Shared: `TableText` in `packages/table/src/seat/table-text.tsx`.

### Props

| Prop | Role |
| --- | --- |
| `text` | What is written |
| `style` | A `TextStyle`, below |
| `height` | The size of the letters, in world units |
| `position`, `yaw` | Where it lies and its turn about the vertical axis |
| `font` | The CSS font of the letters; `TABLE_FONT` by default |
| `opacity` | How opaque the letters are, 0 to 1: a `Seat` fades the name, the line and the status of a player who is away or out |
| `onClick`, `onHover` | Make the text a click target: it takes pointer events only with one of them, and shows a pointer cursor only with `onClick` ([Clicks and hover](../01-the-game/05-actions.md#clicks-and-hover)) |
| `layer` | The render order |
| `maxWidth` | The widest the text may be, in world units: a wider text shrinks to it, with its proportions, never cut. What sits before and after it follows its edges |
| `capsCentred` | The capital letters are centred on `position` instead of the middle of the font's own box, which sits higher or lower from one font to the next: lettering beside an avatar, or lines one under the other, stand level whichever font draws them. A `Seat` sets it on both lines of its plate |
| `children` | What sits before the text, in a frame whose origin is the text's left edge and whose x grows to the right, so a negative x is just left of the first letter |
| `trailing` | What sits after the text, in a frame whose origin is its right edge |

- A `Seat` draws its plate in the frame of its seat, so the plate turns with the seat: it reads as the player who sits there reads it. A text that is not on a plate and should follow a seat passes `yaw` to `TableText`.
- A label painted on the table is still the game's text: it comes from the view, the skin or Sanity, never a literal in the scene.
- A block that places things by the width of a text, as a plate does (the avatar before the name, the whole centred), reads it with `useTextWidth(text, style, height, font, maxWidth)`: the width in world units that `TableText` draws for the same props, measured the same way and again once the font has loaded, 0 for an empty text.

### Style

`TextStyle` is a `color` and optional effects, all painted into the texture:

| Field | Effect |
| --- | --- |
| `color` | The fill |
| `outline`, `glow` | A stroke around the letters, and a blur of colour around the stroke |
| `weight`, `spacing` | The font weight, and the letter spacing as a CSS length |
| `shadow` | A drop shadow, written as three parts joined by a bar: colour, blur and offset |
| `bloom`, `aura` | A soft light of that colour around the letters |
| `relief` | A stack of copies for depth, with a gloss and a shimmer |
| `holo` | Scan lines cut out of the letters, and a slow flicker |
| `strike` | A line through the letters: no `Seat` uses it any more: a player who is out is shown by greying their cards (`Card` `out`) |

- The texture is painted again only when the text, the style or the readiness of the font changes, and the old one is disposed. The component waits for the font (`document.fonts`), or a fallback font would be frozen into the texture.
- The font is the `font` prop, `TABLE_FONT` by default. A `Seat` of `PlayerSeat` is given the font of the game's seat label (`UI_THEME.seat.font`), so the names of the table and those of the DOM are lettered alike.
- The plane is larger than the letters, to leave room for the effects.
