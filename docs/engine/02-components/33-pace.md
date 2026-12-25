# Pace

A move changes the table in one answer of the server, and a board plays it over a second or two: the cards go one after the other, what is shown stays long enough to be read, and the words that say how the move ended wait for it to end. The pace is the same in every game, a card played takes the same time at every table, and a game changes a number only where its own cards ask for it. Shared: `PACE`, `paceOf` and `dealBeat` in `packages/core/lib/move-pace.ts`, `useMoveClock` in `packages/core/components/game/use-move-clock.ts`.

## Three things, three owners

| What | Who says it | Where |
| --- | --- | --- |
| What happened, and in what order | The engine | The lines of the log of the move ([Events and the log](../01-the-game/12-events-and-the-log.md)) |
| What is on the table now | The engine | The view, drawn at once: it is what is there |
| How long each thing takes | The kit, with the game's few own values | `PACE`, and the game's `pacing.ts` |

- The pace moves nothing. It says when: the second a card sets out, the second the move is over.
- A card flies by itself from where it was to where the view puts it ([Poses and motion](05-poses-and-motion.md)). The pace gives it the seconds it waits first.
- A board that is opened or reloaded plays nothing: the table is drawn as it is (`playing` of `useMoveClock`).

## The beats

A beat is how long a kind of thing keeps the table busy before the next one begins. `PACE` holds them, in seconds:

| Beat | Seconds | What takes it |
| --- | --- | --- |
| `landing` | 1.1 | A card needs this long to land once it has set out. A move is not over before its last card has landed |
| `card` | 1 | A card played, drawn, taken or discarded, one at a time: the next thing begins as this card is about to land |
| `dealCard` | 0.12 | A card of a deal goes out this soon after the one before it, with the first ones still in the air |
| `dealSeat` | 0.3 | A deal that goes round the table one card at a time, or the seconds between the hands of two seats: slow enough to see who is dealt |
| `dealTotal` | 3.6 | The longest a whole deal lasts, whatever its number of cards (`dealBeat(count)` packs a bigger deal closer) |
| `quiet` | 0.4 | Something happened and nothing moves: a pass, a stay, a bust. The plate or the banner says it |
| `tidy` | 0.9 | A step is over and the table is tidied: a trick gathered, a set sent to the discard |
| `read` | 2.2 | A card is shown to be read: a hand looked at, a card revealed |
| `compare` | 3.4 | Two things are shown to be compared, or a choice is shown with its answer |
| `roundEnd` | 1.2 | A round is over: the points come onto the plates before the break |
| `over` | 0.5 | The game is over: the last beat before the end screen |

- A move that shows nothing to read is over in about a second. Only a beat of `read` or `compare` makes a table wait longer, and it waits because a player reads.
- Cards that come together set out together; cards that come in an order set out one beat apart, in the order the engine said.
- A deal is one gesture: its cards overlap in the air, and a deal of a hundred cards lasts no longer than a deal of twenty.
- No beat is tuned so that a sound fits. A sound follows the card it belongs to ([Sounds](28-sounds.md)).

## A game's pace

A game's `pacing.ts` names each of its events after a beat, and turns the lines of the last move into a timeline with `paceOf`:

```ts
import { PACE, paceOf } from "@pbgo/core/lib/move-pace"

/** The game's own values over the kit's: small cards that fly a short way land sooner */
export const PACE_SETTINGS = { ...PACE, landing: 0.55 }

function beatOf(event: GameEvent): number {
  const P = PACE_SETTINGS
  switch (event.kind) {
    case "play":
    case "draw":
      return P.card
    case "pass":
      return P.quiet
    case "cleared":
      return P.tidy
    case "end":
      return P.roundEnd
    case "over":
      return P.over
  }
}

export function timelineOf(lines: readonly LogLine<GameEvent>[], instant = false) {
  const entrances = new Map<number, number>()
  const pace = paceOf(lines, { beat: beatOf, landing: PACE_SETTINGS.landing, instant }, (event, cursor) => {
    if (event.kind === "draw") entrances.set(event.card, cursor.land())
  })
  return { ...pace, entrances }
}
```

- `visit` is given each event with a cursor: `cursor.at` is the second it begins at, `cursor.land(delay?)` says that a card sets out then and gives the delay back for its entrance, `cursor.hold(seconds)` holds back what comes next.
- A game gives its own value for a beat only when its table asks for it, and says why beside the number. A beat the kit lacks is added to `PACE`, so the next game has it.
- The numbers are a plain object: the Pace folder of the debug panel tunes them while a game runs ([Tuning](../04-build-a-game/08-tuning.md)).
- `pacing.test.ts` of the game checks the timeline of its moves: the order of the entrances, and the second each kind of move is over.

## What waits for the move

`useMoveClock(pace, held)` says `busy` from the very render that receives a move until its time has passed. While it is true, the board holds back what the move ends with:

| Held back | With |
| --- | --- |
| The announcements | `paused: busy` of `useAnnouncements` ([Announcements](../../design/04-in-game/06-announcements.md)) |
| The words and the points on a plate | The board gives the plate the values of before the move while `busy` |
| The break between two rounds, with its ring | `rest` of the `Ticker`, given when the move is over ([Turn and round end](../../design/04-in-game/10-turn-and-round-end.md)) |
| The history | `useToldLog(log, pace, busy, held)` gives the lines the table has shown, each once its beat is over: a move that turns over several cards does not say how it ends before they are seen, and a move that deals is told as its cards go out, once the table is open or the former round put away. The board makes its history from it |
| The end screen | It opens when the last move has played out ([Game over](../../design/04-in-game/07-game-over.md)) |

- What can be pressed is not held back: the viewer whose turn comes may play while the last card of the move before lands, and a move that comes while another plays is over when both are.
- What a move shows to be read, in its turn, is a sequence of the table ([Sequence](30-staging.md#sequence)), whose steps last a beat of `read` or `compare`.
- Behind the start screen nothing is drawn: the clock of the opening deal starts when the screen goes (`held`).

## Less motion

A visitor who asks for less motion gets every move at once: `instant` of `paceOf` gives a pace of zero, no card waits, and nothing is held back. What is shown to be read is still shown, for the same time: reading takes as long with or without motion.

## Limits

- The pace is a board's, not the engine's: no rule waits for it, and two players may see a move a fraction of a second apart.
- A clock of the game (a timed step, the break between two rounds) is the engine's, in the time of the server, and never the pace's ([Timers](20-timers.md)).
