"use client"

import * as React from "react"
import { Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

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
function SearchSuggestion({ className, picture, pictureFit = "cover", title, detail, badge, active = false, ...props }: SearchSuggestionProps) {
  return (
    <a
      data-slot="search-suggestion"
      role="option"
      aria-selected={active}
      data-active={active ? "" : undefined}
      className={cn("flex items-center gap-4 rounded-nested p-2 text-start outline-none hover:bg-foreground/10 data-active:bg-foreground/10", className)}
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

/**
 * The suggestions in two columns from `md`, for a field that finds more than one kind of thing: the first child (what the search is about, the games) at the left, the second (`SearchSuggestionGroup`s, one over the
 * other) at the right, a hairline between them. Under `md` they follow one another.
 */
function SearchSuggestionColumns({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="search-suggestion-columns" role="presentation" className={cn("grid gap-x-2 gap-y-3 *:min-w-0 md:grid-cols-[3fr_2fr] md:*:nth-2:border-s md:*:nth-2:ps-2", className)} {...props} />
}

/** Suggestions of one kind under their name: "Publishers". */
function SearchSuggestionGroup({ heading, className, children, ...props }: Omit<React.ComponentProps<"div">, "role"> & { heading: string }) {
  const id = React.useId()
  return (
    <div data-slot="search-suggestion-group" role="group" aria-labelledby={id} className={cn("flex flex-col gap-0.5", className)} {...props}>
      <div id={id} className="flex h-10 items-center px-2 text-sm text-muted-foreground">
        {heading}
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
      className={cn("flex h-14 items-center gap-3 rounded-nested px-2 text-start outline-none hover:bg-foreground/10 focus-visible:bg-foreground/10 data-active:bg-foreground/10", className)}
      {...props}
    >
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

/** The first row of the suggestions, right under the field: every result of the text ("Show 9 games"), which launches the search as Enter does, for a visitor who has the pointer in hand. */
function SearchSuggestionsAll({ className, children, ...props }: Omit<React.ComponentProps<"button">, "role">) {
  return (
    <button
      type="button"
      data-slot="search-suggestions-all"
      role="option"
      aria-selected={false}
      tabIndex={-1}
      className={cn("flex h-12 items-center gap-3 rounded-nested px-4 text-start text-base text-foreground tabular-nums outline-none hover:bg-foreground/10", className)}
      {...props}
    >
      <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      {children}
    </button>
  )
}

export { SearchField, SearchNameSuggestion, SearchSuggestion, SearchSuggestionColumns, SearchSuggestionGroup, SearchSuggestions, SearchSuggestionsAll }
export type { SearchFieldProps, SearchNameSuggestionProps, SearchSuggestionProps }
