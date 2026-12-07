"use client"

import { Html } from "@react-three/drei"
import type { ReactNode } from "react"

export type OverlayAnchor = "center" | "top" | "left" | "right"

/** How the overlay is moved from the point it is pinned to, for each anchor but the middle */
const SHIFT: Record<Exclude<OverlayAnchor, "center">, string> = {
  top: "translate(-50%, 0)",
  left: "translate(0, -50%)",
  right: "translate(-100%, -50%)",
}

export type TableOverlayProps = {
  /** The point of the table the overlay is pinned to, in world units: x to the right, z toward the viewer, y up (default 0, the table) */
  at: { x: number; z: number; y?: number }
  /** Which edge of the overlay the point is: its middle (default), the middle of its top edge (it hangs under the point on the screen), or the middle of its left or right edge (it stands beside the point, to its right or to its left) */
  anchor?: OverlayAnchor
  /** What is drawn: the platform's or the game's own HTML, in the page's look (buttons, pictures), pressed with the pointer like the rest of the page */
  children: ReactNode
  /** A name for tests and the browser checks (`data-table-overlay`) */
  name?: string
}

/**
 * HTML pinned to a point of the table: a small panel of choices drawn next to what it is about (the player a piece of information is given to), which follows the point as the camera moves and stays upright and readable, at the size the page gives it whatever
 * the distance. It is above the canvas, so a press on it never reaches the table under it. For a choice whose object is on the table, press the object (`Hotspot`); this is for what has none, and must stand by the object it is about.
 */
export function TableOverlay({ at, anchor = "center", children, name }: TableOverlayProps) {
  return (
    <Html position={[at.x, at.y ?? 0, at.z]} center={anchor === "center"} zIndexRange={[30, 20]} style={{ pointerEvents: "auto" }}>
      <div data-table-overlay={name} style={anchor === "center" ? undefined : { transform: SHIFT[anchor] }}>
        {children}
      </div>
    </Html>
  )
}
