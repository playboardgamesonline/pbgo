# Multi select

Module: `@pbgo/ui/platform/multi-select`

A limited multiple choice. What is picked stands in a row of chips, each with its small cover and a button that puts it back; a counter says how many are picked of how many can be; a button opens a panel with a search field to pick more.

```specimen
multi-select
```

- `max` is the limit. The pick that reaches it closes the panel, and the button is off: there is no one more.
- The chips keep the order in which the options were picked.
- `suggestions` draws a line of quieter chips under the field, six at the most, the best first: a press picks one and the next takes its place. A suggestion can have a small `mark` after its name, such as the mark of a favourite. The line goes when the field is full.
- The panel is a [combobox](06-combobox.md) with `max`, in a modal [popover](../03-overlays/03-popover.md).
