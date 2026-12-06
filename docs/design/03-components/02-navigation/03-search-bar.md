# Search bar

Module: `@pbgo/ui/platform/search-bar`

The big search of a page, in one of two layouts. `bar` is one line of glass: the magnifier at its start (the button that sends the search), the field, a button that clears the text and, at its end, what the page puts there; the filters, if any, stand under it in a row of their own. `box` is the search of the games (the home and `/games`): a taller glass box with the field on its first line and, on its second (`SearchBarFooter`), the filters at the left, the category first, and at its right, across both lines, the big button that sends the search (`SearchBarAction`). From 42rem of room the box and the button are pills. A filter is a stepper for a number, a slider for a limit, bars for a level, or a button that opens a panel or a menu. The field can suggest what its text finds in a list under the box (`SearchBarSuggestions`). It only draws; the page owns the text, the picks, the suggestions and what they find.

## Parts of the search bar

| Part | What it draws |
| --- | --- |
| `SearchBar` | The glass bar (`layout="bar"`) or box (`layout="box"`), what stands at the right of a box (`send`) and what hangs under it (`after`) |
| `SearchBarFooter` | The second line of a box: the filters |
| `SearchBarAction` | The big button that sends the search of a box, at its right across both lines (`send`) |
| `SearchBarSuggestions` | The list of suggestions under the box, over the page |
| `SearchBarSuggestion` | One suggestion: a link with its picture, its title, a line after it and a word at its end |
| `SearchBarField` | The text: the magnifier, the input and its clear button |
| `SearchBarSubmit` | The magnifier |
| `SearchBarInput` | The input |
| `SearchBarClear` | The button that empties the field |
| `SearchBarSegment` | An icon and what is picked, in a button that opens a panel or a menu: at the end of the bar, or `boxed` under it |
| `SearchBarFilters` | The filters: a row under a bar, or `inline` at the left of the second line of a box |
| `SearchBarGroup` | The place of one filter in the row |
| `SearchBarStepper` | A filter that is a number |
| `SearchBarIcon`, `SearchBarValue` | The icon that says what a filter is, and the value written beside it |

## Empty and filled

The field and each button need an `aria-label`: the bar shows no label of its own. `SearchBarClear` empties the field and puts the focus back in it.

```specimen
search-bar-states
```

## The box, with its filters

The field is on the first line. On the second, the filters, the category first, then the players, the duration, the complexity and the age, a size smaller than under a bar (40px high), set apart like the segments of a travel site's search (Airbnb's, Booking's): 12px between two with a thin rule in the middle, as tall as the text (from 42rem of room only: on a phone they wrap and a rule would start a line); they go on another line when the room runs out. At the right of the two lines, as tall as both, the Search button (`SearchBarAction`, the primary button with the magnifier). From 42rem of room the box is a pill (`rounded-full`, 12px of padding and 2rem at its left so its round end cuts into nothing, 16px between the two lines and the button) and so is the button: the one capsule of the platform, the owner's choice (2026-12-06). Under 42rem (a phone) the box is `rounded-3xl` and the button a 48px line under the filters, across the box, `rounded-2xl`. The home's box is as wide as the title, 60rem at the most (`max-w-hero-bar`) so that the filters and the button fit on one line; `/games` gives its search the same width. These filters filter nothing: they only step, slide, fill, open and search.

```specimen
search-bar-filters
```

## The suggestions

While the visitor types, the field can suggest what its text finds, in `SearchBarSuggestions` (the `after` of `SearchBar`): a glass panel as wide as the box, 8px under it, over the page. Each `SearchBarSuggestion` is a link: its picture at the left, 96px wide in a 4:3 frame (`rounded-tile`; a cover fills it, a logo sits whole on it with `pictureFit="contain"`, a plain frame when there is none), then, from the left, the title with its badge just after it (an outline `Badge`: "Coming soon", "New") and a dimmed line under them; its corner is the panel's less its padding (`rounded-nested`). It is grey under the pointer and while it is `active`.

The field keeps the focus: it is a `combobox` whose `aria-controls` names the list and whose `aria-activedescendant` names the active suggestion. The arrow keys move the active one, Enter follows it (Enter with none active sends the search), Escape and leaving the field close the list. A press on a suggestion must not take the focus from the field first (`onMouseDown` prevents it), or the list would close before the link is followed.

## The bar

- It is `rounded-3xl border glass`, a bar or a box alike; what is in it is `rounded-xl` and the magnifier's button `rounded-lg`, the bar's radius less its padding.
- Its glass is a step lighter than the other containers (`--card-bar`), so that it is read first (see [Glass](../../02-foundations/06-glass.md)).
- The magnifier is the button that sends the search (`SearchBarSubmit`, a ghost button); Enter in the field sends it too.

## The field

- The field is small and dim like a placeholder: what is typed has the colour of the placeholder (`text-muted-foreground`).
- The bar draws no ring or border around itself when the field has the focus: the caret says where the text goes.

## The category

At the end of a bar, or first on the second line of a box, a `SearchBarSegment`: an icon and what is picked, dimmed while nothing is (`idle`), in a button without a frame. Wrap it in a `PopoverTrigger asChild`, which gives it `aria-expanded`, which paints it while the panel is open. No label is drawn (a screen reader hears the `label`). The segment is always drawn: with no category yet its panel says so.

Its panel is a [Popover](../03-overlays/03-popover.md) that holds a [Combobox](../01-controls/06-combobox.md) (`@pbgo/ui/platform/combobox`): a list with a search field above it. Each option has its icon at the start of its row and the check of a pick at the other end. The panel has no padding of its own (`p-0`) and opens from the start of its segment.

## The picks

With nothing picked, the segment leaves out its value on a narrow bar, so that the field keeps its room. With `picks` (things that each have a name and an icon, the categories) the segment draws them as grey tags in place of its own icon and value, then how many more there are (`+2`). A tag is lighter under the pointer and while the panel is open; the segment behind it is never filled. On a narrow bar the tags are icons alone, and fewer.

## The filters

Under a bar, the filters stand in `SearchBarFilters`, centred on a line of their own that wraps when the room runs out; in a box, they are `inline`, from the start of its second line. Name the row with an `aria-label`. Each filter is in a `SearchBarGroup`, which under a bar is only a place: no background, no outline, no shadow . Only the age, a button that opens a menu, goes grey under the pointer.

| Filter | Control | Icon |
| --- | --- | --- |
| Players | `SearchBarStepper` | `UserMultipleIcon` |
| Duration | `Slider` with one thumb | `HourglassIcon` |
| Complexity | `Meter` | `Brain02Icon` |
| Age | `SearchBarSegment` that is `boxed` | `ChildIcon` |

The icons are the ones the game's card and page use, and `GridViewIcon` is the category's. Each filter starts on its own end of no limit (`@pbgo/catalog/filter`), so nothing is cut until a visitor picks.

- Players: a minus button, the number with its icon, a plus button. No label. It says "Any" until a first press picks a number.
- Duration: the hourglass (`SearchBarIcon`), the limit written after it (`SearchBarValue`, with no unit word since the hourglass says it), then a one-thumb [`Slider`](../01-controls/07-slider.md) with no dots, only the fill.
- Complexity: the icon and a [`Meter`](../01-controls/08-meter.md) with nothing written beside it. It is not `clearable`: there is always a level, all of them filled where it starts.
- Age: a `boxed` `SearchBarSegment` that opens a [`DropdownMenu`](../03-overlays/02-dropdown-menu.md) as wide as the button. It always has one age picked, "All ages" where it starts.

Nothing in the row is filled in or outlined to say what is picked: a filter shows what it is set to. A stepper's value is plain text and never empty ("Any" while nothing is picked); the first press picks a table of four, each press then moves it one place along its options (`stepOption`), the plus button stops at the last, and the minus button goes back to "Any" from the first.
