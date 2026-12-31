# Illustrations

This page is the flat drawings of the site. The pictures made in Blender have [their own](11-3d-visuals.md).

A small drawing that stands where the page has nothing to show yet, or where a word is slower than a picture. It says the situation with a wink: a list of tables with nobody in it is a desert out of a western. The platform is black and white and the games' art is its only colour, so a drawing stays in the greys of the text and never competes with a game's cover.

## The desert

`DesertScene` stands over the words of a list of tables or of tournaments that is empty, in the media of an [Empty](../03-components/04-surfaces/07-empty.md).

```specimen
empty-desert
```

## When to draw one

- An empty state that a visitor meets often, where the drawing makes the wait lighter: a list with nobody in it, a search that finds nothing, a page that does not exist.
- A step that is easier to see than to read, such as the control of a browser to press (`InstallSteps`, `@pbgo/ui/platform/install-guide`).
- Never as decoration beside content that is there, never behind text, and never for an error that costs the visitor something: there, plain words.
- One drawing in a view. A small empty state inside a card or a menu keeps its icon.

## The idea

- One scene, one joke, understood in a second and without its words: a place, one character or object, and one thing out of place (the cactus wears a hat).
- It says what is missing, not that something is broken: a desert is quiet, it is not a failure.
- It borrows from play, travel and films. It never shows the art, the characters or the symbols of a game: those belong to their publishers.
- It works in every language: no letter and no word in the drawing.

## The drawing

- Greys of `currentColor` at an opacity, so that it follows the text and its surface. `text-card` cuts a shape out of the one behind it. No tint, no hex.
- Flat shapes first, then a few lines, with round caps and joins. The far things are the faintest, the character is the most present.
- No frame and no edge: the ground fades out at both sides with a mask.
- Wider than tall, about two to one, `w-60` at the most over the words of an empty state, and readable at half that size.
- At most one thing moves, slowly and in a loop, with `motion-safe:` classes. With less motion the drawing is still, and must be complete that way: nothing that matters is off the scene ([Motion](07-motion.md)).

## In the code

A drawing is an inline SVG in a component of its own, `packages/ui/src/platform/<name>-scene.tsx`, with no picture file and no request. It is decorative: `aria-hidden`, since the words beside it say everything. Its ids come from `useId`, so that two of them can be on one page.

```tsx
<Empty>
  <EmptyHeader>
    <EmptyMedia>
      <DesertScene />
    </EmptyMedia>
    <EmptyTitle>No open tables</EmptyTitle>
  </EmptyHeader>
</Empty>
```

## Where it comes from

Every drawing is made for the platform. None is copied, traced or adapted from someone else's, and none comes from an image bank, free or not: there is no licence to follow and no credit to owe. The pull request that adds one says who or what drew it.

## Before it ships

- Looked at on a phone and on a desktop, at its real size, on the page's black and on a card.
- Looked at with less motion, and while it moves for a full loop.
- Shown to someone without its words: they say what is missing.
