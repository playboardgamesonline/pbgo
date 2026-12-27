"use client"

import * as React from "react"
import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { animate, LayoutGroup, motion, useIsPresent, useMotionValue, useTransform } from "motion/react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { DURATION, EASE_STANDARD } from "../motion"
import { stayForBanner } from "../outside"
import { MotionPreference, useReducedMotion } from "../reduced-motion"
import { cn } from "../utils"
import { Dialog, DialogPortal, DialogTitle } from "./dialog"
import { useUiWords } from "./ui-words"

type SearchWindowProps = {
  onClose: () => void
  /** What a screen reader hears of the window: "Search games". */
  label: string
  /** The first line of the window: the field (`SearchField`, `bare`), then the buttons at its end. */
  field: React.ReactNode
  /** What stays at the foot of the window while the rest scrolls: the button that launches the search, or what the keys do. */
  foot?: React.ReactNode
  /** The way its words are written, since it is drawn outside the page. */
  dir?: "ltr" | "rtl"
  children?: React.ReactNode
}

/** From this width the window is a panel over the page (`md`); under it, it is the whole screen. */
const PANEL = "(min-width: 48rem)"
const isPanel = () => window.matchMedia(PANEL).matches

/**
 * The search of the site, in a window over the page: a line for the field, a hairline, then what it finds, which scrolls, and a foot. On a wide screen it is a panel near the top of the window, which fades in at its place, from a hair smaller, and leaves the same way; its field stays where it is
 * while the visitor types and its height follows what it holds. On a phone it is the whole screen. Escape, a press outside or the button at the end of its line closes it: "Esc" is written on it where there is a keyboard, a cross is drawn under a finger.
 * It is open for as long as it is on the page: draw it in an `AnimatePresence`, which keeps it while it leaves. The page has the keyboard and its scroll back at once.
 */
function SearchWindow({ onClose, label, field, foot, dir, children }: SearchWindowProps) {
  const words = useUiWords()
  const group = React.useId()
  const present = useIsPresent()
  const still = useReducedMotion()
  // The height of the panel, which follows what it holds; 0 until it is read, and on a phone, whose window is the screen
  const tall = useMotionValue(0)
  const height = useTransform(tall, (px) => (px === 0 ? "100%" : px))

  // Read as soon as it is drawn, which is after this component is: the portal comes a moment later
  const measured = React.useCallback(
    (held: HTMLDivElement | null) => {
      if (!held) return
      const measure = () => {
        const next = isPanel() ? held.offsetHeight : 0
        if (still || next === 0 || tall.get() === 0) tall.jump(next)
        else animate(tall, next, { duration: DURATION.slow, ease: EASE_STANDARD })
      }
      measure()
      const observer = new ResizeObserver(measure)
      observer.observe(held)
      window.addEventListener("resize", measure)
      return () => {
        observer.disconnect()
        window.removeEventListener("resize", measure)
      }
    },
    [still, tall],
  )

  const fade = { duration: DURATION.slow, ease: EASE_STANDARD }
  const away = still ? 1 : 0.97
  const quick = { duration: DURATION.base, ease: EASE_STANDARD }

  return (
    <Dialog open={present} onOpenChange={(next) => !next && onClose()}>
      <DialogPortal forceMount>
        {/* What locks the page goes at once; what dims it fades */}
        {present && <DialogPrimitive.Overlay forceMount className="fixed inset-0 z-50" />}
        <MotionPreference>
          <motion.div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 bg-scrim supports-backdrop-filter:backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade} />
          <DialogPrimitive.Content
            forceMount
            data-slot="search-window"
            dir={dir}
            inert={!present}
            aria-describedby={undefined}
            onInteractOutside={stayForBanner()}
            className="platform fixed z-50 text-popover-foreground outline-none max-md:inset-0 md:rounded-4xl md:top-22 md:left-1/2 md:w-full md:max-w-[min(46rem,calc(100%-3rem))] md:-translate-x-1/2"
          >
            <DialogTitle className="sr-only">{label}</DialogTitle>
            <motion.div
              className="overflow-hidden bg-popover md:rounded-4xl md:shadow-overlay md:ring-1 md:ring-foreground/10"
              style={{ height }}
              initial={{ opacity: 0, scale: away }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: away }}
              transition={quick}
            >
              <LayoutGroup id={group}>
                <div ref={measured} className="flex flex-col max-md:h-full md:max-h-[calc(100svh-8rem)]">
                  <div className="flex h-16 shrink-0 items-center gap-2 border-b ps-2 pe-3 max-md:mt-2">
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
                  <motion.div layoutScroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                    <div className="nest-4xl/3">{children}</div>
                  </motion.div>
                  {foot}
                </div>
              </LayoutGroup>
            </motion.div>
          </DialogPrimitive.Content>
        </MotionPreference>
      </DialogPortal>
    </Dialog>
  )
}

/** The foot of the window: the buttons of the filters, which a phone keeps clear of its home bar. */
function SearchWindowFoot({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="search-window-foot" className={cn("flex shrink-0 items-center gap-2 border-t p-3 max-md:pb-[max(env(safe-area-inset-bottom),0.75rem)]", className)} {...props} />
}

/** The foot of the window that says what the keys do (`Kbd`, then the word), where there is a keyboard. It says what the eyes see, so a screen reader passes it. */
function SearchWindowKeys({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="search-window-keys" aria-hidden="true" className={cn("flex h-11 shrink-0 items-center gap-5 border-t px-5 text-xs text-muted-foreground *:flex *:items-center *:gap-2 max-md:hidden pointer-coarse:hidden", className)} {...props} />
}

export { SearchWindow, SearchWindowFoot, SearchWindowKeys }
export type { SearchWindowProps }
