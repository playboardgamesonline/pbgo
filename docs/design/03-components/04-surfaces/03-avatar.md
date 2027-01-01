# Avatar

Module: `@pbgo/ui/platform/avatar`

A round marker for a player. It shows the picture when there is one (`AvatarImage`) and the initials otherwise (`AvatarFallback`).

## Sizes, badge and count

- Four sizes: `sm`, the default, `lg` and `xl`.
- `AvatarBadge` marks a state, at the bottom right.
- `AvatarCount` puts what waits for the person (messages not read, requests to answer) on the top right corner, as a [`notification`](../01-controls/02-badge.md) badge. It draws nothing for 0.

```specimen
avatar-sizes-badge-and-count
```

## Drawing another one

`AvatarShuffle` (`@pbgo/ui/platform/avatar-shuffle`) is a person's picture with a small round button on its top right corner, two crossed arrows that turn as it draws. A press rolls the pictures past in the circle, which slow down and stop on one drawn at random. Every picture comes up once before one comes back. With less motion the picture changes at once.

- The button has a `label`, and each picture its own, said to a screen reader when the reel stops.
- `onValueChange` is called as the reel starts, so a form sent meanwhile has the picture that was drawn.
- `children` is what shows while there is no picture (the first letters of the name).

```specimen
avatar-shuffle
```
