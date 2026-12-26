"use client"

import * as React from "react"
import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { animate, LayoutGroup, motion, useMotionValue, usePresence, useTransform } from "motion/react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { DURATION, EASE_STANDARD, SPRING_SHEET } from "../motion"
import { stayForBanner } from "../outside"
import { MotionPreference, useReducedMotion } from "../reduced-motion"
import { cn } from "../utils"
import { Dialog, DialogPortal, DialogTitle } from "./dialog"
import { useUiWords } from "./ui-words"

type SearchWindowProps = {
  onClose: () => void
  /** What a screen reader hears of the window: "Search games". */
  label: string
  /** The field that the window grows out of, and goes back to, as a selector: the one that is drawn. With none on the page, the window comes up a little where it is. */
  from?: string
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
/** The place of the panel, in rem: its top, the most it is wide and the least room at its two sides. The classes of the window say the same (`md:top-22`, 46rem, 3rem). */
const PLACE = { top: 5.5, width: 46, sides: 3 }

type Box = { x: number; y: number; width: number; height: number }

const isPanel = () => window.matchMedia(PANEL).matches

/** Where the panel starts from: the box of the field that opened it, from the place the panel goes to. None on a phone, or when no such field is drawn. */
function originOf(from: string | undefined): Box | null {
  if (!from || !isPanel()) return null
  const field = [...document.querySelectorAll(from)].map((element) => element.getBoundingClientRect()).find(({ width, height }) => width > 0 && height > 0)
  if (!field) return null
  const page = document.documentElement
  const rem = Number.parseFloat(getComputedStyle(page).fontSize)
  const width = Math.min(PLACE.width * rem, page.clientWidth - PLACE.sides * rem)
  return { x: field.left - (page.clientWidth - width) / 2, y: field.top - PLACE.top * rem, width: field.width, height: field.height }
}

/**
 * The search of the site, in a window over the page: a line for the field, a hairline, then what it finds, which scrolls, and a foot. On a wide screen it grows out of the field that opened it (`from`) to its place near the top of the window, and goes back into it when it closes; its field stays where it is
 * while the visitor types and its height follows what it holds. On a phone it is the whole screen. Escape, a press outside or the button at the end of its line closes it: "Esc" is written on it where there is a keyboard, a cross is drawn under a finger.
 * It is open for as long as it is on the page: draw it in an `AnimatePresence`, which keeps it while it leaves. The page has the keyboard and its scroll back at once.
 */
function SearchWindow({ onClose, label, from, field, foot, dir, children }: SearchWindowProps) {
  const words = useUiWords()
  const group = React.useId()
  const [present, gone] = usePresence()
  const still = useReducedMotion()
  const [origin] = React.useState(() => (still ? null : originOf(from)))
  // The size of the panel, which follows what it holds, and its corner in px, which can travel; none on a phone, whose window is the screen
  const [size, setSize] = React.useState<{ width: number; height: number; corner: number } | null>(null)

  // One number moves the whole box, from its field (0) to its place (1), so that its sides travel together; `tall` is the height it has there
  const way = useMotionValue(0)
  const tall = useMotionValue(0)
  const shown = useMotionValue(origin ? 1 : 0)
  const ready = size !== null || !origin
  const start = { x: 0, y: 0, width: 0, height: 0, ...origin }
  const between = (from: number, to: number) => from + (to - from) * way.get()
  const x = useTransform(() => between(start.x, 0))
  const y = useTransform(() => between(origin ? start.y : still ? 0 : 12, 0))
  const width = useTransform(() => (size ? between(origin ? start.width : size.width, size.width) : origin ? start.width : "100%"))
  const height = useTransform(() => (size ? between(origin ? start.height : tall.get(), tall.get()) : origin ? start.height : "100%"))
  const borderRadius = useTransform(() => (size ? between(origin ? start.height / 2 : size.corner, size.corner) : start.height / 2))

  React.useEffect(() => {
    if (!size) return
    // Before it has landed, or with no motion, the height is only where it is going
    if (still || way.get() < 0.98) return tall.set(size.height)
    const growing = animate(tall, size.height, { duration: DURATION.slow, ease: EASE_STANDARD })
    return () => growing.stop()
  }, [size, still, tall, way])

  React.useEffect(() => {
    if (present && !ready) return
    const quick = { duration: DURATION.base, ease: EASE_STANDARD }
    const travel = still ? { duration: 0 } : origin ? SPRING_SHEET : quick
    const moving = animate(way, present ? 1 : 0, travel)
    // Leaving, it lets its field show through as it lands on it
    const fading = animate(shown, present ? 1 : 0, { ...quick, delay: !present && origin ? DURATION.base : 0 })
    if (!present) fading.then(() => gone())
    return () => {
      moving.stop()
      fading.stop()
    }
  }, [present, ready, still, origin, way, shown, gone])

  // Read as soon as it is drawn, which is after this component is: the portal comes a moment later
  const measured = React.useCallback((held: HTMLDivElement | null) => {
    if (!held) return
    const place = held.closest<HTMLElement>("[data-slot=search-window]")
    const measure = () => setSize(isPanel() && place ? { width: place.offsetWidth, height: held.offsetHeight, corner: Number.parseFloat(getComputedStyle(place).borderTopLeftRadius) } : null)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(held)
    window.addEventListener("resize", measure)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [])

  const fade = { duration: DURATION.slow, ease: EASE_STANDARD }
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
              className="relative overflow-hidden bg-popover md:shadow-overlay md:ring-1 md:ring-foreground/10"
              style={{ x, y, width, height, borderRadius, opacity: shown }}
            >
              <LayoutGroup id={group}>
                <motion.div
                  ref={measured}
                  className="flex flex-col max-md:h-full md:max-h-[calc(100svh-8rem)]"
                  style={size ? { width: size.width } : undefined}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: quick }}
                  transition={{ ...fade, delay: origin ? DURATION.fast : 0 }}
                >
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
                </motion.div>
              </LayoutGroup>
              {/* The grey of the field it was, which leaves as the window takes its own colour */}
              {origin && <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-muted" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={quick} />}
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
