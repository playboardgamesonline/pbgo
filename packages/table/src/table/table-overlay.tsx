"use client"

import { Html } from "@react-three/drei"
import { useFrame, useThree } from "@react-three/fiber"
import { type ReactNode, useContext, useRef } from "react"
import { type Box, isTurned } from "@pbgo/core/lib/phone-turn"
import { RailContext } from "@pbgo/core/lib/use-rail"

export type OverlayAnchor = "center" | "top" | "bottom" | "left" | "right"

/** How the overlay is moved from the point it is pinned to, for each anchor but the middle */
const SHIFT: Record<Exclude<OverlayAnchor, "center">, string> = {
  top: "translate(-50%, 0)",
  bottom: "translate(-50%, -100%)",
  left: "translate(0, -50%)",
  right: "translate(-100%, -50%)",
}

export type TableOverlayProps = {
  /** The point of the table the overlay is pinned to, in world units: x to the right, z toward the viewer, y up (default 0, the table) */
  at: { x: number; z: number; y?: number }
  /** Which edge of the overlay the point is: its middle (default), the middle of its top edge (it hangs under the point on the screen), the middle of its bottom edge (it stands over the point), or the middle of its left or right edge (it stands beside the point, to its right or to its left) */
  anchor?: OverlayAnchor
  /** What is drawn: the platform's or the game's own HTML, in the page's look (buttons, pictures), pressed with the pointer like the rest of the page */
  children: ReactNode
  /** A name for tests and the browser checks (`data-table-overlay`) */
  name?: string
  /** The room, in pixels, kept between the overlay and the edges of the canvas: an overlay pinned near an edge is slid back inside it rather than cut off (default 12) */
  inset?: number
  /** The overlay only shows something and takes no pointer, so the table under it keeps the hover and the press (default false) */
  passive?: boolean
}

/**
 * HTML pinned to a point of the table: a small panel of choices drawn next to what it is about (the player a piece of information is given to), which follows the point as the camera moves and stays upright and readable, at the size the page gives it whatever
 * the distance. It is above the canvas, so a press on it never reaches the table under it. For a choice whose object is on the table, press the object (`Hotspot`); this is for what has none, and must stand by the object it is about.
 */
export function TableOverlay({ at, anchor = "center", children, name, inset = 12, passive = false }: TableOverlayProps) {
  const box = useRef<HTMLDivElement>(null)
  const slide = useRef({ x: 0, y: 0 })
  const gl = useThree((state) => state.gl)
  const rail = useContext(RailContext)
  // every frame, once the point is placed: how far the panel stands past an edge of the canvas, and it is slid back by as much
  useFrame(() => {
    const panel = box.current
    if (!panel) return
    // the board's part of the canvas: the column of information beside it is not the overlay's (a turned phone has none)
    const { left, top, width, height } = gl.domElement.getBoundingClientRect()
    const { x, y } = slideInside({ left, top, width: width - rail, height }, panel.getBoundingClientRect(), slide.current, inset, isTurned())
    if (x === slide.current.x && y === slide.current.y) return
    slide.current = { x, y }
    panel.style.translate = `${x}px ${y}px`
  })
  return (
    <Html position={[at.x, at.y ?? 0, at.z]} center={anchor === "center"} zIndexRange={[30, 20]} style={{ pointerEvents: passive ? "none" : "auto" }}>
      <div ref={box} data-table-overlay={name} style={anchor === "center" ? undefined : { transform: SHIFT[anchor] }}>
        {children}
      </div>
    </Html>
  )
}

/** How far a span that starts at `start` and is `size` long has to move to lie between `min` and `max`, in pixels: 0 when it does, toward the middle when it is longer than the room */
export function keepInside(start: number, size: number, min: number, max: number): number {
  if (size >= max - min) return Math.round(min + (max - min - size) / 2 - start)
  if (start < min) return Math.round(min - start)
  if (start + size > max) return Math.round(max - size - start)
  return 0
}

/**
 * The slide that keeps a panel inside the canvas, in the frame of the screen the panel is drawn in, which is the one its `translate` moves it in. `frame` and `rect` are what `getBoundingClientRect()` gives, the boxes as the page
 * shows them, and `slide` the one the panel has now. A phone held upright draws the screen a quarter turn clockwise (`lib/phone-turn` of core): the page's boxes are then brought into the turned frame first (the screen's left is
 * the page's top, its top the page's right), else a slide read on the page and applied in the screen would go a quarter off, and the panel would chase its own correction round and round, frame after frame.
 */
export function slideInside(frame: Box, rect: Box, slide: { x: number; y: number }, inset: number, turned: boolean): { x: number; y: number } {
  const local = turned
    ? { left: rect.top - frame.top, top: frame.left + frame.width - (rect.left + rect.width), width: rect.height, height: rect.width, across: frame.height, down: frame.width }
    : { left: rect.left - frame.left, top: rect.top - frame.top, width: rect.width, height: rect.height, across: frame.width, down: frame.height }
  return {
    x: keepInside(local.left - slide.x, local.width, inset, local.across - inset),
    y: keepInside(local.top - slide.y, local.height, inset, local.down - inset),
  }
}
