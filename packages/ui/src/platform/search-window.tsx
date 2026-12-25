"use client"

import * as React from "react"
import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { stayForBanner } from "../outside"
import { cn } from "../utils"
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "./dialog"
import { useUiWords } from "./ui-words"

type SearchWindowProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** What a screen reader hears of the window: "Search games". */
  label: string
  /** The first line of the window: the field (`SearchField`, `bare`), then the buttons at its end. */
  field: React.ReactNode
  /** What stays at the foot of the window while the rest scrolls: the button that launches the search. */
  foot?: React.ReactNode
  /** The way its words are written, since it is drawn outside the page. */
  dir?: "ltr" | "rtl"
  children?: React.ReactNode
}

/**
 * The search of the site, in a window over the page: a line for the field, a hairline, then what it finds, which scrolls. It hangs from the same place near the top of the window whatever its height, so that the field does not move while
 * the visitor types, and it is the whole screen of a phone. Escape, a press outside or the button at the end of its line closes it: "Esc" is written on it where there is a keyboard, a cross is drawn under a finger.
 */
function SearchWindow({ open, onOpenChange, label, field, foot, dir, children }: SearchWindowProps) {
  const words = useUiWords()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          data-slot="search-window"
          dir={dir}
          aria-describedby={undefined}
          onInteractOutside={stayForBanner()}
          className={cn(
            "platform fixed z-50 flex flex-col overflow-hidden bg-popover text-popover-foreground outline-none duration-fast data-closed:animate-out data-closed:fade-out-0 data-open:animate-in data-open:fade-in-0",
            "max-md:inset-0",
            "md:top-24 md:left-1/2 md:max-h-[calc(100svh-8rem)] md:w-full md:max-w-[min(52rem,calc(100%-3rem))] md:-translate-x-1/2 md:rounded-4xl md:shadow-overlay md:ring-1 md:ring-foreground/10"
          )}
        >
          <DialogTitle className="sr-only">{label}</DialogTitle>
          <div className="flex h-17 shrink-0 items-center gap-2 border-b ps-2 pe-3.5 max-md:mt-2">
            {field}
            <DialogPrimitive.Close
              aria-label={words.close}
              className="flex h-10 min-w-10 shrink-0 items-center justify-center rounded-xl px-2.5 text-sm text-muted-foreground outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
            >
              <span aria-hidden="true" className="pointer-coarse:hidden">
                Esc
              </span>
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-5 pointer-fine:hidden" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">{children}</div>
          {foot && <div className="flex shrink-0 items-center gap-2 border-t p-3 max-md:pb-[max(env(safe-area-inset-bottom),0.75rem)]">{foot}</div>}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}

export { SearchWindow }
export type { SearchWindowProps }
