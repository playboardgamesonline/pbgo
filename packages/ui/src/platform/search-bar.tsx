import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Cancel01Icon, MinusSignIcon, PlusSignIcon, Search01Icon } from "@hugeicons/core-free-icons"
import { cn } from "../utils"

import { Badge } from "./badge"
import { Button } from "./button"

// The big search bar of a page: one glass bar (85% of its own grey, `--card-bar`, a step lighter than the other containers, a little more transparent than the glass of the navbar, which keeps 92%), rounded by the step of a bar of 4rem (`rounded-3xl`) and not a pill, with the magnifier at its start (a plain icon that is the button that sends the search), the text, a
// button that clears it once there is one and, at its end, what a page puts there: the category of the games, a button that opens a panel
// (`SearchBarSegment`). The other filters are not in the bar: they stand bare under it, centred on a line of their own (`SearchBarFilters`), each in
// a place of its own with no background, no outline and no shadow (`SearchBarGroup`, with its `SearchBarIcon` and, where a filter has a value to
// read, a `SearchBarValue`): a stepper for a number (`SearchBarStepper`: less, the number and its icon, more), a slider (`Slider`) or a bar that fills
// (`Meter`) in a group of your own, or a button that opens a menu (a `SearchBarSegment` that is `boxed`). It only draws the bar and the row. The
// page owns the text, the picks and what they find. A filter shows what it is set to, so what is picked is read from the control itself, and
// nothing is filled in to say it.

type SearchBarProps = Omit<React.ComponentProps<"form">, "action"> & {
  /**
   * `bar`, one line of 4rem: the field, then what the page puts at its end. `box`, the search of the public home and of `/games`: a taller glass box with the field on its first line and,
   * on its second (`SearchBarFooter`), the filters as pills with their icons, and at its right, across both lines, the big button that sends the search (`send`, a `SearchBarAction`; under 42rem
   * of room, a phone, under the filters, across the box).
   */
  layout?: "bar" | "box"
  /** In a `box`: what stands at its right across its whole height, the button that sends the search (`SearchBarAction`). */
  send?: React.ReactNode
  /** What hangs under the bar, over the page, outside its glass: the suggestions of the field (`SearchBarSuggestions`). */
  after?: React.ReactNode
}

function SearchBar({ className, layout = "bar", after, send, children, ...props }: SearchBarProps) {
  return (
    <div data-slot="search-bar-container" className="@container relative w-full">
      <form
        data-slot="search-bar"
        data-layout={layout}
        role="search"
        className={cn(
          "group/search-bar flex w-full border glass [--card:var(--card-bar)] [--glass-opacity:85%] shadow-float",
          // A box says its corner and its padding once (`nest-3xl/2`), so that the button at its right takes the corner that fits inside it (`rounded-nested`)
          // a box under 42rem of room (a phone) has its button under the filters, across its width
          layout === "bar" ? "h-16 items-center gap-2 rounded-3xl p-2 pl-3" : "flex-col items-stretch gap-2 nest-3xl/2 @2xl:flex-row",
          className
        )}
        {...props}
      >
        {layout === "box" ? (
          <>
            <div data-slot="search-bar-main" className="flex min-w-0 flex-1 flex-col gap-1">
              {children}
            </div>
            {send}
          </>
        ) : (
          children
        )}
      </form>
      {after}
    </div>
  )
}

/**
 * The second line of a `box` search bar: the filters, the category first, in a `SearchBarFilters` that is `inline`, each a pill with its icon. They go on another line when the room runs out.
 */
function SearchBarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="search-bar-footer" className={cn("flex min-w-0 flex-wrap items-center gap-2 px-1 pb-1", className)} {...props} />
}

/**
 * The button that sends the search of a `box` (its `send`): the primary button, as tall as the box's two lines, at its right, its corner the box's less its padding (`rounded-nested`), with
 * the magnifier and "Search". Under 42rem of room (a phone) it is a 48px line under the filters, across the box.
 */
function SearchBarAction({ className, children = "Search", ...props }: Omit<React.ComponentProps<typeof Button>, "variant" | "size" | "type" | "asChild">) {
  return (
    <Button data-slot="search-bar-action" type="submit" size="xl" className={cn("h-12 shrink-0 self-stretch rounded-nested px-6 text-base @2xl:h-auto [&_svg:not([class*='size-'])]:size-5", className)} {...props}>
      <HugeiconsIcon icon={Search01Icon} strokeWidth={2} aria-hidden="true" />
      {children}
    </Button>
  )
}

/** What the text is made of: the magnifier that sends it, the input and, once there is a text, its clear button. The input takes the room the others leave. */
function SearchBarField({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="search-bar-field" className={cn("flex h-12 min-w-0 flex-1 items-center gap-2 group-data-[layout=box]/search-bar:flex-none group-data-[layout=box]/search-bar:px-1", className)} {...props} />
}

/**
 * The input, small and dim like a placeholder: what is typed has the colour of the placeholder (`text-muted-foreground`). `text-base` on a touch
 * screen, since a smaller text makes iOS zoom the page in on focus, and `text-sm` where the pointer is fine. The placeholder is another matter (the
 * zoom looks at the input's own size): it is `text-sm`, and `text-xs` under 24rem of room, so a long one such as the home's "Search games, tables &
 * tournaments..." fits a phone. The bar draws no ring or border around itself when the field has the focus: the caret says where the text goes.
 */
function SearchBarInput({
  className,
  type = "search",
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="search-bar-input"
      type={type}
      className={cn(
        "h-full min-w-0 flex-1 bg-transparent text-base text-muted-foreground outline-none placeholder:text-sm placeholder:text-muted-foreground pointer-fine:text-sm @max-sm:placeholder:text-xs [&::-webkit-search-cancel-button]:appearance-none",
        className
      )}
      {...props}
    />
  )
}

type SearchBarButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "variant" | "size" | "type" | "asChild" | "children"
> & { "aria-label": string }

/** Empties the field: the page shows it only once there is a text, and puts the focus back in the field. */
function SearchBarClear({ className, ...props }: SearchBarButtonProps) {
  return (
    <Button
      data-slot="search-bar-clear"
      type="button"
      variant="ghost"
      size="icon-sm"
      className={cn("text-muted-foreground", className)}
      {...props}
    >
      <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
    </Button>
  )
}

/**
 * Sends the search: the magnifier, a plain icon that is a button, at the start of the field. A visitor who presses Enter in the field sends it too.
 */
function SearchBarSubmit({ className, ...props }: SearchBarButtonProps) {
  return (
    <Button
      data-slot="search-bar-submit"
      type="submit"
      variant="ghost"
      size="icon-sm"
      className={cn("shrink-0 text-muted-foreground [&_svg:not([class*='size-'])]:size-5", className)}
      {...props}
    >
      <HugeiconsIcon icon={Search01Icon} strokeWidth={2} />
    </Button>
  )
}

type SearchBarSegmentProps = Omit<React.ComponentProps<"button">, "children" | "type"> & {
  icon: React.ComponentProps<typeof HugeiconsIcon>["icon"]
  /** What the segment filters by: "Category". It is not drawn, the icon says what it is: it is what a screen reader hears before the value. */
  label: string
  /** What is picked: "Cards +1". */
  value: string
  /** Nothing is picked: the value is dimmed ("Any category"). */
  idle?: boolean
  /** Under the bar (`SearchBarFilters`), bare like the other filters there, and not at the end of the bar. */
  boxed?: boolean
  /**
   * What is picked, when it is a few things that each have a name and an icon (the categories): the segment then draws them in place of its own icon and
   * `value`, up to three, each with its icon and, from 28rem of room, its name (under that the icons say it alone; and a third one waits for 48rem, where three names fit), then
   * how many more there are, "+2": each pick is a tag on a grey of its own, a little apart from the next one; the segment behind them has no fill. `value` stays what a screen reader hears.
   */
  picks?: readonly SearchBarPick[]
}

type SearchBarPick = {
  /** What it is called: drawn from 28rem of room, and what a pointer shows over its icon. */
  label: string
  icon: React.ComponentProps<typeof HugeiconsIcon>["icon"]
}

/**
 * A filter that opens something: an icon and what is picked, in a button. It opens nothing itself: the page wraps it in a `PopoverTrigger asChild` or
 * a `DropdownMenuTrigger asChild`, which gives it `aria-expanded` and the open state this paints. At the end of the bar it is a button without a
 * frame, 48px high and rounded one step less than the bar (`rounded-xl`: the bar's 26px less its 8px of padding), at most three fifths of its width; the value of a segment with nothing picked is left out under 28rem of room, so the field keeps its room on a phone and the icon
 * stands for it. With `picks` it draws what is picked instead, up to three with their icons, then "+N". `boxed`, under the bar, it is bare like the other filters there, 56px high with no frame, and it goes gray, like the one at the end of
 * the bar, under the pointer and while its menu is open.
 */
function SearchBarSegment({ className, icon, label, value, idle = false, boxed = false, picks = [], ...props }: SearchBarSegmentProps) {
  // Up to three picks are drawn (the third from 48rem of room), and the rest is a count, which is not the same under 48rem as over it
  const countNarrow = Math.max(0, picks.length - 2)
  const countWide = Math.max(0, picks.length - 3)
  return (
    <button
      data-idle={idle ? "" : undefined}
      type="button"
      aria-label={`${label}: ${value}`}
      className={cn(
        "group/segment flex shrink-0 items-center gap-2 text-left outline-none select-none hover:bg-input/30 focus-visible:ring-3 focus-visible:ring-ring/30 aria-expanded:bg-foreground/10",
        boxed ? "h-14 rounded-2xl px-4" : "h-12 max-w-3/5 rounded-xl px-3",
        // On the second line of a `box` bar, a pill with its icon, like every filter there: a grey of its own that goes lighter under the pointer and while its panel is open
        "group-data-[layout=box]/search-bar:h-9 group-data-[layout=box]/search-bar:max-w-none group-data-[layout=box]/search-bar:rounded-nested group-data-[layout=box]/search-bar:bg-foreground/10 group-data-[layout=box]/search-bar:px-2.5 group-data-[layout=box]/search-bar:hover:bg-foreground/15 group-data-[layout=box]/search-bar:aria-expanded:bg-foreground/20",
        // Picks are tags on their own grey, apart from each other, and the segment behind them is never filled: a little closer to its edge, and it is the tags that go lighter under the pointer and while the panel is open
        picks.length > 0 && "gap-2 px-2 hover:bg-transparent aria-expanded:bg-transparent group-data-[layout=box]/search-bar:px-1",
        className
      )}
      {...props}
      // After the props: a `PopoverTrigger asChild` hands its own slot name down, which would hide this one
      data-slot="search-bar-segment"
    >
      {picks.length > 0 ? (
        <>
          {/* The tags stand apart, 8px between two, and never overlap; when the room runs out they give up their names, never the room of the count after them, which stays inside the segment */}
          <span data-slot="search-bar-picks" className="flex min-w-0 items-center gap-2">
            {picks.slice(0, 3).map((pick, index) => (
              <span
                key={pick.label}
                data-slot="search-bar-pick"
                title={pick.label}
                className={cn(
                  "flex h-8 min-w-0 items-center gap-1.5 rounded-lg bg-foreground/15 px-2 transition-colors duration-fast group-hover/segment:bg-foreground/25 group-aria-expanded/segment:bg-foreground/25 group-data-[layout=box]/search-bar:h-7 group-data-[layout=box]/search-bar:rounded-xl",
                  index === 2 && "hidden @3xl:flex"
                )}
              >
                <SearchBarIcon icon={pick.icon} className="text-foreground" />
                <span className="hidden max-w-28 truncate text-sm @md:inline">{pick.label}</span>
              </span>
            ))}
          </span>
          {countNarrow > 0 && <span className="text-sm text-foreground/70 tabular-nums @3xl:hidden shrink-0">+{countNarrow}</span>}
          {countWide > 0 && <span className="hidden shrink-0 text-sm text-foreground/70 tabular-nums @3xl:inline">+{countWide}</span>}
        </>
      ) : (
        <>
          <SearchBarIcon icon={icon} />
          <span className={cn("truncate text-sm", idle && "text-foreground/70", !boxed && idle && "hidden @md:inline")}>{value}</span>
        </>
      )}
    </button>
  )
}

/**
 * The filters that stand under the bar: a row, centred, on a line of its own, that goes on another line when the room runs out. Each is in a place of
 * its own with no background of its own (a `SearchBarGroup`, a `SearchBarStepper`, or a `SearchBarSegment` that is `boxed`). Name the group with an `aria-label`. `inline`, it is the left of the second
 line of a `box` bar (`SearchBarFooter`): from its start, closer together, and the filters in it a size smaller.
 */
function SearchBarFilters({ className, inline = false, ...props }: React.ComponentProps<"div"> & { inline?: boolean }) {
  return (
    <div
      data-slot="search-bar-filters"
      role="group"
      className={cn("flex flex-wrap items-center", inline ? "gap-2" : "mt-3 justify-center gap-3", className)}
      {...props}
    />
  )
}

type SearchBarStepperProps = Omit<React.ComponentProps<"div">, "children" | "role"> & {
  icon: React.ComponentProps<typeof HugeiconsIcon>["icon"]
  /** What the stepper filters by: "Players". It is not drawn, the icon says what the number is: it is what a screen reader calls the group. */
  label: string
  /** The number as it is written: "4", "8+". */
  value: string
  /** What a screen reader hears for the number: "4 players". It is read again each time the number changes. */
  valueLabel: string
  /** What the two buttons do, for a screen reader: "Fewer players", "More players". */
  decreaseLabel: string
  increaseLabel: string
  onDecrease: () => void
  onIncrease: () => void
  /** False at the end of the options: the button is dimmed and does nothing. */
  canDecrease?: boolean
  canIncrease?: boolean
}

type SearchBarGroupProps = Omit<React.ComponentProps<"div">, "role" | "aria-label"> & {
  /** What the filter filters by: "Duration". It is not drawn, the icon says what it is: it is what a screen reader calls the group. */
  label: string
}

/**
 * The place of a filter under the bar: 56px high, a rem of room on each side, and nothing painted, no background, no outline, no shadow. What it holds
 * is up to the filter: the icon that says what it is (`SearchBarIcon`, wherever the filter wants it), a control (buttons, a slider, bars that fill)
 * and, where there is a value to read, a `SearchBarValue`. A group, so a screen reader names it.
 */
function SearchBarGroup({ className, label, ...props }: SearchBarGroupProps) {
  return (
    <div
      data-slot="search-bar-group"
      role="group"
      aria-label={label}
      className={cn(
        "flex h-14 items-center gap-2 px-4",
        // On the second line of a `box` bar, a pill with its icon, on a grey of its own
        "group-data-[layout=box]/search-bar:h-9 group-data-[layout=box]/search-bar:rounded-nested group-data-[layout=box]/search-bar:bg-foreground/10 group-data-[layout=box]/search-bar:px-2.5",
        className
      )}
      {...props}
    />
  )
}

type SearchBarIconProps = Omit<React.ComponentProps<typeof HugeiconsIcon>, "icon" | "strokeWidth"> & {
  icon: React.ComponentProps<typeof HugeiconsIcon>["icon"]
}

/** The icon that says what a filter of the row is: the same size and colour everywhere, and decorative, since the label of its group says it to a screen reader. */
function SearchBarIcon({ className, icon, ...props }: SearchBarIconProps) {
  return (
    <HugeiconsIcon data-slot="search-bar-icon" aria-hidden="true" icon={icon} strokeWidth={2} className={cn("size-5 shrink-0 text-foreground/70", className)} {...props} />
  )
}

/**
 * What a filter of the row is set to, written plainly: a range or a number, with no unit where the icon beside it says what it is (`30–60` beside an
 * hourglass). Give it a width of its own when its text changes and the rest of the group must stay where it is.
 */
function SearchBarValue({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="search-bar-value" className={cn("text-sm whitespace-nowrap tabular-nums", className)} {...props} />
}

/** In the pill of a `box` bar, the stepper's buttons have no outline of their own: the pill is the frame, and they go grey under the pointer. */
const PILL_STEP =
  "group-data-[layout=box]/search-bar:rounded-xl group-data-[layout=box]/search-bar:border-transparent group-data-[layout=box]/search-bar:bg-transparent group-data-[layout=box]/search-bar:hover:bg-foreground/15"

/**
 * A filter that is a number, which needs no panel, in a place of its own under the bar: a minus button, the number with the icon that says what it is
 * just after it, and a plus button. No label is drawn and no background is painted, under the pointer or anywhere; the buttons are outlined so they
 * read as buttons (in the pill of a `box` bar they are bare). The value is plain text and is never empty: it says the number, or that there is none ("Any"), and the buttons move it.
 * The page owns the options and what a press does. A group, so a screen reader names it.
 */
function SearchBarStepper({
  icon,
  label,
  value,
  valueLabel,
  decreaseLabel,
  increaseLabel,
  onDecrease,
  onIncrease,
  canDecrease = true,
  canIncrease = true,
  ...props
}: SearchBarStepperProps) {
  return (
    <SearchBarGroup label={label} {...props} data-slot="search-bar-stepper">
      <span className="flex min-w-0 items-center gap-1">
        <Button type="button" variant="outline" size="icon-xs" className={PILL_STEP} aria-label={decreaseLabel} disabled={!canDecrease} onClick={onDecrease}>
          <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} />
        </Button>
        <span className="flex items-center gap-1 px-1">
          {/* What is seen is not what is heard: "4" for the eye, "4 players" for a screen reader, which hears it again when the number changes */}
          <SearchBarValue aria-live="polite" className="w-6 text-center">
            <span aria-hidden="true">{value}</span>
            <span className="sr-only">{valueLabel}</span>
          </SearchBarValue>
          <SearchBarIcon icon={icon} />
        </span>
        <Button type="button" variant="outline" size="icon-xs" className={PILL_STEP} aria-label={increaseLabel} disabled={!canIncrease} onClick={onIncrease}>
          <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} />
        </Button>
      </span>
    </SearchBarGroup>
  )
}

/**
 * The suggestions of the field, under the bar and over the page (the `after` of `SearchBar`): a list of what the text finds so far, each a link (`SearchBarSuggestion`), in a glass panel as wide as
 * the bar. The page owns what is suggested, which one is active (the arrow keys move it: the field keeps the focus, `aria-activedescendant`) and when the list shows. Give it the `id` the field's
 * `aria-controls` names, and a `label`.
 */
function SearchBarSuggestions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="search-bar-suggestions"
      role="listbox"
      className={cn(
        "absolute inset-x-0 top-full z-30 mt-2 flex flex-col gap-0.5 border glass [--glass-opacity:97%] nest-3xl/2 shadow-float animate-in fade-in-0 slide-in-from-top-1 duration-fast",
        className
      )}
      {...props}
    />
  )
}

type SearchBarSuggestionProps = Omit<React.ComponentProps<"a">, "children" | "role"> & {
  /** The picture that stands for it (a game's cover), in a small 4:3 frame, or nothing: a plain frame then. */
  picture?: string
  /** `cover` (the default): the picture fills the frame (a cover). `contain`: it sits whole on the plain frame (a logo, an icon). */
  pictureFit?: "cover" | "contain"
  /** What it is: the name of the game. */
  title: string
  /** A line under the title, dimmed: "2–8 players · 45 min". */
  detail?: string
  /** A word in a badge just after the title: "Coming soon", "New". */
  badge?: string
  /** The one the arrow keys are on: it is drawn as under the pointer, and Enter follows it. */
  active?: boolean
}

/**
 * One suggestion: a link with its picture at the left, 96px wide in a 4:3 frame (`rounded-tile`), then, from the left, its title with its badge just after it and a line under them. Its corner is
 * the panel's less its padding (`rounded-nested`). It is grey under the pointer and while it is `active`.
 */
function SearchBarSuggestion({ className, picture, pictureFit = "cover", title, detail, badge, active = false, ...props }: SearchBarSuggestionProps) {
  return (
    <a
      data-slot="search-bar-suggestion"
      role="option"
      aria-selected={active}
      data-active={active ? "" : undefined}
      className={cn("flex items-center gap-4 rounded-nested p-2 text-left outline-none hover:bg-foreground/10 data-active:bg-foreground/10", className)}
      {...props}
    >
      <span aria-hidden="true" className="flex aspect-4/3 w-24 shrink-0 items-center justify-center overflow-hidden rounded-tile bg-foreground/10">
        {picture && (
          // eslint-disable-next-line @next/next/no-img-element -- a small picture of the image CDN, sized by its address: next/image would resize it again
          <img src={picture} alt="" className={cn("size-full", pictureFit === "cover" ? "object-cover" : "object-contain p-2")} />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className="flex max-w-full items-center gap-2">
          <span className="truncate text-base text-foreground">{title}</span>
          {badge && (
            <Badge variant="outline" className="shrink-0">
              {badge}
            </Badge>
          )}
        </span>
        {detail && <span className="truncate text-sm text-muted-foreground">{detail}</span>}
      </span>
    </a>
  )
}

export {
  SearchBar,
  SearchBarFooter,
  SearchBarAction,
  SearchBarSuggestions,
  SearchBarSuggestion,
  SearchBarField,
  SearchBarInput,
  SearchBarClear,
  SearchBarSubmit,
  SearchBarSegment,
  SearchBarFilters,
  SearchBarGroup,
  SearchBarIcon,
  SearchBarValue,
  SearchBarStepper,
}
export type { SearchBarPick, SearchBarProps }
