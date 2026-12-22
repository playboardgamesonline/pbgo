"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useRef } from "react"
import { createFrameMeter, FRAME_BUDGET } from "./frame-budget"

/** How long the browser has to give a lost graphics context back, in milliseconds, before the table is drawn on a new canvas */
const RESTORE_MS = 600

/**
 * What keeps the table on the screen whatever the device does with it.
 * - A phone that sends the page to the background, or a graphics card that resets, takes the canvas's context away: the table goes blank. Three draws it again when the browser gives the context back; when it does not, `onLost` asks for a new canvas.
 * - A device that cannot keep up is asked for fewer pixels (`onSlow`, `FRAME_BUDGET`).
 */
export function GraphicsGuard({ onLost, onSlow }: { onLost: () => void; onSlow: () => void }) {
  const canvas = useThree((state) => state.gl.domElement)
  const drawnAt = useRef<number | null>(null)
  const meter = useRef(createFrameMeter())

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const wait = () => {
      clearTimeout(timer)
      timer = setTimeout(onLost, RESTORE_MS)
    }
    // A hidden page is given nothing back: the wait starts when it is seen again
    const lost = () => {
      // A canvas with no context is a white box with a broken picture in its corner: what is under it, the colour of the table, stands in meanwhile
      canvas.style.visibility = "hidden"
      if (!document.hidden) return wait()
      const seen = () => {
        if (document.hidden) return
        document.removeEventListener("visibilitychange", seen)
        wait()
      }
      document.addEventListener("visibilitychange", seen)
      forget = () => document.removeEventListener("visibilitychange", seen)
    }
    let forget = () => {}
    const restored = () => {
      forget()
      clearTimeout(timer)
      canvas.style.visibility = ""
    }
    canvas.addEventListener("webglcontextlost", lost)
    canvas.addEventListener("webglcontextrestored", restored)
    return () => {
      restored()
      canvas.removeEventListener("webglcontextlost", lost)
      canvas.removeEventListener("webglcontextrestored", restored)
    }
  }, [canvas, onLost])

  useFrame((_, dt) => {
    const now = performance.now()
    drawnAt.current ??= now
    if (now - drawnAt.current < FRAME_BUDGET.settleMs) return
    if (meter.current.note(dt * 1000)) onSlow()
  })

  return null
}
