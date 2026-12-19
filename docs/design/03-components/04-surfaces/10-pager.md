# Pager

Module: `@pbgo/ui/platform/pager`

A list that scrolls sideways one page at a time, with a dot under it for each page. It is as tall as the page in view, so its dots stand just under what that page holds, and it never grows past the height it is given (`min-h-0`): what a page holds over that is cut, so the caller decides how much a page holds from that height.

```specimen
pager-pages-and-dots
```

- A page is as wide as the pager and snaps to its start. It scrolls with the pointer, a trackpad, a swipe or the keyboard: the pager takes the focus and the arrow keys move it. No scrollbar is drawn.
- A press on a dot goes to its page, and jumps when less motion is asked for. The current dot is the page in view, and `onPageChange` tells the caller when it changes (a heading that names the page in view, the right column of the signed-in home).
- The dots are there from two pages on, and their row keeps its height with one, so that what is above does not move when pages come or go.
