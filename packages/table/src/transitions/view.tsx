"use client"

import { useFrame } from "@react-three/fiber"
import { createContext, type ReactNode, useContext, useRef } from "react"
import type { Group } from "three"

/** How far the camera has turned round the table from the board's own view, written on every frame by the camera of the end of the game (`WinnerCamera`) */
export type TableView = {
  /** How much of the way it has gone, 0 to 1 */
  k: number
  /** How far it has turned, in radians */
  turn: number
}

/** The view of a table before its end */
export const tableView = (): TableView => ({ k: 0, turn: 0 })

/** Writes how far the camera is on its way */
export function turnView(view: TableView, k: number, turn: number): void {
  view.k = k
  view.turn = turn
}

/** How far the camera turns round the table in the end, in radians: 0 until the game ends. Known from the start of the move, where `TableView` says how far it is */
export const TurnContext = createContext(0)
export const ViewContext = createContext<TableView | null>(null)

/** The view of the table around, null outside a `Table` */
export const useTableView = (): TableView | null => useContext(ViewContext)

/**
 * What is written flat on the table to be read from the board's own view (the points a board counts on it) keeps reading upright on the screen while the camera turns to the winners: it turns with the camera, about its own place
 */
export function Upright({ position, children }: { position?: [number, number, number]; children: ReactNode }) {
  const view = useTableView()
  const group = useRef<Group>(null)
  useFrame(() => {
    if (group.current && view) group.current.rotation.y = view.turn
  })
  return (
    <group ref={group} position={position}>
      {children}
    </group>
  )
}

/** Where a plate stands in the frame of its seat, and its turn about its middle, in radians */
export type PlatePlace = { x: number; z: number; turn: number }

/** The plate between the place `from` it has in the board's view and the place `to` it is read from once the camera has turned */
export function PlateTurn({ from, to, children }: { from: PlatePlace; to: PlatePlace; children: ReactNode }) {
  const view = useTableView()
  const group = useRef<Group>(null)
  useFrame(() => {
    const g = group.current
    if (!g) return
    const k = to === from ? 0 : (view?.k ?? 0)
    g.position.set(from.x + (to.x - from.x) * k, 0, from.z + (to.z - from.z) * k)
    g.rotation.y = from.turn + (to.turn - from.turn) * k
  })
  return (
    <group ref={group} position={[from.x, 0, from.z]} rotation-y={from.turn}>
      {children}
    </group>
  )
}
