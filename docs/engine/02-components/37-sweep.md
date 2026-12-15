# Sweep

A card that leaves the table for good does not vanish where it lay: it flies to the place the board names, its discard or its draw pile, with the others that leave with it, together, one a hair after the other, as a hand gathers the cards of a round. Shared: `packages/table/src/table/sweep.tsx` draws it, `sweep-path.ts` holds what is pure (`SWEEP`, `sweepDelay`, `sweepPose`), tested in `sweep-path.test.ts`, and the table's pose memory says which cards left for good (`orphans`, [Pose memory](05-poses-and-motion.md#pose-memory)).

Press Next round: the cards of the round go to the discard, and new ones come.

```specimen
scene-sweep
```

## The place

`sweepTo` of `Table` is the pose the cards go to, in the world: the way a card lies on that pile, face down most of the time (`onTable(x, z, { face: "down" })`). A table with no `sweepTo` lets its cards vanish where they lay.

```tsx
const sweepTo = useMemo(() => onTable(discard.x, discard.z, { face: "down", y: 0.2, scale: cardScale }), [discard, cardScale])

<Table camera={camera} surface={SURFACE} sweepTo={sweepTo}>
```

## Which cards

- A card with an `id` that leaves the table, and that no card with the same `id` comes back for, is swept. A card that changes place (it leaves a zone and a card with its id comes in another) is not: it flies to its new place, as before.
- A card that a board sends somewhere itself (a trick to the winner's pile, a card to a hand) keeps its id there, so the sweep never takes it.
- A card with no `id`, or one that was `hidden` when it left, is not swept.
- A card that comes back with its id a moment later, while its copy is on its way, takes over from the copy.

## How it moves

| What | Value |
| --- | --- |
| A card goes in | `SWEEP.duration`, 0.8 s, on the kit's travel curve ([Motion](36-motion.md)) |
| It arches | `SWEEP.arch`, 0.9 world units at mid-way |
| One after the other | `SWEEP.step`, 0.025 s apart, the last waiting `SWEEP.most`, 0.3 s, at the most |

- What flies is a copy of the card: its front and its back, with nothing a game draws over the front. It turns to the way the pile lies as it goes, so that a face is seen only at the start.
- A visitor who asks for less motion gets the cards gone at once, as with no sweep.

## Limits

- The sweep does not wait for anything and holds nothing back: a board whose next deal comes from the same pile can wait `SWEEP.duration` before its deal, so that the old cards land before the new ones leave the pile ([Pace](33-pace.md)).
- The copy lands on the pile and is gone: the pile itself draws the count the view gives it.
