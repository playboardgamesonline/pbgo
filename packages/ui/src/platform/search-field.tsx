"use client"

import * as React from "react"
import { ArrowRight01Icon, Cancel01Icon, FavouriteIcon, Search01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { motion } from "motion/react"

import { SPRING_TRAVEL } from "../motion"
import { typedParts } from "../typed-parts"
import { cn } from "../utils"
import { Avatar, AvatarFallback } from "./avatar"
import { Badge } from "./badge"
import { Button } from "./button"

type SearchFieldProps = Omit<React.ComponentProps<"input">, "value" | "onChange" | "type" | "onSubmit"> & {
  /** What a screen reader hears of the search and of its field: "Search games". */
  "aria-label": string
  value: string
  onValueChange: (value: string) => void
  /** What the button that empties the field does: "Clear the search". */
  clearLabel: string
  /** The field at the top of a window (`SearchWindow`), whose background it has: it draws none of its own. */
  bare?: boolean
  /** Enter in the field: launches the search. */
  onSearch?: () => void
}

/**
 * The field of a search: one flat grey pill, 3rem tall, with a magnifier, the text and, once there is one, the button that empties it. It is at the
 * top of the window of the search (`SearchWindow`), with no background of its own there (`bare`). Enter launches the search (`onSearch`).
 * `className` is the pill's.
 */
function SearchField({ value, onValueChange, clearLabel, onSearch, bare = false, className, "aria-label": label, ref, ...props }: SearchFieldProps) {
  const own = React.useRef<HTMLInputElement>(null)
  React.useImperativeHandle(ref, () => own.current as HTMLInputElement)
  return (
    <form
      data-slot="search-field"
      role="search"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault()
        // On a phone the keyboard hides what the search finds
        if (window.matchMedia("(pointer: coarse)").matches) own.current?.blur()
        onSearch?.()
      }}
      className={cn(
        "flex h-12 min-w-0 flex-1 cursor-text items-center gap-2.5 rounded-full ps-4 pe-1.5 transition-colors",
        !bare && "bg-muted focus-within:bg-secondary hover:bg-secondary",
        className
      )}
      onClick={() => own.current?.focus()}
    >
      <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <input
        ref={own}
        type="search"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none text-ellipsis placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
      {value !== "" && (
        <Button
          data-slot="search-field-clear"
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={clearLabel}
          className="rounded-full text-muted-foreground"
          onClick={() => {
            onValueChange("")
            own.current?.focus()
          }}
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
        </Button>
      )}
    </form>
  )
}

/** The fill behind the active suggestion: one element for the whole window (`SearchWindow` scopes it), which glides from one suggestion to the next. */
function ActiveFill() {
  return <motion.span layoutId="search-active" aria-hidden="true" className="absolute inset-0 -z-10 rounded-nested bg-foreground/10" transition={SPRING_TRAVEL} />
}

/** What every suggestion is: a box the fill of the active one is drawn in, under its content. */
const option = "relative isolate rounded-nested text-start outline-none"

/**
 * The suggestions of the field, under it in the window of the search (`SearchWindow`): a list of what the text finds so far, each a link (`SearchSuggestion`). The page owns what is suggested and which one is active (the arrow keys move
 * it: the field keeps the focus, `aria-activedescendant`). Give it the `id` the field's `aria-controls` names, and a label.
 */
function SearchSuggestions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="search-suggestions" role="listbox" className={cn("flex flex-col gap-0.5", className)} {...props} />
}

type SearchSuggestionProps = Omit<React.ComponentProps<"a">, "children" | "role"> & {
  /** The picture that stands for it (a game's cover), in a small 4:3 frame, or nothing: a plain frame then. */
  picture?: string
  /** `cover` (the default): the picture fills the frame (a cover). `contain`: it sits whole on the plain frame (a logo, an icon). */
  pictureFit?: "cover" | "contain"
  /** What it is: the name of the game. */
  title: string
  /** What the visitor typed: the letters of the title that say it stay white and the others are dimmed. */
  typed?: string
  /** A line under the title, dimmed: "2–8 players · 45 min". */
  detail?: string
  /** A word in a badge just after the title: "Coming soon", "New". */
  badge?: string
  /** The one the arrow keys are on: it is drawn as under the pointer, and Enter follows it. */
  active?: boolean
}

/** The title of a suggestion: white, or, when the visitor typed a part of it, that part white and the rest dimmed. */
function TypedTitle({ title, typed }: { title: string; typed: string }) {
  const parts = typedParts(title, typed)
  return (
    <span className="truncate text-base text-foreground">
      {parts.length === 1 ? title : parts.map((part, index) => (part.typed ? part.text : <span key={index} className="text-foreground/60">{part.text}</span>))}
    </span>
  )
}

/**
 * One suggestion: a link with its picture at the left, 72px wide in a 4:3 frame (`rounded-tile`), then, from the left, its title with its badge just after it and a line under them. Its corner is
 * the panel's less its padding (`rounded-nested`). It is grey while it is `active`: the page makes the one under the pointer active (`onMouseMove`), as the arrow keys do.
 */
function SearchSuggestion({ className, picture, pictureFit = "cover", title, typed = "", detail, badge, active = false, ...props }: SearchSuggestionProps) {
  return (
    <a
      data-slot="search-suggestion"
      role="option"
      aria-selected={active}
      data-active={active ? "" : undefined}
      className={cn(option, "flex items-center gap-3.5 p-2", className)}
      {...props}
    >
      {active && <ActiveFill />}
      <span aria-hidden="true" className="flex aspect-4/3 w-18 shrink-0 items-center justify-center overflow-hidden rounded-tile bg-foreground/10">
        {picture && (
          // eslint-disable-next-line @next/next/no-img-element -- a small picture of the image CDN, sized by its address: next/image would resize it again
          <img src={picture} alt="" className={cn("size-full", pictureFit === "cover" ? "object-cover" : "object-contain p-2")} />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
        <span className="flex max-w-full items-center gap-2">
          <TypedTitle title={title} typed={typed} />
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

/**
 * The suggestions in two columns from `md`, for a field that finds more than one kind of thing: the first child (what the search is about, the games) at the left, the second (`SearchSuggestionGroup`s, one over the
 * other) at the right, a hairline between them. Under `md` they follow one another. `single`: there is nothing but the first.
 */
function SearchSuggestionColumns({ single = false, className, ...props }: React.ComponentProps<"div"> & { single?: boolean }) {
  return <div data-slot="search-suggestion-columns" role="presentation" className={cn("grid gap-x-2 gap-y-3 *:min-w-0", !single && "md:grid-cols-[3fr_2fr] md:*:nth-2:border-s md:*:nth-2:ps-2", className)} {...props} />
}

/** Suggestions of one kind under their name ("Publishers"), with what goes with it at the end of its line (`end`: `SearchSuggestionsAll`). */
function SearchSuggestionGroup({ heading, end, className, children, ...props }: Omit<React.ComponentProps<"div">, "role"> & { heading: string; end?: React.ReactNode }) {
  const id = React.useId()
  return (
    <div data-slot="search-suggestion-group" role="group" aria-labelledby={id} className={cn("flex flex-col gap-0.5", className)} {...props}>
      <div role="presentation" className="flex h-10 items-center justify-between gap-2 ps-2 text-sm text-muted-foreground">
        <span id={id}>{heading}</span>
        {end}
      </div>
      {children}
    </div>
  )
}

type SearchNameSuggestionProps = Omit<React.ComponentProps<"a">, "children" | "role"> & {
  /** Who it is: "Bruno Cathala". */
  name: string
  /** A line under the name: "Designer · 3 games". */
  detail?: string
  /** `person`: the initials in a circle. `brand`: its `mark` whole in a small frame, else its initial. */
  kind: "person" | "brand"
  /** The address of a brand's logo. */
  mark?: string
  active?: boolean
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => [...word][0])
    .filter((_, index, all) => index === 0 || index === all.length - 1)
    .join("")
    .toUpperCase()

/** One suggestion that is a name, a person or a brand: smaller than a game's, with a round of initials or a logo in place of a picture. */
function SearchNameSuggestion({ name, detail, kind, mark, active = false, className, ...props }: SearchNameSuggestionProps) {
  return (
    <a
      data-slot="search-name-suggestion"
      role="option"
      aria-selected={active}
      data-active={active ? "" : undefined}
      className={cn(option, "flex h-14 items-center gap-3 px-2", className)}
      {...props}
    >
      {active && <ActiveFill />}
      {kind === "person" ? (
        <Avatar size="lg" aria-hidden="true">
          <AvatarFallback className="bg-foreground/10">{initials(name)}</AvatarFallback>
        </Avatar>
      ) : (
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-tile bg-foreground/10 text-sm text-muted-foreground">
          {mark ? (
            // eslint-disable-next-line @next/next/no-img-element -- a small logo of the image CDN, sized by its address: next/image would resize it again
            <img src={mark} alt="" className="size-full object-contain p-1.5" />
          ) : (
            initials(name).slice(0, 1)
          )}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-base text-foreground">{name}</span>
        {detail && <span className="truncate text-sm text-muted-foreground">{detail}</span>}
      </span>
    </a>
  )
}

/** Every result of the text ("Show 9 games"), at the end of the heading of the games it suggests: it launches the search, for a visitor who has the pointer in hand. */
function SearchSuggestionsAll({ className, children, ...props }: Omit<React.ComponentProps<"button">, "role">) {
  return (
    <button
      type="button"
      data-slot="search-suggestions-all"
      tabIndex={-1}
      className={cn("flex h-8 items-center gap-1 rounded-lg ps-2.5 pe-1.5 text-sm text-foreground tabular-nums outline-none hover:bg-foreground/10", className)}
      {...props}
    >
      {children}
      <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
    </button>
  )
}

/** A suggestion that is a picture, for the window before anything is typed: a cover in a 4:3 frame with its name under it, in a grid. */
function SearchCoverSuggestion({ className, picture, pictureFit = "cover", title, active = false, ...props }: Pick<SearchSuggestionProps, "picture" | "pictureFit" | "title" | "active"> & Omit<React.ComponentProps<"a">, "children" | "role" | "title">) {
  return (
    <a data-slot="search-cover-suggestion" role="option" aria-selected={active} data-active={active ? "" : undefined} className={cn(option, "flex min-w-0 flex-col gap-2 p-2", className)} {...props}>
      {active && <ActiveFill />}
      <span aria-hidden="true" className="flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-tile bg-foreground/10">
        {picture && (
          // eslint-disable-next-line @next/next/no-img-element -- a small picture of the image CDN, sized by its address: next/image would resize it again
          <img src={picture} alt="" className={cn("size-full", pictureFit === "cover" ? "object-cover" : "object-contain p-2")} />
        )}
      </span>
      <span className="truncate text-center text-sm text-foreground">{title}</span>
    </a>
  )
}

/** A suggestion that is a kind of thing, an icon and its name in one line ("Party games"): it leads to its page. */
function SearchKindSuggestion({ className, icon, title, active = false, ...props }: { icon: IconSvgElement; title: string; active?: boolean } & Omit<React.ComponentProps<"a">, "children" | "role" | "title">) {
  return (
    <a data-slot="search-kind-suggestion" role="option" aria-selected={active} data-active={active ? "" : undefined} className={cn(option, "flex h-12 min-w-0 items-center gap-3 px-2", className)} {...props}>
      {active && <ActiveFill />}
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-tile bg-foreground/10">
        <HugeiconsIcon icon={icon} strokeWidth={2} className="size-5" />
      </span>
      <span className="truncate text-sm text-foreground">{title}</span>
    </a>
  )
}

/**
 * A game the platform does not have, found elsewhere (BoardGameGeek): the row of a game's suggestion whose press says the visitor would like to play it here. What the press does is written at its end, and it says so once it is done
 * (`wanted`); a second press takes it back. The word is drawn as a button, the whole row is the target.
 */
function SearchWishSuggestion({ className, picture, title, typed = "", detail, wanted, askLabel, doneLabel, active = false, ...props }: { picture?: string; title: string; typed?: string; detail?: string; wanted: boolean; askLabel: string; doneLabel: string; active?: boolean } & Omit<React.ComponentProps<"button">, "children" | "role" | "title">) {
  return (
    <button type="button" data-slot="search-wish-suggestion" role="option" aria-selected={active} className={cn(option, "flex w-full items-center gap-3.5 p-2", className)} {...props}>
      {active && <ActiveFill />}
      <span aria-hidden="true" className="flex aspect-4/3 w-18 shrink-0 items-center justify-center overflow-hidden rounded-tile bg-foreground/10">
        {picture && (
          // eslint-disable-next-line @next/next/no-img-element -- a small picture, already at its size
          <img src={picture} alt="" className="size-full object-cover" />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
        <span className="flex max-w-full">
          <TypedTitle title={title} typed={typed} />
        </span>
        {detail && <span className="max-w-full truncate text-sm text-muted-foreground">{detail}</span>}
      </span>
      <span aria-live="polite" className={cn("me-1 flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-sm transition-colors max-sm:w-9 sm:px-3.5", wanted ? "text-muted-foreground max-sm:bg-foreground max-sm:text-background" : "bg-foreground/10 text-foreground")}>
        <HugeiconsIcon icon={wanted ? Tick02Icon : FavouriteIcon} strokeWidth={2} className="size-4" aria-hidden="true" />
        <span className="max-sm:sr-only">{wanted ? doneLabel : askLabel}</span>
      </span>
    </button>
  )
}

export { SearchCoverSuggestion, SearchField, SearchKindSuggestion, SearchNameSuggestion, SearchSuggestion, SearchSuggestionColumns, SearchSuggestionGroup, SearchSuggestions, SearchSuggestionsAll, SearchWishSuggestion }
export type { SearchFieldProps, SearchNameSuggestionProps, SearchSuggestionProps }
