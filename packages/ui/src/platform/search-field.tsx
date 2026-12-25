"use client"

import * as React from "react"
import { Search01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { cn } from "../utils"
import { SearchBarClear } from "./search-bar"

type SearchFieldProps = Omit<React.ComponentProps<"input">, "value" | "onChange" | "type" | "onSubmit"> & {
  /** What a screen reader hears of the search and of its field: "Search games". */
  "aria-label": string
  value: string
  onValueChange: (value: string) => void
  /** What the button that empties the field does: "Clear the search". */
  clearLabel: string
  /** The field inside a bar that has the background (`FilterBar`): it draws none of its own. */
  bare?: boolean
  /** Enter in the field. The list follows the text as it is typed, so there is no button that sends it. */
  onSearch?: () => void
}

/**
 * The search of a list that follows what is typed: one flat grey pill, 3rem tall, with a magnifier, the text and, once there is one, the button that empties it. It is the same on a phone, at the
 * top of the search screen, and on a wider screen, at the start of the bar with the filters (`FilterBar`), so nothing in it sends the search: the list under it is the answer.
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
        "flex h-12 min-w-0 flex-1 cursor-text items-center gap-2.5 rounded-full pr-1.5 pl-4 transition-colors",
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
        className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
      {value !== "" && (
        <SearchBarClear
          aria-label={clearLabel}
          className="rounded-full"
          onClick={() => {
            onValueChange("")
            own.current?.focus()
          }}
        />
      )}
    </form>
  )
}

export { SearchField }
export type { SearchFieldProps }
