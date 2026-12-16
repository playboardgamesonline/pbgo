"use client"

import { SmilePlusIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@pbgo/ui/utils"
import { REACTION_ARC, arcRadius, arcReactions, arcSliceAt, arcSlot } from "../../lib/reaction-wheel"
import { prepareSoundboard, reactionLabel, type Reaction } from "../../lib/soundboard"
import { useText } from "../skin-provider"

type Open = { x: number; y: number; radius: number; held: boolean }

/**
 * The round button of the reactions of the compact chat, and the arc of reactions it opens around itself, from its left to above it (`lib/reaction-wheel`). Held, the arc opens under the finger and the reaction the finger slides
 * toward is sent when it lets go, the way a game's wheel of pings works; tapped, the arc opens and stays until a reaction or anywhere else is tapped. A window with little room above the button draws a smaller arc (`arcRadius`).
 */
export function ReactionWheelButton({ reactions: all, onReact, className }: { reactions: Reaction[]; onReact: (reaction: Reaction) => void; className?: string }) {
  const reactions = useMemo(() => arcReactions(all), [all])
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
    return { x, y, radius: arcRadius(x, y), held: heldOpen }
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
    }, REACTION_ARC.holdMs)
  }
  function move(e: React.PointerEvent<HTMLButtonElement>) {
    if (!held.current || !start.current) return
    pick(arcSliceAt(e.clientX - start.current.x, e.clientY - start.current.y, reactions.length))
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
          "platform pointer-events-auto flex size-12 shrink-0 touch-none shadow-float cursor-pointer items-center justify-center rounded-full border glass text-foreground select-none transition-colors hover:bg-muted motion-reduce:transition-none [-webkit-touch-callout:none]",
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
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 1, transition: { duration: 0.2 } }}
          >
            {reactions.map((r, i) => {
              const { x, y } = arcSlot(i, reactions.length, open.radius)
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
                    "absolute flex cursor-pointer items-center justify-center rounded-full border glass text-xl shadow-float hover:bg-muted",
                    on && "bg-muted",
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
    </>
  )
}
