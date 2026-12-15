"use client"

import { Html } from "@react-three/drei"
import { useFrame, useThree } from "@react-three/fiber"
import { type ReactNode, useRef } from "react"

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
  // every frame, once the point is placed: how far the panel stands past an edge of the canvas, and it is slid back by as much
  useFrame(() => {
    const panel = box.current
    if (!panel) return
    const frame = gl.domElement.getBoundingClientRect()
    const rect = panel.getBoundingClientRect()
    const left = rect.left - slide.current.x
    const top = rect.top - slide.current.y
    const x = keepInside(left, rect.width, frame.left + inset, frame.right - inset)
    const y = keepInside(top, rect.height, frame.top + inset, frame.bottom - inset)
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
