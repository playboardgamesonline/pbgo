# Search field and filters

Modules: `@pbgo/ui/platform/search-field`, `@pbgo/ui/platform/filter-bar`

The search of a list that follows what is typed, and its filters, in one capsule. There is no button that sends it, since the list under it is the answer.

```specimen
search-field-and-filters
```

- `FilterBar` is the capsule. It holds the field, then the filters.
- `SearchField` is the field: a magnifier, the text and, once there is one, the button that empties it. Enter puts a phone's keyboard away and calls `onSearch`. `bare` leaves the background to the bar; alone, the field has its own.
- `FilterSegment` is a filter of the bar: its icon, its name and what it is set to (`any` while it asks for nothing). It turns white while its [popover](../03-overlays/03-popover.md) is open. With a pick (`value`) it has a cross that takes it back (`onClear`).
- `FilterMore` is the round button at the end, for the filters that have no segment, each a `FilterSection` of its panel. `FilterCount` says how many of them are set.
- `FilterTiles` is what there is to pick, drawn: a figure over its label, or before it (`inline`). The picks are white, and a press on one takes it back. One pick or several is the page's choice.
- `SeatsFigure` is a round table with its seats, `DialFigure` the part of an hour. An icon or a [cover tile](../04-surfaces/index.md) does as well.

Use a segment for the two or three filters people ask for first, and the round button for the others. On a phone the bar has the field and `FilterButton`, which opens every filter in a [bottom sheet](../03-overlays/08-bottom-sheet.md). The search with its button, for a page that leads to the results, is the [search bar](03-search-bar.md).
