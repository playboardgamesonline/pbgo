# Staging

What a board does with time on the table, beyond the moves of the players: a **sequence**, a short film made of states (the end of a game, an opening), an **appear**, something that comes onto the table, a **stamp**, something that lands on it with a thump, and a **veil**, the dark that makes one thing stand out. None of them is the engine's: nothing here is kept or sent, a visitor who comes in late or reloads has the whole of it again, and what the engine says (the game is over, here are the results) is what a sequence starts from. Shared: `packages/table/src/staging/`, with what is pure in `sequence.ts`, `appear-look.ts` and `veil-look.ts`, tested in `sequence.test.ts` and `staging.test.ts`.

The end of a game, as a sequence: the points of each card come down onto the table one by one, then the table goes dark and the winner is lit. Play it again, and change its pace.

```specimen
scene-staging
```

## Sequence

A sequence is a state that changes on a clock. A board starts in `start`, and each step changes a part of it at its moment, so the board draws the state it is given and the sequence is its clock: the numbers that come up one by one, the dark, the title are fields of the state (`shown`, `veil`, `title`) and the scene reads them.

`useSequence({ active, start, final, steps, key })` plays it and gives `{ state, skip, replay, hold, length }`:

| Field | Role |
| --- | --- |
| `active` | Whether it plays. When it turns true the sequence starts from `start`; while it is false the sequence is over and `state` is null, so a board draws its own state meanwhile |
| `start`, `final` | The state before anything has happened, and the state it ends in, which `skip` jumps to and which a visitor who asks for less motion gets at once |
| `steps` | `[at, patch]` pairs: the milliseconds from the start, and the part of the state that changes then. They may be written in any order, and two at the same moment keep the order they were written in (`inOrder`) |
| `key` | Another value than the last starts the sequence again: a game whose steps depend on something, such as how many piles there are, says it here |
| `skip()` | Jumps to `final` and cancels what is left to happen |
| `replay()` | Plays it again from its start |
| `hold(count)` | Holds it after the first `count` steps; nothing more happens until `replay`. For a debug panel that goes through it step by step |

- **The numbers behind it are pure.** `stateAfter` (the state after a number of steps), `stateAt` (the state at a moment), `inOrder` and `sequenceEnd` (when the last step happens) are tested without a canvas, and a board can use them to draw a frame of the sequence without playing it.
- **It plays with timers.** One timer for each step, set when the sequence starts and cleared when it ends, is skipped, or is played again. A sequence is not an animation: it says what the state is, and the pieces that draw the state animate themselves (`Appear`, a counter that counts up).
- **Reduced motion.** A visitor who asks for less motion (`usePrefersReducedMotion`) gets `final` at once, with nothing played.

## Appear

`Appear` is something that comes onto the table: it waits `delay`, then comes in over `duration`, fading in and coming down by `drop`, fast at first and settling (a cubic ease-out: `appearAt`).

| Prop | Role |
| --- | --- |
| `entering` | Whether it comes in (default true): the entrance plays from its start when this turns true and, while it is true, from the first frame it is drawn. While it is false what is inside is simply there |
| `drop` | How far above its place it starts, in world units (default 0: it fades in where it is). It comes down as it comes in |
| `delay`, `duration` | Seconds it waits before it begins and takes to come in (`APPEAR`: 0 and 0.6) |

- **Not seen before its delay.** An entrance that waits is hidden until its delay has passed, and has not come in at that moment.
- **What it fades.** The materials under it that have an opacity, which is all of the table's flat ones (lettering, glyphs, planes). It remembers what each was and gives it back when the entrance is over, and leaves it alone after that, so what a game does to its materials later is its own. A material a game shares with something that is not entering is faded with it: give an entrance its own.
- **Order.** A piece under it that sets its own opacity every frame, as `TableText` does, is faded when it is mounted with the entrance: it subscribes to the frame before its parent, so the parent fades after the piece has set. A piece that is mounted later subscribes after the entrance and shows at its own opacity until the entrance is over: mount it with the entrance, or give it its own `opacity` (`TableText` takes one).
- **Reduced motion.** A visitor who asks for less motion gets what is inside as it is, at once.

## Stamp

`Stamp` is something that lands on the table like a stamp thumped down: it waits `delay`, then grows from nothing to a little too big and back to its size over `duration`, while it comes down by `drop`, fast at first and settling (`stampAt`). Where an `Appear` fades in, a stamp pops: the sticker of the specimen of [Pictures](31-pictures.md) lands that way.

| Prop | Role |
| --- | --- |
| `entering` | Whether it lands (default true): the landing plays from its start when this turns true and, while it is true, from the first frame it is drawn. While it is false what is inside is simply there |
| `drop` | How far above its place it starts, in world units (`STAMP.drop`, 0.9) |
| `delay`, `duration` | Seconds it waits before it lands and takes to land (`STAMP`: 0 and 0.45) |

- **It scales about its own origin.** What lands is laid with its middle there: a [`Picture`](31-pictures.md) at the origin of a group that lies where the stamp does, as the stickers of Flip 7 are.
- **Not seen before its delay**, and as small as the landing starts from the first frame, so that it is never seen whole before it lands.
- **It does not fade.** It moves and scales what is inside it and leaves its materials alone.
- **Reduced motion.** A visitor who asks for less motion gets what is inside as it is, at once.

## Veil

`Veil` is the dark the table is put in so that one thing stands out: the missions a player reads, the winner at the end of a game. It is a plane in front of the camera, which follows it, drawn after what is on the table and dimming all of it.

| Prop | Role |
| --- | --- |
| `active` | Whether the table is dark: it comes on when this turns true and goes when it turns false |
| `opacity` | How dark, 0 to 1 (`VEIL.opacity`, 0.5) |
| `fade`, `away` | Seconds it takes to come on (`VEIL.fade`, 0.2) and to go (`VEIL.away`, 0.2): the time constant of its easing (`veilTarget`) |
| `color` | Its colour, black unless the game says another: a very dark colour of its own is a quieter dark than black |

- **What stays lit.** What is drawn after the veil is not dimmed: a piece that is transparent and has a `renderOrder` above `VEIL.order` (10), which is what lettering, glyphs and planes are. `TableText` takes it as `layer`, and the title of the specimen is lit that way.
- **A card is dimmed.** A card is drawn in the opaque pass, before the veil, so the veil dims it whatever its order. A game that keeps a card lit while the table is dark draws a transparent copy of it above the veil.
- **No click.** The veil takes none, and is not drawn while it is nothing. A visitor who asks for less motion gets it at once.

## Limits

- A sequence is the view's: it is not saved, and a visitor who reloads at the end of a game sees it from its start unless the board says otherwise (`active`, or `skip` for one who has seen it). What the engine decided is in the results, not in the film.
- The sequence changes a state and does not draw: the board that reads it does.

## Moments

Five pieces say that something was won, lost or played, at the place it happened, for a second: `PointsPop`, `PicturePop`, `Burst`, `Shake` and `Sinkhole`. Each is played by `play`, a count that the board raises when it sees the thing happen (a status that changes, a line of the log), so that a table that is opened or reloaded plays nothing, and a moment that comes again plays again (`useMoment`, `shouldPlay`). What is pure is in `moments-look.ts`, tested in `moments.test.ts`. A visitor who asks for less motion sees none of them: the plate and the banner say the same thing.

| Piece | What it does | Its numbers |
| --- | --- | --- |
| `PointsPop` | Points that pop up over where they were won ("+15"): the text grows past its size and settles, rises while it is read, then fades. It faces the viewer, whoever won the points | `POP`: grows 0.3 s, read 0.9 s, fades 0.45 s, rises 0.7 |
| `PicturePop` | A pictogram of the game that pops on a round ground, over a card whose power the table should notice as it lands (the Guard and the Assassin of Courtisans, over a `Burst`). It moves as the points do and faces the viewer. `picture` comes from `flatPicture`, `ground` and `rim` are the game's colours | `POP`, `width` across |
| `Burst` | A burst of light lying on the table: a thin ring runs out and fades, with short strokes thrown out of it; clean light, no blur, no sparkle. The game's accent for a gain; a dark red ring with no strokes (`rays={0}`) for a loss | `BURST`: 0.9 s, out to 1.6 times its `size`, 10 strokes |
| `Shake` | A blow: what it holds swings from side to side and settles. For a loss (a bust) | `SHAKE`: 0.45 s, 0.12 world units, 4 swings |
| `Sinkhole` | A hole that forms in the table under a card or a disc, which falls into it, then closes: a thing leaves the game for good (the disc lost in Skull). The board draws its own piece until the hole begins and nothing after; `picture` is the side that faces up, `color` the colour of the table | `SINK`: opens 0.32 s, falls 0.5 s, closes 0.28 s (`SINK_SECONDS` in all, for the pace of the move) |

- **When a game says it too.** A moment that the game also announces over the screen waits for the announcement: its `delay` puts it after (Flip 7 pops the points of a Flip 7 1.6 s after its announcement starts).
- **The plate counts.** `useCount(value)` gives the number that runs to each new value, as a `Counter` does, for a line the board writes itself: a plate's total, which counts up when a round is scored.
