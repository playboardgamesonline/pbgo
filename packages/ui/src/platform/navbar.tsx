"use client"

import * as React from "react"
import { LayoutGroup, motion } from "motion/react"
import { MotionPreference } from "../reduced-motion"
import { Slot } from "radix-ui"
import { SPRING_TRAVEL } from "../motion"
import { cn } from "../utils"
import { Separator } from "./separator"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./dropdown-menu"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { ArrowDown01Icon } from "@hugeicons/core-free-icons"

// The top of a platform page, in two containers kept apart, the way the product reads: the brand and the tabs on the left (`NavbarStart`),
// the account on the right (`NavbarEnd`). Each container is a glass island, a capsule (a border, a blur, a light shadow: `rounded-full`), and
// what it holds is a capsule too (`rounded-full`: the tabs, the brand, the buttons, the fill behind the current item), so the ends stay concentric.
// The bar between the islands is transparent: it lets the page and the pointer through, so the backdrop of the page shows behind both and the
// content of the page scrolls past the gap. The bar spans the window, not the width of the page: the islands sit on its edges, 1.5rem in
// from the top and from each side (the `p-6` of the bar, and the same 1.5rem is left under them: with their own 3.5rem that is the 6.5rem of
// `h-navbar`). The page pins the bar (`fixed inset-x-0 top-0 z-40`) and either leaves `pt-navbar` under it or lets its backdrop run under it.
//
// The current item, the logo or a tab, has a fill behind it, and that fill is one element for the whole bar (`layoutId`): when the current
// item changes, it glides to the next one with a spring (`SPRING_TRAVEL`, `@pbgo/ui/motion`) instead of jumping. It only glides if the bar stays
// mounted from one page to the next, which is why the hub mounts it once, in its layout. A visitor who asks for less motion gets the jump.

function Navbar({ className, children, ...props }: React.ComponentProps<"header">) {
  // Each bar scopes its own fill, so that two bars on one page (the specimens of the design docs) do not trade it
  const group = React.useId()
  return (
    <MotionPreference>
      <LayoutGroup id={group}>
        <header data-slot="navbar" className={cn("pointer-events-none h-navbar", className)} {...props}>
          <div className="flex w-full items-center justify-between gap-4 p-6 md:px-8">{children}</div>
        </header>
      </LayoutGroup>
    </MotionPreference>
  )
}

/** The fill behind the current item: it sits inside that item, under its content, and glides from one item to the next. */
function CurrentFill() {
  return (
    <motion.span
      layoutId="navbar-current"
      aria-hidden="true"
      data-slot="navbar-current"
      className="absolute inset-0 -z-10 rounded-full bg-muted"
      transition={SPRING_TRAVEL}
    />
  )
}

// One container of the bar: a glass island, a capsule 3.5rem high, that takes the pointer back from the transparent bar. What it holds is
// 2.5rem high (`h-10`: the brand, the tabs, buttons of size `lg`, an avatar of `size-10`), which `p-2` frames.
const islandClassName =
  "pointer-events-auto flex h-14 items-center gap-1 rounded-full border glass p-2 shadow-surface"

/** The left container: the brand, then the tabs. */
function NavbarStart({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="navbar-start" className={cn(islandClassName, "min-w-0", className)} {...props} />
}

/**
 * The right container, apart from the first: the avatar of the account, or the sign-in and sign-up buttons. The buttons are capsules here
 * (`rounded-full`), like the tabs of the first island (elsewhere a button is `rounded-xl`), so the page does not have to remember it.
 */
function NavbarEnd({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="navbar-end" className={cn(islandClassName, "shrink-0 [&_[data-slot=button]]:rounded-full", className)} {...props} />
}

/** A glass island: the container of the way back. The hub's right container, once a visitor is signed in, is not one: it is the dock (`SocialDock`), which grows from a bar into a side panel. */
function NavbarIsland({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="navbar-island" className={cn(islandClassName, "shrink-0", className)} {...props} />
}

/**
 * The way back, in an island of its own at the left of the first one, on a page that belongs to a list (a game's page, to the games): an arrow in a square button as high as the tabs, as quiet as a tab and with the same fill under the pointer. Give the link an `aria-label`;
 * `className` is the island's. The island takes its place in the row (the first one moves right by its width and the gap), so the page that has one puts both in a group (`flex items-center gap-2`) at the left of the bar, and leaves the island out where the bar is too narrow for it.
 */
function NavbarBack({ className, asChild = false, children, ...props }: React.ComponentProps<"a"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "a"
  return (
    <NavbarIsland className={className}>
      <Comp
        data-slot="navbar-back"
        className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
        {...props}
      >
        {children}
      </Comp>
    </NavbarIsland>
  )
}

/**
 * The front page: a square button, usually around a `Logo` of `h-6`, the size of the tabs' text (give the link an `aria-label`). It is the home's
 * button, so `current` marks the front page itself, the way a tab marks its page: the fill of the bar is behind it (it was the tile turning white
 * once; the bar has one way to say where you are). On any other page it is as quiet as a tab.
 */
function NavbarBrand({
  className,
  asChild = false,
  current = false,
  children,
  ...props
}: React.ComponentProps<"a"> & { asChild?: boolean; current?: boolean }) {
  const Comp = asChild ? Slot.Root : "a"
  return (
    <Comp
      data-slot="navbar-brand"
      aria-current={current ? "true" : undefined}
      className={cn(
        "relative isolate flex size-10 shrink-0 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30",
        className
      )}
      {...props}
    >
      <Slot.Slottable>{children}</Slot.Slottable>
      {current && <CurrentFill />}
    </Comp>
  )
}

/** The tabs, next to the brand in the same container. They leave it on a phone, where the account needs the room. */
function NavbarTabs({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      data-slot="navbar-tabs"
      className={cn("hidden items-center gap-1 md:flex", className)}
      {...props}
    />
  )
}

/**
 * A hairline between two groups of tabs, in the same container: as high as the tabs' text and no more (`h-5`), in the colour of every border. It is for the eye alone (the tabs are
 * the same list for a screen reader), so it is `decorative`; the bar's `gap-1` is the room on each side of it.
 */
function NavbarSeparator({ className, ...props }: Omit<React.ComponentProps<typeof Separator>, "orientation" | "decorative">) {
  return <Separator data-slot="navbar-separator" orientation="vertical" className={cn("data-vertical:h-5 data-vertical:self-center", className)} {...props} />
}

const tabClassName = "inline-flex h-10 items-center whitespace-nowrap rounded-full px-4 text-sm"

/**
 * One tab: a link, or its own link through `asChild` (the framework's). `current` marks the page the visitor is in.
 */
function NavbarTab({
  className,
  asChild = false,
  current = false,
  children,
  ...props
}: React.ComponentProps<"a"> & { asChild?: boolean; current?: boolean }) {
  const Comp = asChild ? Slot.Root : "a"
  return (
    <Comp
      data-slot="navbar-tab"
      aria-current={current ? "true" : undefined}
      className={cn(
        tabClassName,
        "relative isolate text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 aria-[current]:text-foreground",
        className
      )}
      {...props}
    >
      <Slot.Slottable>{children}</Slot.Slottable>
      {current && <CurrentFill />}
    </Comp>
  )
}

/**
 * A tab that is an icon: the icon alone, in a round button as high as a tab, and, on the page it leads to (`current`), the icon and its `label` side by side on the bar's fill, the way the current tab is written out. Its `label` is its name for a screen reader and
 * the pointer (`title`) whatever it shows. A link, or its own link through `asChild` (the framework's, with no children of its own): the tab draws the icon and the label in it.
 */
function NavbarIconTab({
  className,
  asChild = false,
  current = false,
  icon,
  label,
  children,
  ...props
}: React.ComponentProps<"a"> & { asChild?: boolean; current?: boolean; icon: IconSvgElement; label: string }) {
  const Comp = asChild ? Slot.Root : "a"
  return (
    <Comp
      data-slot="navbar-tab"
      aria-current={current ? "true" : undefined}
      title={label}
      className={cn(
        tabClassName,
        "relative isolate text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 aria-[current]:text-foreground",
        current ? "gap-2" : "w-10 justify-center px-0",
        className
      )}
      {...props}
    >
      <Slot.Slottable>{children}</Slot.Slottable>
      <HugeiconsIcon icon={icon} strokeWidth={2} aria-hidden="true" className="size-5 shrink-0" />
      <span className={current ? undefined : "sr-only"}>{label}</span>
      {current && <CurrentFill />}
    </Comp>
  )
}

/**
 * The bar of a member's tabs on a phone, at the foot of the screen (under `md`): one glass island as wide as its tabs, centred, a capsule 3.75rem high, 1.75rem over the bottom of the page and above the home
 * indicator (`env(safe-area-inset-bottom)`), with the tabs side by side (`NavbarTabBarItem`). It has its own fill, which glides from one tab to the next like the bar's (`LayoutGroup`). While it is mounted the
 * document says so (`data-tab-bar` on `<html>`), and the page leaves the room it takes at its foot (`platform.css`: the body's padding, `--tab-bar-room`), so that a page that scrolls ends above it. From `md` it is not drawn:
 * the tabs are the navbar's.
 */
function NavbarTabBar({ className, children, ...props }: React.ComponentProps<"nav">) {
  const group = React.useId()
  React.useEffect(() => {
    const root = document.documentElement
    root.dataset.tabBar = ""
    return () => {
      delete root.dataset.tabBar
    }
  }, [])
  return (
    <MotionPreference>
      <LayoutGroup id={group}>
        <nav
          data-slot="navbar-tab-bar"
          className={cn("fixed inset-x-0 bottom-[calc(1.75rem+env(safe-area-inset-bottom))] z-30 mx-auto flex h-15 w-fit items-center gap-0.5 rounded-full border glass p-1.5 shadow-surface md:hidden", className)}
          {...props}
        >
          {children}
        </nav>
      </LayoutGroup>
    </MotionPreference>
  )
}

/**
 * One tab of `NavbarTabBar`: its icon alone (its name for a screen reader and under the pointer, `title`), on a capsule 3rem high and 3.25rem wide, the tabs close together, the current one with the fill, which is 6px from the edge of the bar for the first
 * and the last tab, so that its arc runs parallel to the bar's. A link, or its own link through `asChild` (the framework's, with no children of its own).
 */
function NavbarTabBarItem({ className, asChild = false, current = false, icon, label, children, ...props }: React.ComponentProps<"a"> & { asChild?: boolean; current?: boolean; icon: IconSvgElement; label: string }) {
  const Comp = asChild ? Slot.Root : "a"
  return (
    <Comp
      data-slot="navbar-tab-bar-item"
      aria-current={current ? "page" : undefined}
      aria-label={label}
      title={label}
      className={cn(
        "relative isolate grid h-12 w-13 place-items-center rounded-full text-muted-foreground outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/30 aria-[current]:text-foreground",
        className
      )}
      {...props}
    >
      <Slot.Slottable>{children}</Slot.Slottable>
      <HugeiconsIcon icon={icon} strokeWidth={2} aria-hidden="true" className="size-5.5" />
      {current && <CurrentFill />}
    </Comp>
  )
}

/**
 * The brand on a phone, where the tabs have left the bar (`NavbarTabs`): the logo with a small chevron, a button that unrolls the bar's links under the first island, in a glass island of
 * the same look, one row each (`NavbarMenuItem`), the current one with the bar's fill. Give `label` (the button's name for a screen reader) and the logo as `children`. It is drawn under `md`
 * alone: from `md` the page draws the `NavbarBrand` link and the tabs in its place, so a page puts both in the first island. Escape, a press outside and a choice close it (Radix's menu).
 */
function NavbarMenu({ label, items, className, children }: { label: string; items: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        data-slot="navbar-menu"
        aria-label={label}
        className={cn(
          "group/navbar-menu flex h-10 shrink-0 items-center gap-2.5 rounded-full pr-2.5 pl-3 text-foreground outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30 data-[state=open]:bg-muted md:hidden",
          className
        )}
      >
        {children}
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          strokeWidth={2}
          aria-hidden="true"
          className="size-4 text-muted-foreground transition-transform duration-fast group-data-[state=open]/navbar-menu:rotate-180"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={16}
        alignOffset={-9}
        className="w-60 rounded-2xl border shadow-surface ring-0 data-open:zoom-in-100 data-closed:zoom-out-100 data-[side=bottom]:slide-in-from-top-4 [&_[data-slot=dropdown-menu-scroll]]:p-2"
      >
        {items}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** One row of the menu the brand unrolls on a phone: a link, or its own link through `asChild`, as high as a tab. `current` marks the page the visitor is in with the bar's fill. */
function NavbarMenuItem({ className, current = false, ...props }: React.ComponentProps<typeof DropdownMenuItem> & { current?: boolean }) {
  return (
    <DropdownMenuItem
      data-slot="navbar-menu-item"
      aria-current={current ? "page" : undefined}
      className={cn(
        "h-10 rounded-lg px-3 text-sm text-muted-foreground focus:bg-muted/50 focus:text-foreground aria-[current]:bg-muted aria-[current]:text-foreground",
        className
      )}
      {...props}
    />
  )
}

/** A hairline between two groups of rows of that menu, the way `NavbarSeparator` splits the tabs. */
function NavbarMenuSeparator({ className, ...props }: React.ComponentProps<typeof DropdownMenuSeparator>) {
  return <DropdownMenuSeparator data-slot="navbar-menu-separator" className={cn("-mx-2 my-2", className)} {...props} />
}

export { Navbar, NavbarStart, NavbarEnd, NavbarBack, NavbarBrand, NavbarTabs, NavbarSeparator, NavbarTab, NavbarIconTab, NavbarMenu, NavbarMenuItem, NavbarMenuSeparator, NavbarTabBar, NavbarTabBarItem }
