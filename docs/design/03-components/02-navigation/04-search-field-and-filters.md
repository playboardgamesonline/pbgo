# Search field and filters

Modules: `@pbgo/ui/platform/search-field`, `@pbgo/ui/platform/filter-pill`

The search of a list that follows what is typed, on one line as wide as the list: a flat grey field, then a pill for each filter. There is no button that sends it, since the list under it is the answer.

```specimen
search-field-and-filters
```

- `SearchField` is the field: a magnifier, the text and, once there is one, the button that empties it. Enter puts a phone's keyboard away and calls `onSearch`.
- `FilterRow` holds the pills on one line, which scrolls sideways where they do not fit.
- `FilterPill` is outlined and says what it filters while it asks for nothing. With a pick (`value`) it is white, says the pick in place of the name and has a cross that takes it back (`onClear`). It opens a [popover](../03-overlays/03-popover.md).
- `FilterChoices` is what the panel holds: large choices, one at a time, in three or four columns, or one under the other. A press on the pick takes it back. For a long list with several picks, use a [combobox](../01-controls/06-combobox.md).
- `FilterToggle` is a filter that is only on or off, with no panel.

Under `lg` the pills go on a line of their own under the field. The search with its button, for a page that leads to the results, is the [search bar](03-search-bar.md).
