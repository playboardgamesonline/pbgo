# Navbar

Module: `@pbgo/ui/platform/navbar`

The top of a page: two glass islands over a transparent bar, the brand and the tabs on the left (`NavbarStart`), the account on the right (`NavbarEnd`), and the field of the search between them (`NavbarSearch`). The page shows through the bar and the pointer goes through it.

## Parts of the navbar

| Part | What it is |
| --- | --- |
| `Navbar` | The bar: transparent |
| `NavbarStart` | The left island: the brand, then the tabs |
| `NavbarEnd` | The right island: the account |
| `NavbarLogin` | The login in its place: one white button as tall as the field of the search, a capsule with no container |
| `NavbarSearch` | The [search](04-search-field-and-filters.md), a grey field at the right of the bar, just before the account, which opens its window |
| `NavbarBack` | The way back, in an island of its own at the left of the first one |
| `NavbarIsland`, `NavbarAction` | An island of its own and a round icon button in it: on a phone, the way back at the left of a game's page, the favourite and the menu at its right |
| `NavbarActionMenu` | The menu of a button of an island: the island itself grows into it, from its place and its size, aligned with its end, and goes back the same way (`MorphMenu` of `@pbgo/ui/platform/morph-menu`, which any button can turn into: a game's Play). `trigger` is the `NavbarAction`, the children are `DropdownMenuItem`s |
| `NavbarBrand` | The home's button around the `Logo` |
| `NavbarTabs` | The tabs, next to the brand in the same island |
| `NavbarTab` | One tab, a link. `current` marks the page the visitor is in |
| `NavbarSeparator` | A hairline between two groups of tabs |
| `NavbarMenu` | On a phone, the logo with a chevron: a button that unrolls the bar's links under the first island |
| `NavbarTabBar`, `NavbarTabBarItem` | On a phone (under `md`), a member's tabs as one capsule fixed at the foot of the screen, icons only, the current one in a concentric fill (`current`), which follows a finger that slides along the bar. Give the tab that was pressed as the current one at once, not when its page has answered; it marks `<html data-tab-bar>`, so the page keeps `--spacing-tab-bar` free under it. Behind the flag `web-app-install` |
| `NavbarActionBar` | On a phone (under `md`), what a page has to do first, at the place of the tab bar: buttons side by side, apart from each other, on the page's gutters (a game's page: Play, and the rules in a round button). The first is a `NavbarMainAction`; one after it is a `NavbarAction` with an icon alone in a `NavbarIsland` of its own. It keeps the same room under the page as the tab bar |
| `NavbarMainAction` | The large button of that bar: a capsule as high as an island, which takes the width left, in the primary colour, or `quiet`, on glass, once what it does is under way (a search that counts, an alert that is on). It can open a `BottomSheet` when what it does asks for a choice first (a game's page: how to play) |
| `NavbarMenuItem`, `NavbarMenuSeparator` | One row of that menu (`current` with the bar's fill), and the hairline between two groups of rows |

## On the home, signed out

On the home the logo is `current` and no tab is. `current` puts the bar's fill (`bg-muted`) behind the item, the same for the logo and for a tab; on any other page the logo is as quiet as a tab. Log in is one white button, with no island around it (`NavbarLogin`).

```specimen
navbar-signed-out
```

## On a tab's page, signed in

On the page of a tab, here Games, the tab has the fill and the logo is quiet. The account is an [`Avatar`](../04-surfaces/03-avatar.md) in place of the button; what it opens is the page's business.

```specimen
navbar-signed-in
```

## Moving between the items

The fill behind the current item is one element for the whole bar (`layoutId` of `motion/react`): when the current item changes it glides to the next with `SPRING_TRAVEL` instead of jumping. It can only glide if the bar stays mounted from one page to the next, which is why the hub's layout mounts it once. `Navbar` mounts a `MotionPreference` (less motion, the member's choice or the device's, gets the jump) and a `LayoutGroup` of its own, so two bars on one page do not trade the fill.

```specimen
navbar-moving
```

## The islands

- Each container is a glass island (`border glass shadow-surface`), a capsule (`rounded-full`: a true arc, which the superellipse corners of the platform leave alone). It takes the pointer back from the bar.
- What an island holds is a capsule too (its tabs, the fill behind the current one), so the ends stay concentric and the page does not have to remember it.
- The bar spans the window, not `max-w-page`, so the islands sit on its edges: 24px from them, 32px from `md`, the side margin of the signed-in home, whose card and column the islands line up with.

## Placing the bar

The bar is `fixed` at the top so it stays in view. The page leaves `pt-navbar` under it, or lets the backdrop of its first screen run under the islands. An anchor that lands below it has `scroll-mt-navbar`.

## Tabs and groups

- The tabs leave the first island on a narrow screen, where the account needs the room. Under `md` the logo becomes `NavbarMenu`: a press unrolls a glass island under the first one with the front page and every tab, one row each, in their groups, the current one with the fill. Escape, a press outside or a choice closes it. The page draws `NavbarBrand` with `max-md:hidden` next to it, so each width has one of the two.
- `NavbarIconTab` is a tab drawn as its icon alone, its name in `title` and for a screen reader, the current one writing its name beside the icon on the fill: the bar of a signed-in member (Home, Games, Tables, Tournaments, Career), which has no logo, the Home tab taking its place.
- `NavbarSeparator` splits the tabs for playing from the ones about the site, which leave the bar sooner, where there is no room for them next to the dock of a signed-in visitor.
- The links are plain `<a>` (`@pbgo/ui` is framework-free): a page passes its router's link with `asChild`.
