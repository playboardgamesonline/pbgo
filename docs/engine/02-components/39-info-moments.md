# Moments of information

What another player did **to the viewer** is said on the viewer's screen alone: a Guard that asks them for a King, an Assassin that takes a card of their domain, a teammate who tells them "red". It looks a little like a transition, and is none: one small card, in the middle of the screen's width and in its upper part, over the table, never over the whole screen and with no veil of its own. Who did it (their picture, their name in their colour), one short sentence, and what it is about when the table no longer shows it (the card that left, the colour, the figure).

```specimen
info-moments
```

## The rules

- **For the viewer alone.** A moment is about what was done to the player who reads it. What the whole table must know (a Flip 7, the last round, the bids shown) is the `round` announcement, the line at the top ([Transitions](./38-transitions.md), "A moment of the game").
- **One fixed sentence.** A word of the game's Sanity texts (`moment…`), with `{player}` for who did it and the game's own placeholders (`{card}`, `{told}`). Never a sentence picked among several, never an instruction ("now play a card"): what can be played lights up on the table.
- **Never over the whole screen.** Its middle is at `INFO_MOMENT.top` (18 % of the height), above the cards a screen shows the viewer alone (`screenMiddleLayout` of a Priest's look, a Baron's comparison), which it heads.
- **One at a time.** A moment stays `INFO_MOMENT.hold` (2.6 s), then the next one comes. It waits while a drawn announcement holds the screen; one that waited more than `INFO_MOMENT.stale` (6 s) is no longer news and is dropped.
- **Nothing on a reload.** The lines of the log that were there when the board opened (a late join, a reload) and those that came behind the start screen say nothing.
- **A word Sanity does not have yet shows nothing.** A player never reads `[missing: …]`: the moment is skipped until the word is published.

It moves in the kit's motion language (Supple, [Motion](./36-motion.md)): it rises 14 px into place on the travel curve and leaves fading upward; under reduced motion it only fades. It is drawn in the game's own surface, ink and corners (`UI_THEME.gameOver`, the end-of-game card's), with a light white edge, and read out in a polite live region.

## In a board

`useInfoMoments` of `@pbgo/core/components/game/info-moment` reads the log of the table and asks the game for the moment of each new event (`momentOf`, null for most); the board draws what it returns in the overlay of its HUD, next to the announcements. The rules of a moment (the queue, the first reading, the timings) are pure, in `@pbgo/core/lib/info-moment` (`freshMoments`, `enqueue`, `INFO_MOMENT`), and tested.

```tsx
const moments = useInfoMoments<Flip7Event>({
  log,
  held,
  paused: !!current, // a drawn announcement holds the screen
  momentOf: (event) =>
    event.kind === "play" && event.target === meId && event.by !== meId
      ? { by: event.by, text: fill(words.momentPlay, { card: cardName(event.card.type, catalog.names) }), picture: catalog.faces[event.card.type] }
      : null,
})
…
overlay={<>{announcement}{moments}…</>}
```

A moment is `{ by, text, picture?, swatch?, figure? }`: `picture` is the URL of a card's face (from the game's Sanity project), `swatch` a CSS colour, `figure` a number or a short text in a round token. Give one only when the table no longer shows it.

## In the games

| Game | Moments (words) | What it is about |
| --- | --- | --- |
| Courtisans | an Assassin eliminated a card of the viewer's domain (`momentEliminated`) | the card, gone from the table |
| Flip 7 | an action card given to the viewer (`momentPlay`) | the card |
| Flip 7: With a Vengeance | a card given to the viewer, a card of their line stolen, discarded, swapped (`momentPlay`, `momentSteal`, `momentRemove`, `momentSwap`) | the card |
| Hanabi | a clue to the viewer (`momentClue`, `momentClueNone`) | the colour, or the value; the cards it points at light in the hand |
| Love Letter | a Guard's question, a Priest's look, a Baron's comparison, a King's trade, a Prince's discard (`momentGuess`, `momentLook`, `momentCompare`, `momentSwap`, `momentDiscard`) | the discarded card; the question, the look and the faces stay drawn on the screen by the board (the medallion and its verdict, the cards side by side) |
| TimeBomb | a wire of the viewer's hand cut (`momentCut`) | the wire, which the table turns over |
| Trio | the viewer's lowest or highest card asked (`momentLowest`, `momentHighest`) | the card, which the table turns over |
| dnup | a card added to the viewer's set, or their set taken (`momentAdd`, `momentTake`) | |
| Odin, Skull King, Skyjo | none: no player acts on another one's cards; what concerns everyone is a `round` announcement (Skyjo's last turn, Skull King's bids) | |

A new game lists its own when its board is written ([Build a game](../04-build-a-game/10-moments.md)): every action of a player that falls on another player's cards or hand is a moment for that player.
