# Moments of information

What another player did **to the viewer** is said on the viewer's screen alone: a Guard that asks them for a King, an Assassin that takes a card of their domain, a teammate who tells them "red". It looks a little like a transition, and is none: one line laid on the table with no card or pill behind it, in the middle of the screen's width, under its top edge or in its middle, never over the whole screen. Who did it (their picture, their name in their colour), one short sentence, and what it is about when the table no longer shows it (the card that left; for a clue, how many cards and the colour or value as the cards print them).

```specimen
info-moments
```

## The rules

- **For the viewer alone.** A moment is about what was done to the player who reads it. What the whole table must know (a Flip 7, the last round, the bids shown) is the `round` announcement, the line at the top ([Transitions](./38-transitions.md), "A moment of the game").
- **One fixed sentence.** A word of the game's Sanity texts (`moment…`), with `{player}` for who did it and the game's own placeholders (`{card}`, `{told}`). Never a sentence picked among several, never an instruction ("now play a card"): what can be played lights up on the table.
- **Never over the whole screen.** It has two places (`place`): `top`, under the top edge of the screen (`INFO_MOMENT.top`), for what the viewer is told (a card placed in their domain, a clue), above the cards a screen shows the viewer alone (`screenMiddleLayout` of a Priest's look, a Baron's comparison); and `middle`, the middle of the screen, for what is done against the viewer (a Guard that asks them, an Assassin that takes their card). A board that draws its own picture of the moment in the middle gives a share of the height instead, so that the line heads that picture (Love Letter's medallion of a Guard's question).
- **One at a time.** A moment stays `INFO_MOMENT.hold` (2.6 s), then the next one comes. It waits while a drawn announcement holds the screen; one that waited more than `INFO_MOMENT.stale` (6 s) is no longer news and is dropped.
- **Nothing on a reload.** The lines of the log that were there when the board opened (a late join, a reload) and those that came behind the start screen say nothing.
- **A word Sanity does not have yet shows nothing.** A player never reads `[missing: …]`: the moment is skipped until the word is published.

It moves in the kit's motion language (Supple, [Motion](./36-motion.md)): it rises 14 px into place on the travel curve and leaves fading upward; under reduced motion it only fades. It is a small line, not a title: written in the screen's display font (`text-lg`) and the table's ink, with the halo of the text of the table (`table-ink`), and what it is about is barely taller than the words. Behind it is the shade of every notice of the screen (`NoticeShade`, `NOTICE_SHADE` of `@pbgo/core/lib/announcement-settings`): the game's veil falling from the top edge to nothing, or a band of it around a line in the middle of the screen; a board that draws a picture of its own under the line darkens the table itself. The shade lies on the table alone, under the corners of the HUD and the column of information, and a move taken back and a turn that waits are told on it too. A board keeps the band at the top clear of its cards with `NOTICE_ROOM`. A figure is written in the display font the game uploaded, and it is read out in a polite live region.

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

A moment is `{ by, text, picture?, mark?, figure?, count?, place? }`: `picture` is the URL of a card's face (from the game's Sanity project); `mark` a pictogram of the game filled with a colour (`{ src, color }`, a round swatch of the colour while the game has no pictogram); `figure` a number written large in the game's display font; `count` how many of the viewer's cards it is about, written "×2" in the platform's plain font before them. Give what it is about only when the table no longer shows it, and as the game prints it: Hanabi's value is the numeral cut from its card, its colour the pictogram of the cards in that colour.

## In the games

| Game | Moments (words) | What it is about |
| --- | --- | --- |
| Courtisans | a card another player placed in the viewer's domain (`momentPlaced`, top); an Assassin eliminated a card of it (`momentEliminated`, middle) | the card |
| Flip 7 | an action card given to the viewer (`momentPlay`) | the card |
| Flip 7: With a Vengeance | a card given to the viewer, a card of their line stolen, discarded, swapped (`momentPlay`, `momentSteal`, `momentRemove`, `momentSwap`) | the card |
| Hanabi | a clue to the viewer (`momentClue`: "Camille told you") | how many cards (×2, ×0 when it points at none) and the value as its card's numeral or the colour as its pictogram; the cards it points at light in the hand |
| Love Letter | a Guard's question, a Priest's look, a Baron's comparison, a King's trade, a Prince's discard (`momentGuess`, `momentLook`, `momentCompare`, `momentSwap`, `momentDiscard`) | the discarded card; the question, the look and the faces stay drawn on the screen by the board (the medallion, grey once the guess missed, with the sentence just above it in the middle of the screen; the cards side by side) |
| TimeBomb | a wire of the viewer's hand cut (`momentCut`) | the wire, which the table turns over |
| Trio | the viewer's lowest or highest card asked (`momentLowest`, `momentHighest`) | the card, which the table turns over |
| dnup | a card added to the viewer's set, or their set taken (`momentAdd`, `momentTake`) | |
| Odin, Skull King, Skyjo | none: no player acts on another one's cards; what concerns everyone is a `round` announcement (Skyjo's last turn, Skull King's bids) | |

A new game lists its own when its board is written ([Build a game](../04-build-a-game/10-moments.md)): every action of a player that falls on another player's cards or hand is a moment for that player.
