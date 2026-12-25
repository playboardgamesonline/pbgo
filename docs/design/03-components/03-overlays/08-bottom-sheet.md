# Bottom sheet

Module: `@pbgo/ui/platform/bottom-sheet`

A window that comes up from the foot of the screen over the page, almost as tall as it, for a task of its own on a phone: opening a table, the news, the friends. The page stays under it, dimmed. A cross at the top right closes it, and so do Escape, a press on the page above it and pulling it down by its top bar.

```specimen
bottom-sheet-default
```

What it holds scrolls inside it. Its main button is a `2xl` one in a foot that is `sticky bottom-0`, so that it stays in view, with a fade of the background above it and the room of the phone's own bar under it (`env(safe-area-inset-bottom)`).

The page says whether it is open and hears that it asks to close (`onClose`), then that it has left (`onClosed`): a sheet that has an address changes it only then. It moves on `SPRING_SHEET`, with no bounce, and only fades when the visitor asks for less motion.

`showTitle` draws the title at the start of the top bar, for a sheet whose content does not say what it is; without it the title is for a screen reader. `over` lifts the sheet above the fixed bars of the page. `fit` makes it as tall as what it holds, up to the full height, for a short choice (how to play a game) that leaves the page in view above it.
