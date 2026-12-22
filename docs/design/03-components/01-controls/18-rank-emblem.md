# Rank emblem

Modules: `@pbgo/ui/platform/rank-emblem`, `@pbgo/ui/platform/rank-badge`

The picture of a rank: the crest of its tier, one for each of the nine, drawn by the owner (`rank-crests.tsx`). A division does not change the crest: "Gold I" and "Gold III" wear the same one. A player with no rank has a dashed frame with a "?" in it.

```specimen
rank-emblem-tiers
```

- `RankEmblem` is decorative: the name of the rank is always written beside it, so a screen reader does not hear it. It is 4rem wide unless it is given another size (2.5rem in a card of a game's page, 1.75rem in the list of ranks of the career page, 1.25rem under a game's tile on the home).
- `RankBadge` writes the rank ("Gold II", "Legend") with the crest at its left, 1rem. Where an emblem is drawn beside it already, `crest={false}` leaves the badge's out.
- The crests are the owner's SVG as it came: their colours are the tokens `--crest-*` ([Colors](../../02-foundations/01-colors.md)). On a game's screen, which does not load the platform's stylesheet, the emblem is given the same values as its style (`CREST_COLOURS` of `@pbgo/ui/crest-colours`).
- Each drawn crest has ids of its own for its masks, clips and gradients, so any number of crests can be on one page.
