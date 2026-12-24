# Search field and filters

Modules: `@pbgo/ui/platform/search-field`, `@pbgo/ui/platform/filter-bar`

The search of the site and its filters, in one capsule. It ends with a white button, the same on every page. Over a list, the list follows what is typed and picked at once, and the button leads down to it. On a page that leads to the results (the public home), it sends the search.

```specimen
search-field-and-filters
```

- `FilterBar` is the capsule. It holds the field, then the filters.
- `SearchField` is the field: a magnifier, the text and, once there is one, the button that empties it. Enter puts a phone's keyboard away and calls `onSearch`. `bare` leaves the background to the bar; alone, the field has its own.
- `FilterSegment` is a filter of the bar: its icon, its name and what it is set to (`any` while it asks for nothing). It turns white while its [popover](../03-overlays/03-popover.md) is open. With a pick (`value`) it has a cross that takes it back (`onClear`).
- `FilterMore` is the round button at the end, for the filters that have no segment, each a `FilterSection` of its panel. `FilterCount` says how many of them are set.
- `FilterTiles` is what there is to pick, drawn: a figure over its label, or before it (`inline`). The picks are white, and a press on one takes it back. One pick or several is the page's choice.
- `SeatsFigure` is a round table with its seats, `DialFigure` the part of an hour. An icon or a [cover tile](../04-surfaces/index.md) does as well.

Use a segment for the two or three filters people ask for first, and the round button for the others. On a phone the bar has the field and `FilterButton`, which opens every filter in a [bottom sheet](../03-overlays/08-bottom-sheet.md).

## Sending the search

`FilterSubmit` is the last thing in the bar, white, with its word from `lg` and the magnifier alone under it. On a phone the bar leaves it out: Enter does the same, and so does the button at the foot of the sheet of filters.

A panel of one choice closes on it. A panel where several can be picked stays open, so it ends with a foot: the button that clears the picks at the start, and at the end the one that says what they leave ("Show 12 games"), which closes the panel and leads to the results. Its number follows each pick.

## The suggestions

There, the field can suggest what its text finds, in `SearchSuggestions`: a glass panel 8px under the bar, over the page, placed from the nearest `relative` box. Each `SearchSuggestion` is a link: its picture in a 4:3 frame (a cover fills it, a logo sits whole on it with `pictureFit="contain"`), its title with a badge ("Coming soon", "New") and a dimmed line under them. It is grey under the pointer and while it is `active`.

The field keeps the focus: it is a `combobox` whose `aria-controls` names the list and whose `aria-activedescendant` names the active suggestion. The arrow keys move the active one, Enter follows it (Enter with none active sends the search), Escape and leaving the field close the list. A press on a suggestion must not take the focus from the field first (`onMouseDown` prevents it), or the list would close before the link is followed.
