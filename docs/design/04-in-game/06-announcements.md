# Announcements

Start, round, your turn, victory and defeat, over the table, in five kinds (`start`, `round`, `turn`, `victory`, `defeat`). Same timeline for every game (the veil, the title rising into focus, the subtitle). The presets and the timeline are in `lib/announcement-settings.ts`, pure and tested; `announcementSettings(preset, UI_THEME.announcement)` seeds them.

Not every kind is drawn. `start` and `turn` (`shown: false` in their presets) play their sound and are read out to a screen reader, and draw nothing: the start screen opens onto the table and the deal says the game has begun ([In-game rules](../01-guidelines/04-in-game-rules.md)), and the crown, the plate's light and the banner say whose turn it is. A new round is not announced either: the old cards are swept off the table and the deal shows it.

What is drawn is what the table cannot show by itself:

- `round`, a game's own event in the middle of a round (a Flip 7, the bids shown, the last round): a short line at the top of the table, with no hairlines, 1.8 s, on the shade of every notice (`NOTICE_SHADE`: the game's veil falling from the top edge to nothing), so that the table goes on being seen under it.
- `victory`, the end: centred, a little above the middle, under the crown of the table, the table darkened, read from the top down: one short line, always the same (the game's `winnerTitle`, "Winner"; never a sentence drawn from a list), the winner's medallion landing with its crown, then the winner's name and points, large (`kicker`). Then the end screen.
- `defeat`, a table that lost together: the title alone, centred, on a darker veil, with no medallion, no confetti and no spring.

`UI_THEME.announcement` sets the font, the letters, the veil, the hairlines and the confetti (`font`, `color`, `outline`, `shadow`, `veil`, `rule`, `confetti`), and `UI_THEME.motion` the flourish: `calm` fades and short slides, `lively` adds springs and confetti. Reduced motion always wins: everything fades at once, 150 ms at most.

Sizes go through `vh()`, `calc(var(--vh, 1vh) * n)`: a screen reads the viewport, a stage that sets `--vh` (the specimen below, scaled down) sizes like a screen of its own height. The stage of the specimen is a 1280 × 720 reference screen scaled down.

```specimen
announcements
```

## Tuning them

The debug panel (`?debug`, Shift+D; never on production) has every transition on its TRANSITION tab: "Opening" (the start screen opening onto the table, with Play again), "Cards" (flights, and the distance past which a card that changes zone flies), "Sweep" (the cards that leave the table), then a folder for each kind of announcement. Each kind starts with Play, which plays it again over the table (the last one the board said, drawn whatever `shown`), and the switches of its parts: drawn, veil, title, subtitle, crown; then every number of it. "Copy values" copies a folder as JSON, to paste as the preset in code.

