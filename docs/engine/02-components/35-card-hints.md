# Card hints

A card hint says what a card does: the power of the card a player looks at, in the game's words, told above the viewer's hand while the card is under the pointer or picked. A player who has not read the rules learns there what a noble, an assassin, a Pirate or a Mermaid does, at the moment they hold it. It is for a card that has a power; a card that is only a number or a colour says nothing, and so does a card whose face prints its text in full. It is not an instruction either: what to do now is a sentence of the ticker, and the hint only tells what the card is ([Whose turn it is](03-seats.md#whose-turn-it-is)).

The card hints are paused: no game draws them for now, and no player sees a switch for them. `card-powers` is in `PAUSED_AIDS` of `@pbgo/core/lib/aids`; taking it out of the list brings them back in every game. The boards keep giving their cards a `hint`.

## The parts of a card hint

| Part | What it is | Where it comes from |
| --- | --- | --- |
| Title | The name of the card or of its power ("Assassin", "Skull King"), in the game's display font | the game's Sanity project: the name of the card or of its role |
| Picture | A small picture before the title, the pictogram of the role or of the card, when the game has one | the game's Sanity project, optional |
| Text | What the card does, in the rulebook's words, in the game's body font, a little faded | the game's Sanity project: the `effect` of the card, a `localeText` |
| Place | Above the viewer's hand, at the bottom left of the screen, on the table like the ticker: no panel, no shadow. It never takes the pointer, so it hides nothing that can be pressed | `CardHintHost`, mounted by `GameHud`; `--card-hint-bottom` moves it up or down (31% of the screen by default) |
| Motion | It comes in from a little below and fades as it goes, in 0.15 s; another card replaces it at once | `CardHintHost` |
| Off | A player may switch it off for themselves, in every game at once: it is the kit's aid `card-powers` ([Aids](37-aids.md)), which a game whose cards have a `hint` declares in the registry | `useAid` in `CardHintHost` |

## On the table

A card of a `Zone` has a `hint`: `{ title, text, icon? }` (`CardHint`, exported by `@pbgo/table`). The zone tells it while the card is under the pointer, and else while a card of the zone is `selected`; it stops when neither is left and when it unmounts. Each zone is a source of its own, so a hand and a row of the table never take each other's hint away: the last card looked at wins, and the one before comes back when it stops.

```tsx
<Zone
  layout={screenHandLayout(hand.length, screen, CARD_SIZE, HAND_SETTINGS, raised)}
  size={CARD_SIZE}
  cards={hand.map((card) => ({
    key: card.id,
    id: card.id,
    front: faces.face(card),
    back: faces.back,
    hint: card.role ? { title: catalog.roles[card.role].name, text: catalog.roles[card.role].effect, icon: catalog.roles[card.role].pictogramUrl } : null,
  }))}
/>
```

A part of the board that is not a zone tells one with `showCardHint(source, hint)` and stops with `showCardHint(source, null)` (`@pbgo/core/components/game/card-hint`): the store is a plain module, since the table is a canvas where the context of the page does not reach, the same way as the prompts ([Bets and choices](12-bets-and-choices.md)).

## In the game's Sanity project

A card that has a power, or the role it shares with others, has an `Effect` field, a `localeText`, right after its name: Courtisans' `role`, Skull King's `specialCard`. The rules themselves stay the engine's: the field is words for the players, never read by a rule. A text Sanity does not have reads `[missing: <key>]` like every text of a board.

## Where it is used

| Game | Cards that tell their power | Sanity |
| --- | --- | --- |
| Courtisans | the noble, the spy, the assassin and the guard, in the hand | `role.effect` |
| Skull King | the special cards (Pirates, Tigress, Skull King, Mermaids, Escape), in the hand and in the trick | `specialCard.effect` |
| Love Letter | the characters, in the hand | `character.text` |
| Flip 7 | the action cards (Freeze, Flip Three, Second Chance), in every line | `actionCard.effect` |
| Flip 7: With a Vengeance | the special numbers (Zero, Unlucky 7, Lucky 13) and the action cards, in every line | `specialCard.effect`, `actionCard.effect` |
