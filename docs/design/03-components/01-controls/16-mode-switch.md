# Mode switch

Module: `@pbgo/ui/platform/mode-switch`

The switch at the top of the signed-in home's play zone: one case for each thing the zone does, each its name alone, with no icon. It is a [segmented toggle group](10-toggle-group.md#segmented) a step bigger than the one of a form, and it fits what it holds: as wide as its cases and no wider than its column, never the width of the page, and centred in it unless the page says otherwise.

```specimen
mode-switch
```

- The thumb glides to the case that is picked, with the spring of the segmented group, and takes the corner of the case it is behind. It jumps when less motion is asked for.
- Its corner is a step rounder than a field and a step less than a capsule (`rounded-2xl` for the group, `rounded-xl` for a case), so the case keeps the shape of the group around it. In a narrow column the cases keep their names and take less room at their sides.
- A switch that is `disabled`, because a search is on, shows the case that is picked as strong as when it is set.
- It decides nothing: the cases are `options`, and `onValueChange` is how the page keeps the mode. `@pbgo/ui/play-zone` says what the home's three are: Normal, Ranked and Custom.
