# Search field and filters

Modules: `@pbgo/ui/platform/search-field`, `@pbgo/ui/platform/filter-bar`

The search of the site and its filters, in one capsule. The bar holds a search and launches it: nothing on the page follows what is typed or picked until the visitor sends it, the same on every page.

```specimen
search-field-and-filters
```

- `FilterBar` is the capsule. It holds the field, then the filters.
- `SearchField` is the field: a magnifier, the text and, once there is one, the button that empties it. Enter puts a phone's keyboard away and calls `onSearch`. `bare` leaves the background to the bar; alone, the field has its own.
- `FilterSegment` is a filter of the bar: its name over what it is set to (`any` while it asks for nothing). It turns white while its [popover](../03-overlays/03-popover.md) is open. With a pick (`value`) it has a cross that takes it back and launches the search without it (`onClear`).
- `FilterMore` is the round button at the end, for the filters that have no segment, each a `FilterSection` of its panel. `FilterCount` says how many of them are set.
- `FilterTiles` is what there is to pick, drawn: a figure over its label, or before it (`inline`). The picks are white, and a press on one takes it back. One pick or several is the page's choice.
- `SeatsFigure` is a round table with its seats, `DialFigure` the part of an hour. An icon or a [cover tile](../04-surfaces/index.md) does as well.

Use a segment for the two or three filters people ask for first, and the round button for the others. On a phone the bar has the field and `FilterButton`, which opens every filter in a [bottom sheet](../03-overlays/08-bottom-sheet.md).

## Sending the search

The bar has one magnifier, at its start, and no button that sends the search. It is launched from where the visitor is:

- in the field, by Enter, or by the first row of the suggestions;
- in a panel, or in the sheet of a phone, by the button at its foot, which says what the search finds ("Show 12 games") and closes the panel. Its number is the one thing that follows each pick. A panel never closes on a pick, even of one choice, and has a button that clears its picks at the start of its foot;
- on a filter that was sent, or on the text, by the cross that takes it back: the search is launched again without it.

A pick that was not sent does not stay in the bar: a press outside the bar and its panels drops it. Going from one panel to another keeps it, so that several filters are sent at once.

## The suggestions

The field can suggest what its text finds, in `SearchSuggestions`: a glass panel 8px under the bar, over the page, placed from the nearest `relative` box. Each `SearchSuggestion` is a link: its picture in a 4:3 frame (a cover fills it, a logo sits whole on it with `pictureFit="contain"`), its title with a badge ("Coming soon", "New") and a dimmed line under them. It is grey under the pointer and while it is `active`. `SearchSuggestionsAll` is the first row, right under the field: every result of the text, which launches the search.

A field that finds more than one kind of thing puts them in `SearchSuggestionColumns`, and the panel takes the width of the bar: the games at the left with the first row, and at the right, after a hairline, one `SearchSuggestionGroup` over the other, each under its name ("Designers & artists", "Publishers"). Their rows are `SearchNameSuggestion`: initials in a circle for a person, a logo whole in a small frame for a brand, then the name and a dimmed line. Under `md`, and on the search screen of a phone, the columns follow one another. The arrow keys go down the first column, then the second.

The field keeps the focus: it is a `combobox` whose `aria-controls` names the list and whose `aria-activedescendant` names the active suggestion. The arrow keys move the active one, Enter follows it (Enter with none active sends the search), Escape and leaving the field close the list. A press on a suggestion must not take the focus from the field first (`onMouseDown` prevents it), or the list would close before the link is followed.
