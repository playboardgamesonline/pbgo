"use client"

import { SmilePlusIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useRef, useState } from "react"
import { cn } from "@pbgo/ui/utils"
import { REACTION_WHEEL, wheelCentre, wheelSliceAt, wheelSlot } from "../../lib/reaction-wheel"
import { prepareSoundboard, reactionLabel, type Reaction } from "../../lib/soundboard"
import { useText } from "../skin-provider"

type Open = { x: number; y: number; held: boolean }

/**
 * The round button of the reactions of the compact chat, and the wheel it opens (`lib/reaction-wheel`). Held, the wheel opens under the finger and the reaction the finger slides toward is sent when it lets go, the way a game's
 * wheel of pings works; tapped, the wheel opens and stays until a reaction or anywhere else is tapped. The wheel stands whole inside the window even though the button is in a corner (`wheelCentre`).
 */
export function ReactionWheelButton({ reactions, onReact, className }: { reactions: Reaction[]; onReact: (reaction: Reaction) => void; className?: string }) {
  const t = useText()
  const [open, setOpen] = useState<Open | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const wheel = useRef<HTMLDivElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // read by the pointer handlers, which a render does not wait for
  const held = useRef(false)
  const pickedRef = useRef<number | null>(null)

  const place = (heldOpen: boolean): Open => {
    const r = button.current?.getBoundingClientRect()
    const x = r ? r.left + r.width / 2 : window.innerWidth / 2
    const y = r ? r.top + r.height / 2 : window.innerHeight / 2
    return { ...wheelCentre(x, y, window.innerWidth, window.innerHeight), held: heldOpen }
  }
  const pick = (i: number | null) => {
    pickedRef.current = i
    setPicked(i)
  }
  const close = useCallback(() => {
    held.current = false
    pickedRef.current = null
    setPicked(null)
    setOpen(null)
  }, [])
  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => clearTimer, [])

  // a tap anywhere but the wheel and its button closes it; so does Escape
  useEffect(() => {
    if (!open || open.held) return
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

  function down(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return
    prepareSoundboard()
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, y: e.clientY }
    clearTimer()
    timer.current = setTimeout(() => {
      held.current = true
      pick(null)
      setOpen(place(true))
    }, REACTION_WHEEL.holdMs)
  }
  function move(e: React.PointerEvent<HTMLButtonElement>) {
    if (!held.current || !start.current) return
    pick(wheelSliceAt(e.clientX - start.current.x, e.clientY - start.current.y, reactions.length))
  }
  function up() {
    clearTimer()
    start.current = null
    if (held.current) {
      held.current = false
      const chosen = pickedRef.current
      if (chosen !== null && reactions[chosen]) {
        onReact(reactions[chosen])
        close()
      } else {
        // let go in the middle: the wheel stays, to be tapped
        setOpen((o) => (o ? { ...o, held: false } : o))
      }
      return
    }
    // a tap: the wheel opens, or closes when it is open
    if (open) close()
    else setOpen(place(false))
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        data-hud="chat-reactions"
        aria-label={t("chatReactions")}
        aria-expanded={!!open}
        title={t("chatReactions")}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          clearTimer()
          close()
        }}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return
          e.preventDefault()
          if (open) close()
          else setOpen(place(false))
        }}
        className={cn(
          "platform pointer-events-auto flex size-12 shrink-0 touch-none cursor-pointer items-center justify-center rounded-full border glass text-foreground select-none transition-colors hover:bg-muted motion-reduce:transition-none [-webkit-touch-callout:none]",
          open && "bg-muted",
          className,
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
            className="platform pointer-events-auto fixed z-40 font-sans"
            style={{ left: open.x, top: open.y }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          >
            <div
              aria-hidden
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border glass shadow-float"
              style={{ width: (REACTION_WHEEL.radius + REACTION_WHEEL.item / 2 + 6) * 2, height: (REACTION_WHEEL.radius + REACTION_WHEEL.item / 2 + 6) * 2 }}
            />
            {reactions.map((r, i) => {
              const { x, y } = wheelSlot(i, reactions.length)
              const on = picked === i
              return (
                <button
                  key={r.id}
                  type="button"
                  role="menuitem"
                  aria-label={reactionLabel(r, t)}
                  title={reactionLabel(r, t)}
                  onClick={() => {
                    onReact(r)
                    close()
                  }}
                  className={cn(
                    "absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-2xl transition-transform duration-150 hover:bg-muted motion-reduce:transition-none",
                    on && "scale-125 bg-muted",
                  )}
                  style={{ left: x, top: y, width: REACTION_WHEEL.item, height: REACTION_WHEEL.item }}
                >
                  {r.emoji}
                </button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
