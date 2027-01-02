# Search field and filters

Modules: `@pbgo/ui/platform/search-field`, `@pbgo/ui/platform/search-window`, `@pbgo/ui/platform/filters`, and `NavbarSearch` of `@pbgo/ui/platform/navbar`

The site has one search. A field at the right of the navbar, just before the account, opens it, in a window over the page. The window holds a search and launches it: nothing on the page follows what is typed or picked until the visitor sends it.

```specimen
search-field-and-filters
```

- `NavbarSearch` is the way in: a grey field against the last island of the [navbar](02-navbar.md), with the keys that open the search in a small frame at its end (`hint`, a `Kbd` of `@pbgo/ui/platform/kbd`, not drawn under a finger). It is a button: the field where one types is in the window. It stays against the last island, whatever the width of that one, and gives up its width, down to its magnifier.
- `SearchWindow` is the window: a line for the field, then what it finds, which scrolls, and a `foot` that does not. It fades in at its place near the top of the window, from a hair smaller, and leaves the same way: it never travels from the field that opened it. Draw it in an `AnimatePresence`, which keeps it while it leaves. Its field never moves while the visitor types, and its height follows what it holds. On a phone it is the whole screen. Escape, a press outside or the button at the end of its line closes it.
- `SearchWindowFoot` is the foot that holds the buttons of the filters, `SearchWindowKeys` the one that says what the keys do (a `Kbd`, then a word), where there is a keyboard.
- `SearchField` is the field: a magnifier, the text and, once there is one, the button that empties it. Enter puts a phone's keyboard away and calls `onSearch`. `bare` leaves the background to the window.
- `FilterButton` shows the filters in place of what the search finds, and hides them. It is white while they are shown, and `FilterCount` says how many are set.
- `FilterSection` is a filter: its icon and its name over its tiles.
- `FilterTiles` is what there is to pick, drawn: a figure over its label, or before it (`inline`). The picks are white, and a press on one takes it back. One pick or several is the page's choice.
- `SeatsFigure` is a round table with its seats, `DialFigure` the part of an hour. An icon does as well.

From `md` no page has a field of its own, the front page included: the navbar's is the one search to see. On a phone whose bar has no room for it, the page has a small one.

## Sending the search

The search has one magnifier on its field and no button beside it. It is launched from where the visitor is:

- in the field, by Enter while no suggestion is active, or by the button at the end of the heading of the games (`SearchSuggestionsAll`);
- in the filters, by the button at the foot, which says what the search finds ("Show 12 games"). Its number is the one thing that follows each pick. A pick never sends the search by itself, and a button clears them all at the start of the foot.

## The suggestions

Before anything is typed the window shows where to begin: the first games as pictures (`SearchCoverSuggestion`), then the kinds of games that have a page (`SearchKindSuggestion`, an icon and a name).

`SearchSuggestions` is the list of what the text finds. Each `SearchSuggestion` is a link: its picture in a 4:3 frame (a cover fills it, a logo sits whole on it with `pictureFit="contain"`), its title with a badge ("Coming soon", "New") and a dimmed line under them. The letters that were typed (`typed`) stay white and the rest of the title is dimmed. The active suggestion has a grey fill, one element for the whole window, which glides from one to the next: the page makes active the one under the pointer as well as the one the arrow keys are on.

`SearchWishSuggestion` is a game found elsewhere, that the platform does not have: the row of a suggestion whose whole surface is a button. What the press does is written at its end with a heart ("I'm interested"), then with a tick once it is done ("Noted"); on a phone only the icon is drawn. These rows always come last, in a `SearchSuggestionGroup` of their own after a hairline.

A search that finds more than one kind of thing puts them in `SearchSuggestionColumns`: the games at the left, and at the right, after a hairline, one `SearchSuggestionGroup` over the other, each under its name ("Designers & artists", "Publishers"). Their rows are `SearchNameSuggestion`: initials in a circle for a person, a logo whole in a small frame for a brand, then the name and a dimmed line. Under `md` the columns follow one another. The arrow keys go down the first column, then the second.

The field keeps the focus: it is a `combobox` whose `aria-controls` names the list and whose `aria-activedescendant` names the active suggestion. The arrow keys move the active one, and Enter follows it (Enter with none active sends the search). The first game is active as soon as the text starts its name, so that a name and Enter open its page. Where the suggestions are a grid, the four arrows follow what is drawn. A press on a suggestion must not take the focus from the field (`onMouseDown` prevents it).
