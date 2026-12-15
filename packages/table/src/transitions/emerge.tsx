"use client"

import { cubicBezier } from "@pbgo/core/components/game/easing"
import { useFrame } from "@react-three/fiber"
import { type ReactNode, useRef } from "react"
import { type Group, type Material, type Mesh, Plane, Vector3 } from "three"
import { MOTION } from "../motion/motion"

const travel = cubicBezier(...MOTION.travel.curve)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

const below = new Plane(new Vector3(0, 1, 0), 0)
type Faded = Material & { opacity: number; userData: { emergeOpacity?: number; emergeTransparent?: boolean } }

/**
 * What comes out of the cloth: it rises through the table standing up, facing the viewer, and lies down in its place, fading in. What is still under the table is not drawn. `share` says, on every frame, how far it has come (0 under the table, 1
 * lying in its place)
 */
export function EmergeBody({ at, share, children }: { at: { x: number; z: number }; share: (dt: number) => number; children: ReactNode }) {
  const outer = useRef<Group>(null)
  const inner = useRef<Group>(null)
  const last = useRef(-1)
  useFrame((state, dt) => {
    const u = share(dt)
    const g = outer.current
    const content = inner.current
    if (!g || !content) return
    if (u === last.current && u === 1) return
    last.current = u
    state.gl.localClippingEnabled = true
    const rise = travel(clamp01(u / 0.65))
    const lay = travel(u)
    g.position.set(at.x, -0.7 * (1 - rise), at.z)
    g.rotation.x = 1.25 * (1 - lay)
    const moving = u < 1
    content.traverse((child) => {
      const material = (child as Mesh).material as Faded | Faded[] | undefined
      if (!material) return
      for (const one of Array.isArray(material) ? material : [material]) {
        one.userData.emergeOpacity ??= one.opacity
        one.userData.emergeTransparent ??= one.transparent
        // a solid material is see-through while it fades in, then solid again
        if (one.transparent !== (moving || one.userData.emergeTransparent)) {
          one.transparent = moving || one.userData.emergeTransparent
          one.needsUpdate = true
        }
        one.opacity = one.userData.emergeOpacity * clamp01(u * 2.2)
        one.clippingPlanes = moving ? [below] : null
      }
    })
  })
  return (
    <group ref={outer} position={[at.x, 0, at.z]}>
      <group ref={inner} position={[-at.x, 0, -at.z]}>
        {children}
      </group>
    </group>
  )
}

