"use client"

import * as React from "react"
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui"
import { AnimatePresence, motion } from "motion/react"
import { DURATION, EASE_STANDARD } from "../motion"
import { MotionPreference, useReducedMotion } from "../reduced-motion"
import { cn } from "../utils"
import { DropdownMenu, DropdownMenuTrigger } from "./dropdown-menu"

/** The box that turns into the menu, as the menu opens: its size, its corner, how far its edges are from the button that was pressed, and which way there is room to grow. */
type Origin = { width: number; height: number; radius: string; side: "top" | "bottom"; sideOffset: number; alignOffset: number; look: HTMLElement }

/** The least room under the top of the box, in px, for the menu to grow down: with less it grows up, from the foot of the box. */
const ROOM = 340

function originOf(trigger: HTMLElement, from: string | undefined, align: "start" | "end"): Origin | null {
  const source = from ? trigger.closest<HTMLElement>(from) : trigger
  if (!source) return null
  const box = source.getBoundingClientRect()
  const button = trigger.getBoundingClientRect()
  const style = getComputedStyle(source)
  const atRight = (align === "end") !== (style.direction === "rtl")
  const side = window.innerHeight - box.top < ROOM && box.bottom > ROOM ? "top" : "bottom"
  // What the box looks like, faded out as it turns into the menu and back in as the menu turns into it: a picture of it, with no name and no focus
  const look = source.cloneNode(true) as HTMLElement
  for (const element of [look, ...look.querySelectorAll("[id]")]) element.removeAttribute("id")
  look.style.width = `${box.width}px`
  return {
    width: box.width,
    height: box.height,
    // A capsule's corner is written as a huge number: half the height is the same corner, and one that can travel
    radius: `${Math.min(Number.parseFloat(style.borderTopLeftRadius) || 0, box.height / 2)}px`,
    side,
    sideOffset: side === "bottom" ? box.top - button.bottom : button.top - box.bottom,
    alignOffset: atRight ? button.right - box.right : box.left - button.left,
    look,
  }
}

/**
 * A menu that its button turns into: the surface starts as the button, or as the box around it (`from`, a selector: an island of the bar), at its place and its size, and grows to the menu, down from its top, or up from its foot where there is no room under it, while what the button says fades out and the
 * rows fade in; it goes back the same way (`DURATION.slow`, `EASE_STANDARD`, the way of the dock). So the menu lies over the button, aligned with it at its `align` edge. `trigger` is the button, `className` the width of the menu (`w-(--radix-dropdown-menu-trigger-width)` for the button's own), and the children its rows (`DropdownMenuItem`).
 * `onClosed` is called once the button is back: what a row starts that changes the button (a search, whose counter takes its place) or opens a window waits for it. The keyboard and a screen reader have Radix's menu. A visitor who asks for less motion gets the change with no travel.
 */
function MorphMenu({ trigger, from, align = "start", onClosed, className, children }: { trigger: React.ReactElement; from?: string; align?: "start" | "end"; onClosed?: () => void; className?: string; children: React.ReactNode }) {
  const button = React.useRef<HTMLButtonElement>(null)
  const [open, setOpen] = React.useState(false)
  const [origin, setOrigin] = React.useState<Origin | null>(null)
  const [rows, setRows] = React.useState<number>()
  const travel = useReducedMotion() ? { duration: 0 } : { duration: DURATION.slow, ease: EASE_STANDARD }
  const closed = { width: origin?.width ?? 0, height: origin?.height ?? 0, borderRadius: origin?.radius ?? "0px" }
  const fade = { duration: travel.duration && DURATION.base, ease: EASE_STANDARD }
  const up = origin?.side === "top"

  const change = (next: boolean) => {
    if (next && button.current) {
      setOrigin(originOf(button.current, from, align))
      // The button is the menu now: under it, its corners would show at the menu's. An island has the menu's own look and stays. Transparent and not hidden, since the focus comes back to it
      if (!from) Object.assign(button.current.style, { opacity: "0", transition: "none" })
    }
    setOpen(next)
  }
  const closedAgain = () => {
    if (button.current) {
      button.current.style.opacity = ""
      // Read before the transition is given back, or the button would fade in
      void button.current.offsetHeight
      button.current.style.transition = ""
    }
    onClosed?.()
  }

  return (
    <DropdownMenu open={open} onOpenChange={change}>
      {/* It opens on the click, not on the press as Radix does: the menu lies over the button, and the finger or the mouse let go would choose the row under it */}
      <DropdownMenuTrigger ref={button} asChild onPointerDown={(event) => event.preventDefault()} onClick={() => change(true)}>
        {trigger}
      </DropdownMenuTrigger>
      <MotionPreference>
        <AnimatePresence onExitComplete={closedAgain}>
          {open && (
            <DropdownMenuPrimitive.Portal key="menu" forceMount>
              <DropdownMenuPrimitive.Content
                forceMount
                data-slot="morph-menu"
                side={origin?.side ?? "bottom"}
                align={align}
                sideOffset={origin?.sideOffset ?? 0}
                alignOffset={origin?.alignOffset ?? 0}
                avoidCollisions={false}
                // Growing up, the menu has its full height from the first frame, so that its foot stays on the button's
                style={up ? { height: rows } : undefined}
                className={cn("platform z-50 flex outline-none", align === "end" && "justify-end", up ? "items-end" : "items-start", className)}
              >
                <motion.div
                  className={cn("relative flex shrink-0 overflow-hidden border glass text-popover-foreground shadow-float", align === "end" && "justify-end", up && "items-end")}
                  initial={closed}
                  animate={{ width: "100%", height: "auto", borderRadius: "var(--radius-4xl)" }}
                  exit={closed}
                  transition={travel}
                >
                  {/* The rows are laid out at the width of the menu from the first frame: the surface only uncovers them */}
                  <motion.div
                    ref={(element) => {
                      if (element) setRows(element.offsetHeight + 2)
                    }}
                    className={cn("max-h-(--radix-dropdown-menu-content-available-height) shrink-0 overflow-x-hidden overflow-y-auto p-1.5", className)}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: { ...fade, delay: travel.duration && DURATION.fast } }}
                    exit={{ opacity: 0, transition: fade }}
                  >
                    {children}
                  </motion.div>
                  {origin && (
                    <motion.div
                      aria-hidden="true"
                      inert
                      // An island is the surface itself: only what it holds is drawn over it. A button keeps its fill, which fades with its words
                      className={cn("pointer-events-none absolute", from && "*:border-transparent! *:bg-transparent! *:shadow-none! *:backdrop-filter-none!", up ? "-bottom-px" : "-top-px", align === "end" ? "-end-px" : "-start-px")}
                      initial={{ opacity: 1 }}
                      animate={{ opacity: 0, transition: fade }}
                      exit={{ opacity: 1, transition: { ...fade, delay: travel.duration && DURATION.fast } }}
                      ref={(element) => element?.replaceChildren(origin.look)}
                    />
                  )}
                </motion.div>
              </DropdownMenuPrimitive.Content>
            </DropdownMenuPrimitive.Portal>
          )}
        </AnimatePresence>
      </MotionPreference>
    </DropdownMenu>
  )
}

export { MorphMenu }
