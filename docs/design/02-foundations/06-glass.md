# Glass

A container that floats over the page (a navbar island, the dock, a panel, a bar, a menu, a chat) is `glass`, a utility of `platform.css`: the grey of a card, partly translucent (`--glass-opacity`), over a blur (`--glass-blur`) that saturates what it blurs (`--glass-saturate`). The three settings are on `.platform` and the same for every container: no component picks a blur of its own. To change the glass of every container, change these variables or the `--card` mix, nowhere else.

Over a picture that is worth seeing through the container, `glass-clear` is the same glass in the black of the page, with more of the picture showing (`--glass-clear-opacity`): the card of the sign-in pages is one. It is solid too when the visitor asks for less transparency.

The glass follows the member's Reduce transparency choice (their settings, Appearance: always, never, or their device's): its opacity goes to full and its blur to none, so every container is a solid grey and no component checks. Nothing else sets these two settings.

## The settings, live

Move the settings on real components: an island of the navbar, a panel.

```specimen
glass-lab
```

## The cutout

What is cut out of a picture inside a container (the ring round a status dot: `AvatarBadge`, `AvatarCount`, `PresenceDot`) must be the colour of what the picture is on: not `background` but `--cutout` (`ring-(color:--cutout)`, `bg-(color:--cutout)`), which `glass` sets to the container's grey.
