"use client"

import * as React from "react"
import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react"
import { SPRING_SHEET } from "../motion"
import { stayForBanner } from "../outside"
import { MotionPreference } from "../reduced-motion"
import { cn } from "../utils"
import { Button } from "./button"
import { useUiWords } from "./ui-words"

/** How far the sheet is pulled down, in px, or how fast, in px a second, before letting it go closes it. */
const PULLED = { distance: 140, velocity: 600 }

/**
 * A window that comes up from the foot of the screen over the page, almost as tall as it, for a task of its own on a phone (opening a table): the page stays under it, dimmed. A cross at the top right closes it, and so do Escape, a press on the page above it and pulling it down by its top.
 * What it holds scrolls inside it; a foot that is `sticky bottom-0` stays in view. `showTitle` writes what it is on its top line, `fit` makes it as tall as what it holds, and `over` is what lies over the sheet and inside it (a conversation). `open` is the page's: the sheet asks to close (`onClose`) and leaves, down the way it came, once `open` is false (`onClosed`). With less motion it fades.
 */
function BottomSheet({ open, onClose, onClosed, title, showTitle = false, fit = false, over, className, children }: { open: boolean; onClose: () => void; onClosed?: () => void; /** What the sheet is, for a screen reader, and in the middle of its top line with `showTitle`. */ title: string; showTitle?: boolean; /** As tall as what it holds, up to the height it has otherwise. */ fit?: boolean; over?: React.ReactNode; className?: string; children: React.ReactNode }) {
  const words = useUiWords()
  const controls = useDragControls()
  const content = React.useRef<HTMLDivElement>(null)

  const release = (_event: unknown, { offset, velocity }: PanInfo) => {
    if (offset.y > PULLED.distance || velocity.y > PULLED.velocity) onClose()
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <MotionPreference>
        <AnimatePresence onExitComplete={onClosed}>
          {open && (
            <DialogPrimitive.Portal forceMount key="sheet">
              <DialogPrimitive.Overlay forceMount asChild>
                <motion.div data-slot="bottom-sheet-overlay" className="fixed inset-0 z-50 bg-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={SPRING_SHEET} />
              </DialogPrimitive.Overlay>
              <DialogPrimitive.Content
                forceMount
                asChild
                ref={content}
                aria-describedby={undefined}
                onInteractOutside={stayForBanner()}
                // The first button is the cross: the focus goes to the sheet itself, and the first press of Tab to the cross
                onOpenAutoFocus={(event) => {
                  event.preventDefault()
                  content.current?.focus()
                }}
              >
                <motion.div
                  data-slot="bottom-sheet"
                  className={cn("platform fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[calc(100dvh-max(env(safe-area-inset-top),0.75rem)-0.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-t-4xl bg-background text-foreground shadow-overlay ring-1 ring-foreground/10 outline-none", !fit && "h-full", className)}
                  initial={{ y: "100%", opacity: 0.6 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: "100%", opacity: 0.6 }}
                  transition={SPRING_SHEET}
                  drag="y"
                  dragListener={false}
                  dragControls={controls}
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0, bottom: 1 }}
                  onDragEnd={release}
                >
                  <div data-slot="bottom-sheet-bar" onPointerDown={(event) => controls.start(event)} className="relative flex shrink-0 touch-none items-center justify-end pt-5 pr-4 pb-2">
                    <span aria-hidden="true" className="absolute top-2 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-foreground/20" />
                    <DialogPrimitive.Title className={showTitle ? "absolute inset-x-16 top-5 flex h-10 items-center justify-center truncate text-lg" : "sr-only"}>{title}</DialogPrimitive.Title>
                    <DialogPrimitive.Close asChild>
                      <Button variant="secondary" size="icon-lg" className="rounded-full" onPointerDown={(event) => event.stopPropagation()}>
                        <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
                        <span className="sr-only">{words.close}</span>
                      </Button>
                    </DialogPrimitive.Close>
                  </div>
                  <div data-slot="bottom-sheet-scroll" className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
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

export { BottomSheet }
