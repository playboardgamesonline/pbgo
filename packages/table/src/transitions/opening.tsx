"use client"

import { cubicBezier } from "@pbgo/core/components/game/easing"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame } from "@react-three/fiber"
import { type ReactNode, useEffect, useMemo, useRef } from "react"
import { CanvasTexture, type Group, type Material, type Mesh, Plane, SRGBColorSpace, type Texture, Vector3 } from "three"
import { MOTION, motionDt } from "../motion/motion"
import type { CameraIntro } from "../table/camera"
import { dropPlan } from "./pack"
import { TRANSITIONS } from "./settings"

const travel = cubicBezier(...MOTION.travel.curve)
const noRaycast = () => null
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

type Opening = typeof TRANSITIONS.opening

/** The camera's entrance of the opening (`CameraRig`'s `intro`): from far, turning round the table and closing in, read from `TRANSITIONS.opening` */
export function openingIntro(s: Opening = TRANSITIONS.opening): CameraIntro {
  return { enabled: s.cameraDuration > 0, duration: s.cameraDuration, zoom: s.cameraZoom, rotate: s.cameraRotate, tilt: s.cameraTilt }
}

export type OpeningTimes = {
  /** When the camera starts to come in (the start screen gone), and when it is still */
  camera: number
  still: number
  /** When the first card of the draw pile starts to fall, and when the last one lies */
  pile: number
  pileEnd: number
  /** When the mat starts to unroll (none: the game has no mat) */
  mat: number | null
  /** When each name starts to come out of the cloth, then each token */
  names: number[]
  tokens: number[]
  /** Everything in place and the camera still */
  ready: number
  /** The first card dealt */
  deal: number
}

/**
 * When each thing of the opening happens, in seconds from the moment the start screen starts to go: the camera, the draw pile, the mat, the names and the tokens all start while the camera comes in, and the deal waits for all of them and for
 * the camera to be still. Pure: the board and the lab read the same times
 */
export function openingTimes({ names, pile, mat = false, tokens = 0 }: { names: number; pile: number; mat?: boolean; tokens?: number }, s: Opening = TRANSITIONS.opening): OpeningTimes {
  const camera = s.hold
  const still = camera + s.cameraDuration
  const pileAt = camera + s.pileDelay
  const pileEnd = pile > 0 ? pileAt + dropPlan(pile, { x: 0, z: 0 }, s).length : pileAt
  const matAt = mat ? camera + s.matDelay : null
  const nameAt = Array.from({ length: names }, (_, i) => camera + s.nameDelay + i * s.nameStep)
  const tokenAt = Array.from({ length: tokens }, (_, i) => camera + s.nameDelay + (names + i * 0.5) * s.nameStep)
  const lastOut = [...nameAt, ...tokenAt].reduce((most, at) => Math.max(most, at + s.nameRise), 0)
  const ready = Math.max(still, pileEnd, matAt === null ? 0 : matAt + s.unroll, lastOut)
  return { camera, still, pile: pileAt, pileEnd, mat: matAt, names: nameAt, tokens: tokenAt, ready, deal: ready + s.gap }
}

/** A clock that starts over each time `play` goes up, `delay` seconds late: the share of `duration` that has passed (0 before it starts and while `play` is 0, which leaves things as they are: 1) */
function useShare(play: number, delay: number, duration: number) {
  const reduced = usePrefersReducedMotion()
  const clock = useRef({ last: 0, t: Infinity })
  return (dt: number) => {
    const c = clock.current
    if (play > 0 && play !== c.last) {
      c.last = play
      c.t = reduced ? Infinity : 0
    }
    c.t += motionDt(dt)
    return clamp01((c.t - delay) / Math.max(0.01, duration))
  }
}

const below = new Plane(new Vector3(0, 1, 0), 0)
type Faded = Material & { opacity: number; transparent: boolean; userData: { emergeOpacity?: number } }

export type EmergeProps = {
  /** The middle of what comes out, on the table: it turns about it */
  at: { x: number; z: number }
  /** A count that goes up: each new value sinks it under the cloth and brings it out again; 0 leaves it lying */
  play: number
  /** Seconds after `play` goes up, and the seconds it takes */
  delay: number
  duration: number
  children: ReactNode
}

/**
 * Something lying on the table (a name, a token) that comes out of the cloth at the opening: it rises through the table standing up, facing the viewer, and lies down in its place, fading in. What is still under the table is not drawn. For a
 * visitor who asks for less motion, it is there at once
 */
export function Emerge({ at, play, delay, duration, children }: EmergeProps) {
  const outer = useRef<Group>(null)
  const inner = useRef<Group>(null)
  const share = useShare(play, delay, duration)
  useFrame((state, dt) => {
    state.gl.localClippingEnabled = true
    const u = share(dt)
    const g = outer.current
    const content = inner.current
    if (!g || !content) return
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

export type MatUnrollProps = {
  /** The game's own board or mat: its picture, lying with its top on the far side of the table */
  picture: HTMLImageElement
  /** Turns the picture a quarter turn (a tall picture laid across the table) */
  turned?: boolean
  /** Its middle on the table and its size, in world units: it unrolls along `depth`, from the far side toward the viewer */
  at: { x: number; z: number }
  width: number
  depth: number
  /** The colour of the back of the mat, seen on the roll */
  roll: string
  play: number
  delay: number
  duration: number
}

/** The picture drawn on a canvas, turned a quarter turn when asked: the texture of the mat */
function matTexture(picture: HTMLImageElement, turned: boolean): Texture {
  const canvas = document.createElement("canvas")
  const w = picture.naturalWidth || picture.width
  const h = picture.naturalHeight || picture.height
  canvas.width = turned ? h : w
  canvas.height = turned ? w : h
  const g = canvas.getContext("2d")!
  if (turned) {
    g.translate(h, 0)
    g.rotate(Math.PI / 2)
  }
  g.drawImage(picture, 0, 0, w, h)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/**
 * The game's mat, which unrolls at the opening where the game has one (Courtisans' table, Hanabi's board): rolled up on the far side, it comes toward the viewer, the roll thinner as it goes, the picture uncovered as it would be (never
 * stretched). For a visitor who asks for less motion, it lies there at once. What lies on it lies above it: it is a hair above the table
 */
export function MatUnroll({ picture, turned = false, at, width, depth, roll: rollColor, play, delay, duration }: MatUnrollProps) {
  const texture = useMemo(() => matTexture(picture, turned), [picture, turned])
  useEffect(() => () => texture.dispose(), [texture])
  const cloth = useRef<Mesh>(null)
  const roll = useRef<Mesh>(null)
  const share = useShare(play, delay, duration)
  const thick = Math.min(0.3, depth * 0.04)
  useFrame((_, dt) => {
    const u = travel(share(dt))
    const shown = Math.max(0.0001, u)
    texture.repeat.set(1, shown)
    texture.offset.set(0, 1 - shown)
    const c = cloth.current
    if (c) {
      c.scale.set(1, shown, 1)
      c.position.set(at.x, 0.004, at.z - depth / 2 + (depth * shown) / 2)
    }
    const r = roll.current
    if (r) {
      const radius = thick * Math.sqrt(1 - u) + 0.015
      r.visible = u < 0.999
      r.scale.set(radius, 1, radius)
      r.position.set(at.x, 0.004 + radius, at.z - depth / 2 + depth * u)
    }
  })
  return (
    <>
      <mesh ref={cloth} rotation-x={-Math.PI / 2} raycast={noRaycast} renderOrder={-1}>
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh ref={roll} rotation-z={Math.PI / 2} raycast={noRaycast}>
        <cylinderGeometry args={[1, 1, width, 32]} />
        <meshBasicMaterial color={rollColor} toneMapped={false} />
      </mesh>
    </>
  )
}
