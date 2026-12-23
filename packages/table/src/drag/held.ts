import { useCallback, useRef } from "react"
import { Quaternion, Vector3 } from "three"
import { onTable, type Pose } from "../pose"

/** A point of the world */
export type Near = { x: number; y: number; z: number }

/** Where a card is drawn while it is held at the point (`x`, `z`) of the table, in its own frame, written into `out`; `home` is the pose its place gives it (`heldPose` of `Card`); `near` is the point under the pointer at the depth it was taken at (`held.near` of `useDrag`) */
export type HeldPose = (x: number, z: number, out: Pose, home: Pose, near?: Near | null) => Pose

export type TableHold = {
  /** Turns a pose of the table into the card's frame: `screen.local` of a `ScreenHand`. Default: the table's own frame */
  local?: (pose: Pose) => Pose
  /** Its size once it lies on the table, the size of the cards there */
  scale: number
  /** How high above the table it is carried */
  lift: number
  /** Which way it lies on the table (radians about the vertical axis, default 0) */
  yaw?: number
  /** Moved this much along x, z and y from the point held, in table units: a card carried with others, in the row they make */
  offset?: { x?: number; z?: number; y?: number }
}

/** How a held card moves: how far from where it was taken it is lying flat on the table, how much it leans into its motion and how far at most, and how fast that lean follows the pointer */
export const HOLD_SETTINGS = { settle: 1.6, sway: 0.09, maxSway: 0.38, swayFollow: 10, forget: 0.25 }

type Motion = { sx: number; sz: number; px: number; pz: number; vx: number; vz: number; t: number }

const axis = new Vector3()
const lean = new Quaternion()
const flat = new Quaternion()
const start = new Vector3()

function smoothstep(edge: number, value: number) {
  const k = Math.min(1, Math.max(0, value / edge))
  return k * k * (3 - 2 * k)
}

/**
 * The pose of a card that is carried over the table by the pointer, as `heldPose` of a `Card` takes it: one that leaves a hand held on the screen keeps the way it stood in the hand at first and lies down on the table as it goes away from where it was taken,
 * and while it moves it leans into its motion, its leading edge down, as a card held by a finger does; when it stops it settles flat. The pointer moves it, so it stays under it: only the way it is turned and its size follow the motion. `key` names the card,
 * whose motion is remembered from one frame to the next (a card not held for `forget` seconds starts anew).
 */
export function useTableHold(): (key: string | number, hold: TableHold) => HeldPose {
  const motions = useRef(new Map<string | number, Motion>())
  return useCallback(
    (key, hold) => (x, z, out, home, near) => {
      const S = HOLD_SETTINGS
      const now = performance.now() / 1000
      let m = motions.current.get(key)
      if (!m || now - m.t > S.forget) {
        m = { sx: x, sz: z, px: x, pz: z, vx: 0, vz: 0, t: now }
        motions.current.set(key, m)
      }
      const dt = Math.max(1 / 240, now - m.t)
      const follow = 1 - Math.exp(-dt * S.swayFollow)
      m.vx += ((x - m.px) / dt - m.vx) * follow
      m.vz += ((z - m.pz) / dt - m.vz) * follow
      m.px = x
      m.pz = z
      m.t = now

      const { offset = {} } = hold
      const pose = onTable(x + (offset.x ?? 0), z + (offset.z ?? 0), { y: hold.lift + (offset.y ?? 0), scale: hold.scale, yaw: hold.yaw ?? 0 })
      // It leans into its motion: about the line of the table across the way it goes, its leading edge down
      const speed = Math.hypot(m.vx, m.vz)
      if (speed > 1e-3) {
        axis.set(m.vz, 0, -m.vx).normalize()
        lean.setFromAxisAngle(axis, Math.min(S.maxSway, S.sway * speed))
        pose.quaternion.premultiply(lean)
      }
      // Near where it was taken it still stands as it stood in the hand, and as big; farther it lies on the table
      const k = smoothstep(S.settle, Math.hypot(x - m.sx, z - m.sz))
      // and it is carried at the depth it was taken at first, then down to the table: both points are under the pointer, so it never leaves it
      if (near) pose.position.lerpVectors(start.set(near.x + (offset.x ?? 0), near.y + (offset.y ?? 0), near.z + (offset.z ?? 0)), pose.position, k)
      const seen = hold.local ? hold.local(pose) : pose
      out.position.copy(seen.position)
      flat.copy(seen.quaternion)
      out.quaternion.copy(home.quaternion).slerp(flat, k)
      out.scale = home.scale + (seen.scale - home.scale) * k
      return out
    },
    [],
  )
}

