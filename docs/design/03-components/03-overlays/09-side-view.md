# Side view

Module: `@pbgo/ui/platform/side-view`

A view that slides over the whole screen of a phone from its right edge, as an app opens its next screen: the member's own space, from their picture. A round button at the top left goes back, and so do Escape and pushing the view to the right with a finger.

```specimen
side-view-default
```

The other end of the top line is for an action or two (`action`), round buttons of the same size, and `showTitle` writes the title in its middle. What the view holds fills the rest of the screen and scrolls inside itself. What lies over it, such as a conversation, goes in `over`: the view holds the focus and the pointer, so nothing outside it can be pressed.

The page says whether it is open and hears that it asks to close (`onClose`), then that it has left (`onClosed`): a view that has an address changes it only then. It moves on `SPRING_SHEET` and only fades when the visitor asks for less motion. A task of its own, with a button that ends it, is a [bottom sheet](08-bottom-sheet.md); from `md`, a panel or a [dialog](01-dialog.md).
