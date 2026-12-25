# In-game rules

A game's screen is drawn in the game's look. The table (its cards, tokens, seat plates, announcements, confetti) and everything around it (the state of the game with its log of the turns, the players with their scores, the chat, the windows of the menu of the game, the end screen) read the game's skin tokens, set by `themeStyle()` on the page and tuned by `UI_THEME` where a field exists (see [Game themes](../04-in-game/03-game-themes.md)). The islands of the platform's look are the social dock with its panel and the menu of its picture, and the card of a player that opens on a row of the list of the players: the platform's tokens, Geist, the `.platform` class, from `@pbgo/ui/platform`.

- In the game's look, nothing of the platform's: no `@pbgo/ui/platform`, no Geist, no `.platform` class. The end screen is the one exception, for its type and its corners alone (below). A game with no skin takes the defaults of `game.css`, a sober palette, so an interface never reads a token that is not there. `platform-look.test.ts` keeps the rule for the files that have moved and names the ones that have not.
- The social dock, its panel and the card of a player keep the platform's look and carry the `.platform` class themselves, since a game's page is not `.platform`: a game never tunes them, and they never read a game's token.
- Text laid straight on the table, like the list of the players and the messages of the chat, has no card, veil or border behind it: it takes `table-ink`, a halo in the table's own colour, so that it reads over a felt, a card or a picture. The turn banner has none: its text is drawn plain ([Turn banner](../04-in-game/09-turn-banner.md)).
- A game never forks or restyles a shared component: for what it can tune it asks for a field in `UiTheme`, and for what an interface shows it gives its view what it reads (`standings`, the score of each player).
- No copy in shared components: every label is a `UI_TEXTS` key, in the four languages, or in English only until the language pass for a new one (`ENGLISH_ONLY_TEXTS`).
- The screens of a table that starts, between the platform's page and the board (`StartScreen`, `ReadyScreen`, PLT-107), are the platform's own moment: they stay in its look, in English until the language pass. When everyone is there, the start screen opens onto the table instead of cutting to it (`OPENING` of `lib/opening.ts`): its words go first (0.25 s), its black opens over 1.2 s, the game's mark lingers a little longer and grows as it fades, and the deal plays under it. No band follows.
- The end screen (`GameOverCard`) is a card centered on the screen, over a veil that dims the board, closed and opened again by the visitor, in the platform's type and corners (`brand-type`) and in the game's colours, with a picture of its table behind (`UI_THEME.gameOver`, `UI_THEME.seat`, the skin), in English until the language pass, with its own `short` layout.

## Room for the cookie banner

The banner floats over everything and moves nothing (the owner's rule, said on 2026-12-05 and again on 2026-12-15): no page, window, modal, game screen or HUD is shortened, padded, re-centred or lifted for it. The table, the HUD, the game's overlays, the chat and the start screens are as tall as the window and the banner passes over them until the visitor answers. The same goes for every page and window of the hub. `--consent-h` (the height of the banner's outer box) has one reader, the toaster, so that a toast is not hidden under the card; `packages/analytics/src/consent-room.test.ts` fails on any other use in the repo (a `var(--consent-h)`, `RESERVED_HEIGHT_VAR` or a call of `reserveSpace`).

## Compact layout

The Tailwind variant `short` (in `packages/core/styles/game.css`) is keyed on the viewport height, because a phone held sideways is wide but short. The HUD uses it and a game's overlays should too. The hub does not define it. To check a table on a phone held sideways, hide the `DesktopOnly` wall with injected CSS in the browser, never in the code.

The variant `rail` is a window with the information column ([Screens and game flow](../04-in-game/01-screens-and-game-flow.md#the-information-column)). The variant `snug` is a window of a computer or a tablet that has no room for it, where the table comes under the corners of the HUD: the log rests at its last lines, and the list of the players shows their pictures and scores alone. Both open whole under the pointer or the keyboard. It never applies to a phone.

## Motion

`motion/react` goes through `useMotion()` (`reduced`, `calm` or `lively`), and `GameHud` mounts `MotionConfig reducedMotion="user"`. Reduced motion always wins over `UI_THEME.motion`: short fades only, no confetti, springs or looping effects. CSS transitions use `duration-*` and `ease-standard` with `motion-reduce:transition-none`. Announcements stay up the same time and are read out in an `aria-live` region. Card and table motion belongs to `@pbgo/table`, not to the in-game UI.

## Clipping the HUD

`GameHud`'s root clips with `overflow-clip`, not `overflow-hidden`: a hidden box is still a scroll container, so a click or focus inside it could scroll the whole table out of place.
