# Aids

An aid is something the screen of a game shows a player to help them play: what a card does, above the hand; what the others told a player about their cards; the choices that can no longer be right, greyed. Every aid is on for every player until a player switches it off for themselves. A choice is global: a player who switches off the card powers has them off in every game that draws them, and the others at their table keep theirs. A game's screen shows only its own.

## An aid is a concept

Every aid is a concept of the kit, worded once and never after a game: its words say what it does in any game that draws it, and no game is named in them (`packages/games/src/aids.test.ts` refuses a game's name). The list is `AIDS` of `@pbgo/core/lib/aids`: its words in English for the settings, and two UI texts each for the game (four languages).

| Aid | Name | What it does | Also a table option |
| --- | --- | --- | --- |
| `card-powers` | Card powers | What a card does, above your hand, when you look at it or pick it ([card hint](35-card-hints.md)) | no |
| `clue-notes` | Clue memory | Your cards keep what the other players told you about them | yes |
| `guess-hints` | Ruled-out choices | When you name a card, the ones that can no longer be right are greyed out | yes |
| `discard-view` | Discard pile | Every card already played or thrown away, open at any time | no |
| `cards-left` | Cards left | How many of each card nobody has seen yet | no |
| `draw-risk` | Draw risk | The chance that the next card you draw makes you lose your round | no |
| `live-score` | Live score | What you would score if the round ended now | no |
| `round-goal` | Round goal | Where you stand against what you must reach this round | no |
| `reveal-memory` | Reveal memory | What was shown during the game stays marked on the cards | no |

An aid never plays for the player: it says what the rules let them see or work out by watching the table, never which move to make. A move that can be made is not lit for the player as a help (the owner, 2026-12-15: that is cheating); a sorted hand is no aid either, it is the default of every board.

## The figures of the ticker

The discard, the cards left, the risk, the live score and the round goal are figures the board works out from its view and gives the kit with `useAidInfo` (`@pbgo/core/lib/aid-info`), in a file of its own, `board/aid-info.ts`, with a test beside it. The kit draws each one the player has on as a row of the ticker, beside the information of the turn, in the game's look (`AidInfoRows`): the score, the goal and the risk as a figure, the discard and the cards left as a row that opens the list in a window (each card's name, the dot of its colour, how many, and of how many). `packages/games/src/aids.test.ts` keeps the game's `aids` the same as what its `aid-info.ts` tells.

```ts
export function aidInfoOf(view: PlayerView): AidInfo {
  return { goal: { done: mine.tricks, goal: bid }, score: bidPoints(bid, mine.tricks, view.cards) }
}
// in the board
useAidInfo(aidInfoOf(view))
```

A board gives only what the rules let its viewer know: the discard a rulebook lets a player look through, the cards left counted from what is face up and from the viewer's own hand, never from a hidden one.

An aid that is also a table option is the key of an option of the game's engine: the table may switch it off for everyone (the host's Helpers in the lobby), and a player who has it on at their table may still switch it off for themselves, never on where the table switched it off.

A game says which it draws in the registry, in the order of `AIDS`: `aids: ["card-powers", "guess-hints"]` (`packages/games/src/registry.ts`). A game with none has no `aids` and no row in its menu. The test keeps the list true: every aid is in `AIDS`; a board whose cards have a `hint` declares `card-powers`, and only such a board; an aid that is a table option is an option of the engine, and the board asks for it.

## Where a player switches one

| Where | Who | What |
| --- | --- | --- |
| The menu of the game's screen, "Game aids" | everyone, a guest too | a window with a row for each aid of this game only: its name, what it does and a switch (`AidsWindow`). An aid that the table switched off is shown off, with "Off at this table", and cannot be pressed |
| Settings › Helpers (`/me/settings/helpers`) | a member | every aid of the live games, once each, in one list, worded as concepts with no game named (`aidRowsOf`, `AidSwitches`); the same window over a game's board |

## Where a choice is kept

| Who | Where |
| --- | --- |
| A guest | the device alone: `localStorage`, `pbgo:aids-off` |
| A member | their account, `user_metadata.pbgo_aids_off`, and a copy on each device that plays: the account wins once it holds a choice, and the choices a device made as a guest go to an account that never held one (`useAidsSync`, mounted by `GameHud`) |

Both hold the same list: the ids of the aids switched off, `["card-powers"]` (`@pbgo/accounts/aids`: `cleanAidsOff`, `withAid`, `isAidOn`). Another tab of the device follows a change at once.

## On the board

A board asks whether an aid is on with `useAid(id)` (`@pbgo/core/lib/aids-store`): a plain store, since the table is a canvas where the context of the page does not reach, and the server renders every aid on. The kit asks for the ones it draws (`CardHintHost` draws no hint when `card-powers` is off); a board asks for the others, and combines a table option with it.

```tsx
const notesOn = useAid(CLUE_NOTES)
const notes = art.notes(notesPlan(notesOn ? card.notes : null))
```

## A new aid

An entry of `AIDS` (a concept: words that fit any game, `option: true` when it is also a table option), its two UI texts (`packages/studio-kit/src/constants.ts` and `translations.ts`), `useAid` where it is drawn (the kit, or the board), and its id in the `aids` of each game that draws it. A table option keeps the aid's id as its key, with its lobby helper of the same key in the platform's Sanity project.

## Where it is used

| Game | Aids |
| --- | --- |
| Courtisans | `card-powers` |
| Skull King | `card-powers`, `live-score`, `round-goal` |
| Love Letter | `card-powers`, `guess-hints`, `discard-view`, `cards-left` |
| Flip 7 | `card-powers`, `discard-view`, `cards-left`, `draw-risk` |
| Flip 7: With a Vengeance | `card-powers`, `discard-view`, `cards-left`, `draw-risk` |
| Hanabi | `clue-notes`, `discard-view`, `cards-left` |
| TimeBomb | `cards-left` |

`reveal-memory` is in the list and drawn by no board yet: it needs the engine to keep what was shown, so that a reload remembers it too.
