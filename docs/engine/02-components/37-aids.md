# Aids

An aid is something the screen of a game shows a player to help them play: what a card does, above the hand; what the others told a player about their cards; the choices that can no longer be right, greyed. Every aid is on for every player until a player switches it off for themselves. A choice is global: a player who switches off the card powers has them off in every game that draws them, and the others at their table keep theirs. A game's screen shows only its own.

## An aid is a concept

Every aid is a concept of the kit, worded once and never after a game: its words say what it does in any game that draws it, and no game is named in them (`packages/games/src/aids.test.ts` refuses a game's name). The list is `AIDS` of `@pbgo/core/lib/aids`: its words in English for the settings, and two UI texts each for the game (four languages).

| Aid | Name | What it does | Also a table option |
| --- | --- | --- | --- |
| `card-powers` | Card powers | What a card does, above your hand, when you look at it or pick it ([card hint](35-card-hints.md)) | no |
| `clue-notes` | Clue memory | Your cards keep what the other players told you about them | yes |
| `guess-hints` | Ruled-out choices | When you name a card, the ones that can no longer be right are greyed out | yes |
| `discard-view` | Discard pile | The cards of the discard pile, in a small window over it when you point at it | no |
| `unplayable-cards` | Unplayable cards | The cards of your hand that cannot be played now are greyed out | no |

An aid in `PAUSED_AIDS` (same file) is drawn in no game and has no switch anywhere, whatever a game declares and a player chose: `card-powers` for now. Taking it out of the list brings it back everywhere.

An aid never plays nor counts for the player: it shows what the rules let them look at, never which move to make, a chance or a score worked out for them. A move that can be made is not lit as a help (greying the cards the rules forbid is allowed, as `unplayable-cards`: a press on one would be refused anyway), and no odds, cards left by kind, live score or goal is shown (the owner, 2026-12-15: that is cheating). The number of cards in the draw pile is the pile's own count, written under it. A sorted hand is no aid either: it is the default of every board.

## The window over the discard pile

A discard pile that the rules let any player look through, and that the table shows stacked so that only its top card can be read, says what it holds in a small window over it while the pointer is on it: each face once, as its picture from the game's Sanity project, sorted as a player sorts them (the colour or the family, then the lowest value first: `order`), with how many (`DiscardPeek` of `@pbgo/table`). The window never takes the pointer, and shows nothing when the player switched `discard-view` off.

```tsx
const peek = usePeek()
// the top card of the pile tells when the pointer is on it
const cards = discarded.map((card, i) => (i === discarded.length - 1 ? { ...cardOf(card), onHover: peek.onHover } : cardOf(card)))
<Zone frame={discardPlace} layout={pile(cards.length, { face: "up" })} size={CARD_SIZE} cards={cards} />
<DiscardPeek at={discardPlace} open={peek.open} cards={peekCards(view.discard, names)} />
```

A game whose discards lie spread in front of their players (each one read already) has no window. `packages/games/src/aids.test.ts` keeps `discard-view` in the `aids` of a game whose board draws a `DiscardPeek`, and only there.

## The cards that cannot be played

A board greys the cards of the viewer's hand that the rules forbid now (`disabled`). It passes every state of its hand through `useUnplayable()` of `@pbgo/table`: while `unplayable-cards` is switched off, a forbidden card looks like the others (`interactive`), and the board's own press of it still does nothing. What was shown during a game (a card revealed, a clue told) is no aid: the log of the game already says it.

```tsx
const shown = useUnplayable()
const state = shown(handState(step, choice, face, busy))
```

`packages/games/src/aids.test.ts` keeps `unplayable-cards` in the `aids` of a game whose board calls `useUnplayable`, and only there.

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

An entry of `AIDS` (a concept: words that fit any game, `option: true` when it is also a table option), its two UI texts (`packages/studio-kit/src/constants.ts` and `translations.ts`), `useAid` where it is drawn (the kit, or the board), and its id in the `aids` of each game that draws it. A table option keeps the aid's id as its key, with its lobby helper of the same key in the platform's Sanity project. The lobby draws no switch for it (the owner, 2026-12-17: an aid is each player's choice): a table that is not ranked keeps every helper on, and each player turns an aid off for themselves.

## Where it is used

| Game | Aids |
| --- | --- |
| Courtisans | `card-powers` |
| Skull King | `card-powers`, `unplayable-cards` |
| Love Letter | `card-powers`, `guess-hints`, `unplayable-cards` |
| Odin | `unplayable-cards` |
| dnup | `unplayable-cards` |
| Flip 7 | `card-powers`, `discard-view` |
| Flip 7: With a Vengeance | `card-powers`, `discard-view` |
| Hanabi | `clue-notes`, `discard-view` |

