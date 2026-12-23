"use client"

import { SmilePlusIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@pbgo/ui/utils"
import { REACTION_ARC, arcReactions, arcSliceAt, arcSlot } from "../../lib/reaction-wheel"
import { turnedDelta } from "./phone-turn"
import { prepareSoundboard, reactionLabel, type Reaction } from "../../lib/soundboard"
import { useText } from "../skin-provider"


/**
 * The round button of the reactions of the compact chat, and the arc of reactions it opens around itself, from its left to above it (`lib/reaction-wheel`). Held, the arc opens under the finger and the reaction the finger slides
 * toward is sent when it lets go, the way a game's wheel of pings works; tapped, the arc opens and stays until a reaction or anywhere else is tapped. A window with little room above the button draws a smaller arc (`arcRadius`).
 */
export function ReactionWheelButton({ reactions: all, onReact, className }: { reactions: Reaction[]; onReact: (reaction: Reaction) => void; className?: string }) {
  const reactions = useMemo(() => arcReactions(all), [all])
  const t = useText()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const wheel = useRef<HTMLDivElement>(null)
  // read by the pointer handlers, which a render does not wait for
  const start = useRef<{ x: number; y: number; wasOpen: boolean; moved: boolean } | null>(null)
  const pickedRef = useRef<number | null>(null)

  const pick = (i: number | null) => {
    pickedRef.current = i
    setPicked(i)
  }
  const close = useCallback(() => {
    start.current = null
    pickedRef.current = null
    setPicked(null)
    setOpen(false)
  }, [])

  // a tap anywhere but the arc and its button closes it; so does Escape
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent) return void (e.key === "Escape" && close())
      const target = e.target as Node
      if (!wheel.current?.contains(target) && !button.current?.contains(target)) close()
    }
    document.addEventListener("pointerdown", away)
    document.addEventListener("keydown", away)
    return () => {
      document.removeEventListener("pointerdown", away)
      document.removeEventListener("keydown", away)
    }
  }, [open, close])

  // One gesture: the finger presses the button, the arc opens at once, the finger slides toward a reaction and letting go sends it
  function down(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return
    prepareSoundboard()
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, y: e.clientY, wasOpen: open, moved: false }
    pick(null)
    setOpen(true)
  }
  function move(e: React.PointerEvent<HTMLButtonElement>) {
    const s = start.current
    if (!s) return
    const { dx, dy } = turnedDelta(e.clientX - s.x, e.clientY - s.y, e.currentTarget)
    if (Math.hypot(dx, dy) >= REACTION_ARC.deadzone) s.moved = true
    pick(arcSliceAt(dx, dy, reactions.length))
  }
  function up() {
    const s = start.current
    start.current = null
    const chosen = pickedRef.current
    if (chosen !== null && reactions[chosen]) {
      onReact(reactions[chosen])
      close()
      return
    }
    // a tap on the open arc's button closes it; a tap, or a slide back to the middle, leaves it open to be tapped
    if (s?.wasOpen && !s.moved) close()
    else pick(null)
  }

  return (
    <div className={cn("relative", className)}>
      <button
        ref={button}
        type="button"
        data-hud="chat-reactions"
        aria-label={t("chatReactions")}
        aria-expanded={open}
        title={t("chatReactions")}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          close()
        }}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return
          e.preventDefault()
          if (open) close()
          else setOpen(true)
        }}
        className={cn(
          "pointer-events-auto flex size-12 shrink-0 touch-none shadow-float cursor-pointer items-center justify-center rounded-full border border-foreground/20 bg-surface-dark/75 text-foreground backdrop-blur-md select-none transition-colors hover:bg-surface-dark motion-reduce:transition-none [-webkit-touch-callout:none]",
          open && "bg-surface-dark",
        )}
      >
        <SmilePlusIcon className="size-5" strokeWidth={1.8} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={wheel}
            role="menu"
            aria-label={t("chatReactions")}
            className="pointer-events-auto absolute top-1/2 left-1/2 z-40 font-sans"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 1, transition: { duration: 0.2 } }}
          >
            {reactions.map((r, i) => {
              const { x, y } = arcSlot(i, reactions.length)
              const on = picked === i
              return (
                <motion.button
                  key={r.id}
                  type="button"
                  role="menuitem"
                  aria-label={reactionLabel(r, t)}
                  title={reactionLabel(r, t)}
                  onClick={() => {
                    onReact(r)
                    close()
                  }}
                  initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                  animate={{ x, y, opacity: 1, scale: on ? 1.3 : 1 }}
                  exit={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                  transition={{ type: "spring", duration: 0.32, bounce: 0.2, delay: i * 0.018 }}
                  className={cn(
                    "absolute flex cursor-pointer items-center justify-center rounded-full border border-foreground/20 bg-surface-dark/90 text-xl shadow-float backdrop-blur-md hover:bg-surface-dark",
                    on && "border-accent-game bg-surface-dark",
                  )}
                  style={{ left: -REACTION_ARC.item / 2, top: -REACTION_ARC.item / 2, width: REACTION_ARC.item, height: REACTION_ARC.item }}
                >
                  {r.emoji}
                </motion.button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
