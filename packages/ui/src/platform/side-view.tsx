"use client"

import * as React from "react"
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { AnimatePresence, motion, type PanInfo } from "motion/react"
import { SPRING_SHEET } from "../motion"
import { stayForBanner } from "../outside"
import { MotionPreference } from "../reduced-motion"
import { cn } from "../utils"
import { Button } from "./button"

/** How far the view is pushed to the right, in px, or how fast, in px a second, before letting it go closes it. */
const PUSHED = { distance: 120, velocity: 500 }

/**
 * A view of its own that slides over the whole screen of a phone from its right edge, as a phone's app opens the next screen (the member's own space, from their picture): a round button at the top left goes back, and so do Escape and pushing the view to the right with a finger. `action` is what the
 * page puts at the other end of that line (the menu of the account), and `over` what lies over the view and inside it (a conversation). What it holds fills the rest of the screen and scrolls inside itself. `open` is the page's: the view asks to close (`onClose`) and leaves the way it came once `open` is
 * false (`onClosed`). With less motion it fades.
 */
function SideView({
  open,
  onClose,
  onClosed,
  title,
  showTitle = false,
  backLabel,
  action,
  over,
  className,
  children,
}: {
  open: boolean
  onClose: () => void
  /** The view has left. */
  onClosed?: () => void
  /** What the view is, for a screen reader, and in the middle of its top line with `showTitle`. */
  title: string
  showTitle?: boolean
  /** What the button that goes back says to a screen reader. */
  backLabel: string
  action?: React.ReactNode
  over?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  const content = React.useRef<HTMLDivElement>(null)
  const release = (_event: unknown, { offset, velocity }: PanInfo) => {
    if (offset.x > PUSHED.distance || velocity.x > PUSHED.velocity) onClose()
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <MotionPreference>
        <AnimatePresence onExitComplete={onClosed}>
          {open && (
            <DialogPrimitive.Portal forceMount key="view">
              <DialogPrimitive.Overlay forceMount asChild>
                <motion.div data-slot="side-view-overlay" className="fixed inset-0 z-50 bg-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={SPRING_SHEET} />
              </DialogPrimitive.Overlay>
              <DialogPrimitive.Content
                forceMount
                asChild
                ref={content}
                aria-describedby={undefined}
                onInteractOutside={stayForBanner()}
                // The focus goes to the view itself, and the first press of Tab to the button that goes back
                onOpenAutoFocus={(event) => {
                  event.preventDefault()
                  content.current?.focus()
                }}
              >
                <motion.div
                  data-slot="side-view"
                  className={cn("platform fixed inset-0 z-50 flex touch-pan-y flex-col overflow-hidden bg-background text-foreground outline-none", className)}
                  initial={{ x: "100%", opacity: 0.6 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: "100%", opacity: 0.6 }}
                  transition={SPRING_SHEET}
                  drag="x"
                  dragDirectionLock
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={{ left: 0, right: 1 }}
                  onDragEnd={release}
                >
                  <div data-slot="side-view-bar" className="relative flex shrink-0 items-center justify-between px-3 pt-6 pb-2">
                    <DialogPrimitive.Title className={showTitle ? "absolute inset-x-20 top-6 flex h-12 items-center justify-center truncate text-lg" : "sr-only"}>{title}</DialogPrimitive.Title>
                    <DialogPrimitive.Close asChild>
                      <Button variant="secondary" size="icon-lg" className="size-12 rounded-full" aria-label={backLabel}>
                        <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-5.5" />
                      </Button>
                    </DialogPrimitive.Close>
                    {action}
                  </div>
                  <div data-slot="side-view-content" className="flex min-h-0 flex-1 flex-col">
                    {children}
                  </div>
                  {over}
                </motion.div>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          )}
        </AnimatePresence>
      </MotionPreference>
    </DialogPrimitive.Root>
  )
}

export { SideView }
