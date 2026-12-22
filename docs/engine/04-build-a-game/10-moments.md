# The moments of a game

A game is good to play when each thing that happens at the table is seen, heard and felt: the deal, a turn that comes to you, a card picked, a card that lands, a card turned over, points won, the end of a round and the end of the game. This page lists those moments, and each line says what the player gets at that moment and which piece of the kit gives it. It is the grid a board is judged on, before it goes live and every time it is polished. A line that is not true is a task.

The kit gives most of what is below, so a game wires a moment rather than writing it. What a moment needs and the kit does not have yet is said where it is, and goes into the kit first: a moment is the same at every table.

## Looking at the moments

`pnpm check:board <slug>` plays a table and keeps a contact sheet of its frames; the sandbox, `/<slug>/preview/play`, plays one with no database (open the Preview bar and press "Play their turn" to move it on). A moment is judged at the speed it is played, so a recording of the table is looked at as well as its frames, with the sound on. Each moment is looked at at two players and at the most the game seats, and once on a phone.

## The three senses

| Sense | What it is at the table | Where it comes from |
| --- | --- | --- |
| Seen | Something moves, lights, comes in or turns over, at the moment it happens and at the place it happens | The pieces of the table: flight, `CardMotion`, `Appear`, `Stamp`, `Veil`, zone lights ([Staging](../02-components/30-staging.md), [Poses and motion](../02-components/05-poses-and-motion.md)) |
| Heard | A short sound, the same word for the same thing in every game | The effects of [Sounds](../02-components/28-sounds.md), with a file uploaded for each in Gamemaster › Audio |
| Felt | The pace: nothing waits for no reason, nothing goes by too fast to be read, and a press answers at once | [Pace](../02-components/33-pace.md), the snappy lift of a card ([Cards](../02-components/04-cards.md#states)) |

A moment that is only seen is a moment that a player who looks away misses; a moment that is only heard is one a player with the sound off misses. Each moment below has both.

## The opening

- The table comes in: the camera's entrance, then the deal, card by card, at the beats of `dealBeat` ([Pace](../02-components/33-pace.md#the-beats)).
- Each card of the deal is heard as it lands (`slide`, `place`), card after card, in time with the cards ([A card's sounds](../02-components/28-sounds.md#a-cards-sounds)).
- Nobody presses a button to deal ([Who deals](../../design/04-in-game/10-turn-and-round-end.md#who-deals)).

## A turn that comes to you

- The crown moves to your plate and the banner says it is your turn, with no sentence that says what to do ([Turn banner](../../design/04-in-game/09-turn-banner.md)).
- No band crosses the screen: the crown, the plate's light and the banner say it. The `turn` sound still plays once, through the announcement, which draws nothing ([Announcements](../../design/04-in-game/06-announcements.md)).
- What you can choose lights up, cards and zones, in the states of `Card` and the light of a zone ([Zone lights](../02-components/29-zone-lights.md#the-light-of-a-zone-that-can-be-chosen)); what you cannot choose stays calm.
- On a phone, the turn is also felt: a short vibration. Not in the kit yet.

## Choosing

- A card under the pointer lifts a little, at once, with no shine, and plays `hover`; a card pressed is picked and plays `select` ([States](../02-components/04-cards.md#states)).
- A card with a power says it above the hand while it is under the pointer or picked ([Card hints](../02-components/35-card-hints.md)); paused in every game for now.
- A press that chooses nothing is answered without words: what can be chosen flares once (`missed-press`).

## A card played

- It flies from where it was to where it goes, sets out with `slide`, lands with `place`, and lands with the little bounce of `CardMotion` ([Poses and motion](../02-components/05-poses-and-motion.md#flight-and-fold)).
- A card lying on the table casts no shadow.
- Another player's card leaves from their held hand, at the left end of its fan ([Card game board](../02-components/32-card-game-board.md)), at the same pace as yours.

## A card turned over

- A card that is revealed hops and turns over (`CardMotion` `hop`, `turn`), and stays long enough to be read (`PACE.read`).
- A card shown to one player alone comes to the middle of that player's screen (`screenMiddleLayout` in a `ScreenHand`), in 3D, with the table darkened; the others see who looked, not the card.
- A card of the table that a player clicks comes to the front to be read, held up in 3D and tilted by the pointer over a darkened table, as Courtisans holds its missions; a card of the hand only rises ([Reading a card](../02-components/34-card-focus.md)).

## Points

- Points that are won are seen where they are won: they pop up over the cards that made them (`PointsPop`), the number on the plate counts up to its new value (`useCount`), and the round's points show on the plate (`roundPoints` of `Seat`) ([Moments](../02-components/30-staging.md#moments)).
- A big event of the game (a Flip 7, a bust, a trick won, a firework completed) lands with a `Stamp` or a sticker on the table and has its own sound, declared by the game ([Sounds](../02-components/28-sounds.md)).
- A gain that matters bursts in the game's accent, a loss rings dark red and shakes what was lost (`Burst`, `Shake`), the same in every game ([Moments](../02-components/30-staging.md#moments)).

## The end of a round

- The break: the ring of the banner runs, the round's points stay on the plates, and the next round is dealt by itself ([End of a turn and of a round](../../design/04-in-game/10-turn-and-round-end.md)).
- The cards of the round leave the table together, tidied at `PACE.tidy`, before the new deal comes in.

## The end of the game

- The table plays the end before the card: the last points come down, the table goes dark, the winner's plate is lit (`useSequence`, `Veil`; [Staging](../02-components/30-staging.md)).
- The `victory` sound plays for a win.
- Then the end card comes in over a veil ([Game over](../../design/04-in-game/07-game-over.md)).

## Waiting

- While another player thinks, the table is still and their plate says it is their turn; nothing on your screen moves for nothing.
- A player who is away is said on their plate, and their turn is played for them in time ([Turns](../01-the-game/03-turns.md#playing-for-an-absent-player)).
