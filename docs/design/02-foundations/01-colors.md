# Colors

Every colour of a platform screen is one of these tokens. The names are shared with the game layer ([Layers and boundary](../01-guidelines/02-layers-and-boundary.md)), so a component never needs to know which layer it is in.

The palette has these colours and no other:

- the neutral ramp, Tailwind's `neutral` scale with no tint, of which every grey is a step;
- `--destructive` and `--success`, the signal colours: a loss or an error, and a win, worn as a dark tint with the colour itself for the text;
- `--verified`, the blue check of what is confirmed: a service linked to the account;
- `--presence-online|playing|inactive|dnd`, worn by a friend's presence dot only;
- `--brand-twitch`, `--brand-discord` and `--brand-steam`, worn by their sign-in button, and, for Twitch and Discord, by their mark where it stands by itself in a list (`BrandMark`: Google keeps its four colours, and Steam's mark is the colour of the text, since its near-black cannot be seen on a dark card);
- `--mood-1` to `--mood-5`, red to green, worn by the five faces of the satisfaction survey only;
- `--piece-red|gold|navy|ivory|ink`, the colours of what is played with: the pieces of the live scenes of these docs, and the gold of the ranked badge and of a warning in the gamemaster;
- `--series-1` to `--series-5` (blue, gold, teal, violet, pink), the parts of a whole in a chart that tells them apart by their hue, a donut of the gamemaster: taken in this order, which keeps two neighbours apart for a colour-blind reader too, and past the fifth part they come again, darker, never a sixth hue: the name and the picture beside a part tell it. A bar or a curve of one measure stays neutral;
- `--favorite-top|bottom` (the pink of its card, from the top to the foot) and `--favorite-heart`, worn by the mark of a favourite game only (`FavoriteMarkIcon`);
- `--crest-<tier>-top|bottom` (Legend's `--crest-legend-1` to `-5`, from its top left to its foot) and `--crest-star-light|shade`, worn by the rank crests only (`rank-crests.tsx`); `@pbgo/ui/crest-colours` holds the same values for a game's screen, which does not load this stylesheet, and a test keeps the two equal.

## Surfaces and actions

`card-foreground`, `popover-foreground`, `secondary-foreground` and `accent-foreground` equal `foreground`; `primary-foreground` equals `background`. The pairs exist so a game skin can change one side of a pair without the other.

```specimen
colors-semantic
```

## Secondary text, lines and focus

Borders and field outlines are translucent white, so they follow whatever surface they sit on.

```specimen
colors-lines
```

## The neutral ramp

How the tokens above are built. A component never uses `bg-neutral-*` (a test rejects it): it uses the token, so a game skin can change what the token means.

The ramp has no tint of its own and is a little darker than Tailwind's in its darkest steps, so that the page is a true black. `theme.test.ts` keeps it that way, and `PLATFORM_THEME_COLOR` (`@pbgo/ui/theme`) copies the page's black for the browser.

A game's page is the exception: it sets `--tint` (how much, 0 to 1) and `--tint-hue` on the root, and the four darkest steps lean to the hue of the game's background, so that the page goes on from its art. The hue is a hint: the page stays a deep black, a little darker than the platform's as it takes the hue, so the contrasts of the text only grow. No other page sets them.

```specimen
colors-neutral-ramp
```

## The one grey

The platform has one grey for every container: `--card`, which `--popover` equals. It is not the black of the page (`--background`). A step lighter, `--card-bar`, is for what is read before the rest: a panel raised beside a list. What floats over the page keeps most of this grey and blurs what is behind it: see [Glass](06-glass.md).
