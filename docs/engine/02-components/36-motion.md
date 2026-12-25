# Motion

Every card of every game moves the same way: it rises under the pointer, rises a little more once it is picked, crosses the table and lands with the same springs, curves and seconds. These numbers are one style, **Supple** (the owner's pick in the [motion lab](/docs/playground/motion), 2026-12-14), and a game never sets its own. Shared: `MOTION` in `packages/table/src/motion/motion.ts`, which `CARD_STATE_SETTINGS`, `CARD_SETTINGS` and `CARD_MOTION` hold, and `motion.test.ts` keeps them equal.

## The feel

A soft spring, a hair past its place and back, as a card held between two fingers. Flights leave smoothly, cross briskly and land with a small give. Nothing jumps, nothing grows, nothing breathes.

## A card under the pointer, picked, pressed

| What | Number | Read |
| --- | --- | --- |
| Rise under the pointer | 5 % of the card's height | `hoverLift` |
| Rise once picked | 11 % of the card's height | `selectedLift` |
| Lean under the pointer | up to 4 degrees, the side the pointer is on dipping | `hoverLean`, `leanSettle` |
| Cards beside it in the hand | step aside by 12 % of a card's width, half as far for each one after, and the card straightens | `part`, `straighten` of `SCREEN_HAND_SETTINGS` |
| Growth | none (a card that grows hides the ones beside it) | `hoverScale`, `selectedScale` 1 |
| Pressed | dips to 97 % | `pressedScale` |
| Rising | spring, period 0.34 s, bounce 0.25 | `liftSettle`, `liftBounce` |
| Going back down | spring, period 0.48 s, no bounce | `liftSettleOut`, `liftBounceOut` |
| Shine following the pointer | none | `gloss` 0 |

- A spring answers the pointer: a card left mid-way turns back with its speed, which a curve of a fixed time cannot.
- A card of the viewer's hand never zooms to the middle of the screen; a card of the table that can be read opens in 3D ([Reading a card](34-card-focus.md)).

## Light

One colour for each meaning, from the game's `UI_THEME.card`: the accent says "you can act here", the text colour says "this one is held".

| State | Bloom | Read |
| --- | --- | --- |
| Can be chosen | 0.3 | `interactiveBloom` |
| Under the pointer | 0.55 | `hoverBloom` |
| Pressed | 0.7 | `pressedBloom` |
| Picked | 0.65 | `selectedBloom` |

- A light comes on in 0.08 s and goes in 0.2 s (`bloomSettle`, `bloomSettleOut`): a pointer that sweeps a hand leaves no flicker.
- No light breathes (`bloomPulse` 0). What can be chosen is said once; a press that chose nothing swells it once (`missFlare`).
- The places a picked card can go light up one after the other, 0.05 s apart and 0.3 s at most for the whole row (`staggerOf`, the `delay` of a `ZoneGlow`), from the card outward.

## A card that crosses the table

| What | Number | Read |
| --- | --- | --- |
| Curve | `cubic-bezier(0.3, 0.1, 0.15, 1)` | `easing: "travel"` (`CURVES.travel`) |
| Seconds | 0.65 + 0.025 per unit, between 0.7 and 0.95 | `flightBase`, `flightPerUnit`, `flightLeast`, `flightMost` |
| Arch | 0.4 | `flightHeight` |
| Swell at mid-flight | 3 % | `flightSwell` |
| Turn on the way | 0.08 rad | `flightTurn` |
| Landing | a small give (0.15) | `CARD_MOTION.land` |
| Turning over | 0.14 s, hop 0.22 | `CARD_MOTION.turn`, `hop` |

- A deal goes round every seat, a card each 0.12 s, the viewer last; [Pace](33-pace.md) holds the beats of a move.

## Less motion

For a visitor who asks for less motion (their device, or Reduce motion in the settings):

- A card under the pointer does not rise or lean, and the hand does not open: the light alone says it (`reducedHoverLift` 0). A picked card keeps its rise: where it stands says it is picked.
- A card that would fly is where it lands at once, and lights up there for 0.7 s (`reducedJump` 1, `landFlare`): light, not movement.

## Tuning

The debug panel of a table still tunes every number live. A change that should last goes into `MOTION_STYLES.supple`, then into the defaults it feeds, for every game at once.
