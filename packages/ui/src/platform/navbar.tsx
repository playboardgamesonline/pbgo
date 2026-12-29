"use client"

import * as React from "react"
import { LayoutGroup, motion, useMotionValue } from "motion/react"
import { MotionPreference } from "../reduced-motion"
import { Slot } from "radix-ui"
import { SPRING_TRAVEL } from "../motion"
import { cn } from "../utils"
import { Button } from "./button"
import { Kbd } from "./kbd"
import { Separator } from "./separator"
import { MorphMenu } from "./morph-menu"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./dropdown-menu"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { ArrowDown01Icon, Search01Icon } from "@hugeicons/core-free-icons"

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
          <div className="flex w-full items-center justify-between gap-2 p-6 max-sm:px-4 md:gap-4 md:px-8 md:has-data-[slot=navbar-search]:grid md:has-data-[slot=navbar-search]:grid-cols-[1fr_minmax(3rem,clamp(9.75rem,15vw,14.5rem))_auto] md:has-data-[slot=navbar-search]:gap-2">{children}</div>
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
// 2.5rem high (`h-10`: the brand, the tabs, buttons of size `lg`, an avatar of `size-10`), framed by 0.5rem, the border included: with one round button in it the island is a true circle.
const islandClassName =
  "pointer-events-auto flex h-14 items-center gap-1 rounded-full border glass p-[calc(--spacing(2)-1px)] shadow-surface"

/** The left container: the brand, then the tabs. */
function NavbarStart({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="navbar-start" className={cn(islandClassName, "min-w-0", className)} {...props} />
}

/** The right container, apart from the first: the avatar of the account. */
function NavbarEnd({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="navbar-end" className={cn(islandClassName, "shrink-0", className)} {...props} />
}

/** The login, at the right of the bar in place of the account: one white button as tall as the field of the search and with its text, a capsule with no container around it. */
function NavbarLogin({ className, ...props }: React.ComponentProps<typeof Button>) {
  return <Button size="xl" className={cn("pointer-events-auto shrink-0 rounded-full border-0 px-5 text-sm", className)} {...props} />
}

/** A glass island: the container of the way back. The hub's right container, once a visitor is signed in, is not one: it is the dock (`SocialDock`), which grows from a bar into a side panel. */
function NavbarIsland({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="navbar-island" className={cn(islandClassName, "shrink-0", className)} {...props} />
}

/**
 * A round button of an island (`NavbarIsland`), an icon as high as the tabs: the way back, the favourite and the menu of a game's page on a phone. White, as it often stands over a picture. Give it an `aria-label`; `asChild` for a link.
 */
function NavbarAction({ className, asChild = false, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button"
  return (
    <Comp
      data-slot="navbar-action"
      type={asChild ? undefined : "button"}
      className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30 aria-expanded:bg-muted", className)}
      {...props}
    />
  )
}

/**
 * The menu of a button of an island (`NavbarAction` in a `NavbarIsland`): the island itself turns into it (`MorphMenu`), its end edge staying where it is, whichever of its buttons was pressed. `trigger` is the button, `className` the width of the menu, and the children its rows (`DropdownMenuItem`).
 */
function NavbarActionMenu({ className, ...props }: Omit<React.ComponentProps<typeof MorphMenu>, "from" | "align">) {
  return <MorphMenu from="[data-slot=navbar-island]" align="end" className={cn("w-64", className)} {...props} />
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
 * The way into the search, at the right of the bar, just before the account: a grey field with a magnifier, what it searches (`children`) and, at its end, the keys that open it in a small frame (`hint`, "⌘K"). It is a button that opens the window of the search
 * (`SearchWindow`), where the field is. The bar gives it a column of its own (`Navbar`): against the last island, whatever the width of that one, and it gives up its width before the islands do, down to its magnifier alone.
 */
function NavbarSearch({ className, hint, children, ...props }: React.ComponentProps<"button"> & { hint?: string }) {
  return (
    <div data-slot="navbar-search" className={cn("@container min-w-0", className)}>
      <button
        type="button"
        className="pointer-events-auto flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-muted px-4 text-sm text-muted-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/30"
        {...props}
      >
        <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-5 shrink-0" aria-hidden="true" />
        <span className="hidden min-w-0 flex-1 truncate text-start @min-[7.5rem]:block">{children}</span>
        {hint && (
          <Kbd aria-hidden="true" className="-me-1 hidden @min-[11.5rem]:inline-flex">
            {hint}
          </Kbd>
        )}
      </button>
    </div>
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

/** What the bar of a member's tabs tells its tabs while a finger slides along it: the tab under the finger, which is lit. No tab shows the fill then: the lens under the finger is it. Null when nothing slides. */
/** The bars that are at the foot of a phone's screen: one may come before the last one has left. */
let footBars = 0
/** While a bar at the foot of the screen is mounted, `<html data-tab-bar>` says so, and the page keeps its room (`--spacing-tab-bar`). */
function useFootRoom() {
  React.useEffect(() => {
    const root = document.documentElement
    footBars += 1
    root.dataset.tabBar = ""
    return () => {
      footBars -= 1
      if (footBars === 0) delete root.dataset.tabBar
    }
  }, [])
}

/**
 * What a page has to do first, at the foot of a phone's screen (under `md`), in place of the tabs (`NavbarTabBar`): buttons side by side, apart from each other, on the page's gutters. The first is the page's (`NavbarMainAction`), which takes the width; one after it is a round button of an island of its own (a `NavbarAction` in a `NavbarIsland`). The page keeps
 * its room under it as for the tabs.
 */
function NavbarActionBar({ className, children, ...props }: React.ComponentProps<"div">) {
  useFootRoom()
  return (
    <div data-slot="navbar-action-bar" className={cn("pointer-events-none fixed inset-x-0 bottom-[calc(1.75rem+env(safe-area-inset-bottom))] z-30 px-gutter md:hidden", className)} {...props}>
      <div className="mx-auto flex max-w-96 items-center gap-2">{children}</div>
    </div>
  )
}

/** The large button of a `NavbarActionBar`, a capsule as high as an island, in the primary colour; `quiet`, on the glass of an island, once what it does is under way (a search that counts, an alert that is on). */
function NavbarMainAction({ className, quiet = false, ...props }: React.ComponentProps<"button"> & { quiet?: boolean }) {
  return (
    <button
      type="button"
      data-slot="navbar-main-action"
      className={cn(
        "pointer-events-auto flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-full border px-5 text-base shadow-surface outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/30",
        quiet ? "glass text-foreground" : "border-transparent bg-primary text-primary-foreground hover:bg-primary/90",
        className
      )}
      {...props}
    />
  )
}

const TabBarDrag = React.createContext<number | null>(null)
/** The place of a tab in the bar, from the left. */
const TabBarIndex = React.createContext(-1)

/** How far a finger moves along the bar before a press becomes a slide, in pixels. */
const SLIDE_FROM = 6

/**
 * The bar of a member's tabs on a phone, at the foot of the screen (under `md`): one glass island as wide as its tabs, centred, a capsule 3.75rem high, 1.75rem over the bottom of the page and above the home
 * indicator (`env(safe-area-inset-bottom)`), with the tabs side by side (`NavbarTabBarItem`). It has its own fill, which glides from one tab to the next like the bar's (`LayoutGroup`). It answers a finger as the bar
 * of a native app does: a tab shrinks a little under a press, and a finger that slides along the bar carries the fill with it, live (a lens under the finger, the tab under it lit), and lets it go on the tab it is
 * over, which opens, the fill settling onto it with the spring of the bar. The fill is on the tab that is `current`, so the page gives a tab that was pressed as the current one at once, before what it leads to
 * has answered (the hub's `MemberTabs`). While it is mounted the document says so (`data-tab-bar` on `<html>`), and the page leaves the room it takes at its foot (`platform.css`:
 * the body's padding, `--tab-bar-room`), so that a page that scrolls ends above it. From `md` it is not drawn: the tabs are the navbar's.
 */
function NavbarTabBar({ className, children, ...props }: React.ComponentProps<"nav">) {
  const group = React.useId()
  const bar = React.useRef<HTMLElement>(null)
  const press = React.useRef<{ x: number; id: number; sliding: boolean } | null>(null)
  const swallow = React.useRef(false)
  // Where the lens stands is a motion value, so that it follows the finger without a render of the bar; the bar is drawn again when the tab under it changes
  const lens = useMotionValue(0)
  const [target, setTarget] = React.useState<number | null>(null)
  const sliding = target !== null
  useFootRoom()

  const tabs = () => Array.from(bar.current?.querySelectorAll<HTMLElement>("[data-slot=navbar-tab-bar-item]") ?? [])
  // The tab under a finger, or the nearest one when it is past the ends
  const tabAt = (clientX: number) => {
    const all = tabs()
    let best = 0
    let distance = Infinity
    all.forEach((tab, index) => {
      const box = tab.getBoundingClientRect()
      const away = clientX < box.left ? box.left - clientX : clientX > box.right ? clientX - box.right : 0
      if (away < distance) {
        distance = away
        best = index
      }
    })
    return best
  }
  // Where the lens stands, its left edge from the bar's, under the finger and never past the first or the last tab
  const lensAt = (clientX: number) => {
    const all = tabs()
    const first = all[0]
    const last = all[all.length - 1]
    if (!bar.current || !first || !last) return 0
    const origin = bar.current.getBoundingClientRect().left
    const width = first.offsetWidth
    return Math.min(Math.max(clientX - origin - width / 2, first.offsetLeft), last.offsetLeft)
  }

  return (
    <MotionPreference>
      <LayoutGroup id={group}>
        <TabBarDrag.Provider value={target}>
          <nav
            ref={bar}
            data-slot="navbar-tab-bar"
            data-sliding={sliding ? "" : undefined}
            className={cn(
              "fixed inset-x-0 bottom-[calc(1.75rem+env(safe-area-inset-bottom))] z-30 mx-auto isolate flex h-15 w-fit touch-none items-center gap-1 rounded-full border glass p-1.5 shadow-surface select-none md:hidden",
              className
            )}
            onPointerDown={(event) => {
              if (event.pointerType === "mouse" && event.button !== 0) return
              press.current = { x: event.clientX, id: event.pointerId, sliding: false }
            }}
            onPointerMove={(event) => {
              const current = press.current
              if (!current || current.id !== event.pointerId) return
              if (!current.sliding) {
                if (Math.abs(event.clientX - current.x) < SLIDE_FROM) return
                current.sliding = true
                bar.current?.setPointerCapture(event.pointerId)
              }
              lens.set(lensAt(event.clientX))
              setTarget(tabAt(event.clientX))
            }}
            onPointerUp={(event) => {
              const current = press.current
              press.current = null
              if (!current?.sliding) return
              const index = tabAt(event.clientX)
              setTarget(null)
              // The tab the finger left the fill on opens; the click the browser may send after the slide is not a second press
              swallow.current = true
              window.setTimeout(() => (swallow.current = false), 80)
              tabs()[index]?.click()
            }}
            onPointerCancel={() => {
              press.current = null
              setTarget(null)
            }}
            onClickCapture={(event) => {
              if (swallow.current && event.isTrusted) {
                event.preventDefault()
                event.stopPropagation()
              }
            }}
            {...props}
          >
            {React.Children.map(children, (child, index) => (
              <TabBarIndex.Provider value={index}>{child}</TabBarIndex.Provider>
            ))}
            {/* The lens under a sliding finger: the fill itself, which follows the finger at once and, let go, settles on its tab with the spring */}
            {sliding && (
              <motion.span
                layoutId="navbar-current"
                aria-hidden="true"
                data-slot="navbar-current"
                className="absolute top-1.5 left-0 -z-10 h-12 w-16 scale-105 rounded-full bg-muted"
                style={{ x: lens }}
                transition={{ duration: 0 }}
              />
            )}
          </nav>
        </TabBarDrag.Provider>
      </LayoutGroup>
    </MotionPreference>
  )
}

/**
 * One tab of `NavbarTabBar`: its icon alone (its name for a screen reader and under the pointer, `title`), on a capsule 3rem high and 4rem wide, the tabs close together, the current one with the fill, which is 6px from the edge of the bar for the first
 * and the last tab, so that its arc runs parallel to the bar's. It shrinks a little under a press, and while a finger slides along the bar the tab under it is lit and the fill is the bar's lens. A link, or its own link through `asChild` (the framework's, with no children of its own).
 */
function NavbarTabBarItem({ className, asChild = false, current = false, icon, label, children, ...props }: React.ComponentProps<"a"> & { asChild?: boolean; current?: boolean; icon: IconSvgElement; label: string }) {
  const Comp = asChild ? Slot.Root : "a"
  const target = React.useContext(TabBarDrag)
  const index = React.useContext(TabBarIndex)
  const lit = target !== null ? target === index : current
  return (
    <Comp
      data-slot="navbar-tab-bar-item"
      aria-current={current ? "page" : undefined}
      aria-label={label}
      title={label}
      draggable={false}
      data-lit={lit ? "" : undefined}
      className={cn(
        "relative isolate grid h-12 w-16 place-items-center rounded-full text-muted-foreground outline-none transition-[color,scale] duration-fast focus-visible:ring-3 focus-visible:ring-ring/30 active:scale-92 data-lit:text-foreground [-webkit-touch-callout:none]",
        className
      )}
      {...props}
    >
      <Slot.Slottable>{children}</Slot.Slottable>
      <HugeiconsIcon icon={icon} strokeWidth={2} aria-hidden="true" className="size-5.5" />
      {lit && target === null && <CurrentFill />}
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

export { Navbar, NavbarStart, NavbarEnd, NavbarLogin, NavbarBack, NavbarBrand, NavbarTabs, NavbarSearch, NavbarSeparator, NavbarTab, NavbarIconTab, NavbarMenu, NavbarMenuItem, NavbarMenuSeparator, NavbarTabBar, NavbarTabBarItem, NavbarAction, NavbarActionMenu, NavbarActionBar, NavbarMainAction, NavbarIsland }
