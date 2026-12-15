# Aids

An aid is something the screen of a game shows a player to help them play: what a card does, above the hand; the notes of what a Hanabi card was told; the values a Guard can no longer name, greyed. Every aid is on for every player until a player switches it off for themselves. A choice is global: a player who switches off the card powers has them off in every game that draws them, and the others at their table keep theirs. Many aids are useful in a few games only; they are all in one place all the same, and a game's screen shows only its own.

## The two kinds

| Kind | What it is | Its words | Examples |
| --- | --- | --- | --- |
| The kit's | An aid the shared kit draws, the same in every game that has it | the platform's: `KIT_AIDS` of `@pbgo/core/lib/aids` (English, for the settings) and the game's UI texts (`aidCardPowers`, `aidCardPowersHelp`, four languages, in the game) | `card-powers`: the [card hint](35-card-hints.md) above the hand |
| A game's own | An option of its engine that is an aid: the table may switch it off for everyone (the host's Helpers in the lobby), and a player who has it on at their table may still switch it off for themselves | the option's (`option.<key>.label`, `option.<key>.help`) in the game, and its helper's title in the platform's Sanity project on the settings page | Hanabi's `clue-notes`, Love Letter's `guess-hints` |

A game says which it has in the registry, in the order a player reads them, the kit's first: `aids: ["card-powers", "guess-hints"]` (`packages/games/src/registry.ts`). A game with none has no `aids` and no row in its menu. `packages/games/src/aids.test.ts` reads the boards and keeps the list true: a board whose cards have a `hint` declares `card-powers`, and only such a board; a game's own aid is an option of its engine, and its board asks for it.

## Where a player switches one

| Where | Who | What |
| --- | --- | --- |
| The menu of the game's screen, "Game aids" | everyone, a guest too | a window with a row for each aid of this game only: its name, what it does and a switch (`AidsWindow`). A game's own aid that the table switched off is shown off, with "Off at this table", and cannot be pressed |
| Settings › Helpers (`/me/settings/helpers`) | a member | every aid of the live games, once each, in one list with no game named (`aidRowsOf`, `AidSwitches`): a game's own aid says which games have it; the same window over a game's board |

## Where a choice is kept

| Who | Where |
| --- | --- |
| A guest | the device alone: `localStorage`, `pbgo:aids-off` |
| A member | their account, `user_metadata.pbgo_aids_off`, and a copy on each device that plays: the account wins once it holds a choice, and the choices a device made as a guest go to an account that never held one (`useAidsSync`, mounted by `GameHud`) |

Both hold the same list: the ids of the aids switched off, `["card-powers"]` (`@pbgo/accounts/aids`: `cleanAidsOff`, `withAid`, `isAidOn`). Another tab of the device follows a change at once.

## On the board

A board asks whether an aid is on with `useAid(id)` (`@pbgo/core/lib/aids-store`): a plain store, since the table is a canvas where the context of the page does not reach, and the server renders every aid on. The kit's are asked by the kit (`CardHintHost` draws no hint when `card-powers` is off); a game's own by its board, which combines it with the table's option.

```tsx
const notesOn = useAid(CLUE_NOTES)
const notes = art.notes(notesPlan(notesOn ? card.notes : null))
```

## A new aid

- Of the kit: an entry of `KIT_AIDS`, its two UI texts (`packages/studio-kit/src/constants.ts` and `translations.ts`), the kit reads it with `useAid`, and each game that draws it adds it to its `aids`.
- Of a game: an option of its engine (the lobby's helper of the same key in the platform's Sanity project), its words in the game's Sanity project, `useAid` on the board, and its key in the game's `aids`.

## Where it is used

| Game | Aids |
| --- | --- |
| Courtisans | `card-powers` |
| Skull King | `card-powers` |
| Love Letter | `card-powers`, `guess-hints` |
| Flip 7 | `card-powers` |
| Flip 7: With a Vengeance | `card-powers` |
| Hanabi | `clue-notes` |
