"use client"

import { cubicBezier } from "@pbgo/core/components/game/easing"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import { type ShaderMaterial, Vector2 } from "three"
import type { CameraSettings } from "../table/camera"
import { MOTION, motionDt } from "../motion/motion"
import { glideCamera } from "./camera-glide"
import { TRANSITIONS } from "./settings"

const travel = cubicBezier(...MOTION.travel.curve)

/** Where the camera looks for the end of a game: the winners' place when they sit together (`TRANSITIONS.end.together`), else nowhere new (null) */
export function winnersFocus(places: readonly { x: number; z: number }[], together: number = TRANSITIONS.end.together): { x: number; z: number } | null {
  if (places.length === 0) return null
  const far = places.some((a) => places.some((b) => Math.hypot(a.x - b.x, a.z - b.z) > together))
  if (far) return null
  return { x: places.reduce((sum, p) => sum + p.x, 0) / places.length, z: places.reduce((sum, p) => sum + p.z, 0) / places.length }
}

/**
 * The camera of the end of a game: it glides from where it was to look at `to` (the winners' place, `winnersFocus`), a little closer, along the kit's travel curve, and back when `to` turns null. It writes into `camera.current`, the settings the table
 * reads on every frame, from `base`, the settings the board gives. Nothing moves when `TRANSITIONS.end.camera` is off, or for a visitor who asks for less motion.
 */
export function WinnerCamera({ camera, base, to }: { camera: { readonly current: CameraSettings }; base: CameraSettings; to: { x: number; z: number } | null }) {
  const reduced = usePrefersReducedMotion()
  const state = useRef({ u: 0 })
  useFrame((_, dt) => {
    const s = TRANSITIONS.end
    const on = !!to && s.camera && !reduced
    const step = motionDt(dt) / Math.max(0.05, s.cameraDuration)
    state.current.u = Math.min(1, Math.max(0, state.current.u + (on ? step : -step)))
    const k = travel(state.current.u)
    const goal = to ?? { x: base.targetX, z: base.targetZ }
    glideCamera(camera.current, base, goal, k, s.cameraZoom)
  })
  return null
}

const VERTEX = /* glsl */ `
varying vec2 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`
const FRAGMENT = /* glsl */ `
varying vec2 vWorld;
uniform vec2 uAt[4];
uniform int uCount;
uniform float uRadius;
uniform float uDim;
void main() {
  float d = 1e5;
  for (int i = 0; i < 4; i++) {
    if (i < uCount) d = min(d, distance(vWorld, uAt[i]));
  }
  float a = uDim * smoothstep(uRadius, uRadius * 1.7, d);
  if (a < 0.003) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}
`

/** The table darkens around the winners' places (up to four), in soft circles, coming in and going out with the camera (`TRANSITIONS.end.dim`). Over the felt and the cards lying there, under the celebration */
export function TableSpot({ at, radius = 3.5 }: { at: readonly { x: number; z: number }[] | null; radius?: number }) {
  const material = useRef<ShaderMaterial>(null)
  const state = useRef<{ u: number; places: { x: number; z: number }[] }>({ u: 0, places: [] })
  const uniforms = useMemo(() => ({ uAt: { value: Array.from({ length: 4 }, () => new Vector2()) }, uCount: { value: 0 }, uRadius: { value: radius }, uDim: { value: 0 } }), [radius])
  useFrame((_, dt) => {
    const m = material.current
    if (!m) return
    const s = TRANSITIONS.end
    const on = !!at && at.length > 0
    if (on) state.current.places = at.slice(0, 4)
    const step = motionDt(dt) / Math.max(0.05, s.cameraDuration)
    state.current.u = Math.min(1, Math.max(0, state.current.u + (on ? step : -step)))
    const points = m.uniforms.uAt!.value as Vector2[]
    state.current.places.forEach((p, i) => points[i]!.set(p.x, p.z))
    m.uniforms.uCount!.value = state.current.places.length
    m.uniforms.uRadius!.value = radius
    m.uniforms.uDim!.value = s.dim * travel(state.current.u)
    m.visible = state.current.u > 0
  })
  return (
    // Left out of the share photo, which shows the whole table in its light
    <mesh userData={{ hiddenInPhoto: true }} position={[0, 0.25, 0]} rotation-x={-Math.PI / 2} renderOrder={50} raycast={() => null}>
      <planeGeometry args={[200, 200]} />
      <shaderMaterial ref={material} vertexShader={VERTEX} fragmentShader={FRAGMENT} uniforms={uniforms} transparent depthWrite={false} depthTest={false} />
    </mesh>
  )
}
