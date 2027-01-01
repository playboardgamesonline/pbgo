"use client"

import * as React from "react"
import { ShuffleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { motion } from "motion/react"
import { EASE_STANDARD } from "../motion"
import { prefersReducedMotion } from "../reduced-motion"
import { cn } from "../utils"
import { Avatar } from "./avatar"
import { drawPicture, reelOf } from "./avatar-shuffle-draw"
import { Button } from "./button"

/** A picture that can be drawn: its value, its address and what it shows, said to a screen reader once the draw stops on it. */
export type AvatarOption = { value: string; src: string; label: string }

/** The time a draw takes, in seconds: long for the platform, since it is a reel to be watched and not a wait. */
const SPIN_SECONDS = 1.4

/**
 * A person's picture with a small round button on its top right corner, two crossed arrows, which draws another one: the pictures roll past in the circle, slow down and stop on it. Every picture comes up once before one comes back. `onValueChange` is called as the reel starts, so a form sent
 * meanwhile has the picture that was drawn. With less motion the picture changes at once. `children` is what is shown while there is no picture (the first letters of the name). Its size is a class (`size-20`).
 */
function AvatarShuffle({ options, value, onValueChange, label, disabled = false, className, children }: { options: readonly AvatarOption[]; value: string | null; onValueChange: (value: string) => void; label: string; disabled?: boolean; className?: string; children?: React.ReactNode }) {
  const seen = React.useRef<string[]>([])
  const [spin, setSpin] = React.useState<{ count: number; reel: (string | null)[] | null }>({ count: 0, reel: null })
  const rolling = spin.reel !== null
  const current = options.find((option) => option.value === value)

  // The pictures are there before the first draw, so that none is blank as it rolls past
  const addresses = options.map((option) => option.src).join("\n")
  React.useEffect(() => {
    for (const address of addresses.split("\n")) {
      const image = new Image()
      image.referrerPolicy = "no-referrer"
      image.src = address
    }
  }, [addresses])

  function draw() {
    if (rolling) return
    const values = options.map((option) => option.value)
    const drawn = drawPicture(values, value, seen.current)
    if (!drawn) return
    seen.current = drawn.seen
    setSpin((before) => ({ count: before.count + 1, reel: prefersReducedMotion() ? null : reelOf(values, value, drawn.value) }))
    onValueChange(drawn.value)
  }

  const frame = (shown: string | null, key: React.Key) => {
    const option = options.find((one) => one.value === shown)
    return (
      <div key={key} className="flex min-h-0 flex-1 items-center justify-center bg-muted text-2xl text-muted-foreground">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small picture of our own route or of the provider, in a reel: next/image would load each one again as it rolls past */}
        {option ? <img src={option.src} alt="" referrerPolicy="no-referrer" className="size-full object-cover" /> : children}
      </div>
    )
  }

  const reel = spin.reel ?? [value]
  return (
    <div data-slot="avatar-shuffle" className={cn("relative shrink-0", className)}>
      <Avatar className="size-full overflow-hidden">
        <motion.div
          key={rolling ? spin.count : "still"}
          className="absolute inset-x-0 top-0 flex flex-col"
          style={{ height: `${reel.length * 100}%` }}
          initial={rolling ? { y: 0 } : false}
          animate={{ y: rolling ? `${-((reel.length - 1) / reel.length) * 100}%` : 0 }}
          transition={{ duration: SPIN_SECONDS, ease: EASE_STANDARD }}
          onAnimationComplete={() => setSpin((before) => (before.reel ? { ...before, reel: null } : before))}
        >
          {reel.map((shown, index) => frame(shown, index))}
        </motion.div>
      </Avatar>
      {/* Its middle is on the edge of the circle, at an eighth of a turn, whatever the size of the picture */}
      <span className="absolute top-[14.6%] right-[14.6%] z-10 flex translate-x-1/2 -translate-y-1/2">
        <Button type="button" variant="secondary" size="icon-xs" aria-label={label} title={label} aria-disabled={rolling || undefined} disabled={disabled} onClick={draw} className="size-7 rounded-full ring-2 ring-(color:--cutout) after:absolute after:-inset-2">
          <motion.span initial={false} animate={{ rotate: spin.count * 360 }} transition={{ duration: SPIN_SECONDS, ease: EASE_STANDARD }} className="flex">
            <HugeiconsIcon icon={ShuffleIcon} strokeWidth={2} className="size-3.5" />
          </motion.span>
        </Button>
      </span>
      <span className="sr-only" aria-live="polite">
        {spin.count > 0 && !rolling ? current?.label : null}
      </span>
    </div>
  )
}

export { AvatarShuffle }
