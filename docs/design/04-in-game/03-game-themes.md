# Game themes

Nothing on a game's screen is drawn with the platform tokens but its social dock: each game owns its universe, the table and the screen around it. The components are shared, logic and layout alike; a game tunes their look through its skin (its colors and fonts) and, where a part has a group, through `UI_THEME` in its binding (`motion`, `announcement`, `seat`, `gameOver`) ([the rules](../01-guidelines/04-in-game-rules.md)). Three parts are tuned by it (`UiTheme` in `lib/binding.ts`; `lib/ui-theme.ts` holds the defaults and `announcementTheme|seatTheme|gameOverTheme`): the announcements, the seat label and the end screen (its colours alone: its type and its corners are the platform's).

Every specimen of these pages sits inside its game's tokens, two games side by side, and both sides use the same neutral sample copy, so that only the look differs.

```specimen
game-themes
```

## The theme contract

`UI_THEME?: UiTheme` is in the binding's `.` (isomorphic). Every field is optional and a CSS value only (`var(--accent-game)` works).

- Nothing declared means the defaults of `lib/ui-theme.ts`, the look the games had before they could tune it: white letters with a thin gold outline, gold hairlines and stars, a black veil; round seat discs; the skin's surface with a thin accent line. They are drawn with the game's skin tokens.
- Six groups: `motion` (`"calm"` by default: fades and short slides; `"lively"`: also confetti, springs and the emoji burst), `announcement`, `seat`, `card`, `button` and `gameOver` (their fields are in [Announcements](06-announcements.md), [Seat label](04-seat-label.md) and [Game over](07-game-over.md)). `card` is the bloom of light a card on the table wears in each of its states, a colour and a strength for each: the colour is a key of the game's theme (`accent`, `foreground`…) or `#rrggbb`, since the table draws it in 3D ([Cards](../../engine/02-components/04-cards.md#states)). `button` is the colour of the buttons on the table, `primary` for the action that goes on and `neutral` for the quieter ones, each a key of the game's theme or `#rrggbb` (the accent and the text colour by default: [Floor buttons](../../engine/02-components/25-floor-buttons.md#tones)).
- The log of the turns, the players with their scores, the chat and the windows of the menu have no group: they read the skin tokens alone (`--foreground`, `--background`, `--surface`, `--accent-game`, the fonts), whose defaults in `game.css` are the look of a game with no skin, and lay their text on the table with `table-ink`. A group is added when a game asks for a field that the skin cannot give. So the three grounds of the skin (`background`, `surface`, `surfaceDark`) are of the hue of the table: a table that changes colour changes them too.
- Two properties of a game's `styles.css` correct a title font that reads badly in the lists: `--display-scale` sets it larger (dnup, whose League Gothic is very narrow), and `--font-digits` names a family that holds the figures alone, with its comma, for a font whose figures are signs (Odin: the 0 of Norse is a rune); `UI_THEME.lettering.figures` says the same to the table.
- Courtisans keeps its banquet in `games/courtisans/src/lib/ui-theme.ts`: gold line and stars on navy, `--font-accent`, round gold-ringed discs, lively.
- The template wears the look of the family in `template/src/lib/ui-theme.ts`: the theme's tokens, round seats, an end card of `2rem`, calm; its colours are stand-ins marked `template-look`, which a new game replaces with its box's.

A game never forks or restyles an in-game component: it asks for a field in `UiTheme`, which every game then gets.
