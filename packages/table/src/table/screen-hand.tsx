"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react"
import { type Camera, type Group, Matrix4, type PerspectiveCamera, Quaternion, Vector3 } from "three"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useSettingsVersion } from "../debug/settings"
import type { Pose } from "../pose"
import { SCREEN_HAND_SETTINGS, type ScreenHandSettings, type ScreenView, screenViewOf } from "./screen-hand-layout"

/** What a screen hand tells what it draws: where the edges of the picture are in its own frame, and how to say a place of the table in that frame */
export type ScreenHandView = ScreenView & {
  /** A pose on the table, in the world, as the hand's frame sees it, for a card that comes in from there (`enter` of a `Zone`) or goes there: the frame moves with the camera, so a place of the table is only the same place in it for a moment */
  local: (pose: Pose) => Pose
}

const inverse = new Matrix4()
const placed = new Matrix4()
const scale = new Vector3()

/** A pose of the world in the frame of the camera */
function inCameraFrame(camera: Camera, pose: Pose): Pose {
  camera.updateMatrixWorld()
  inverse.copy(camera.matrixWorld).invert()
  placed.compose(pose.position, pose.quaternion, scale.setScalar(pose.scale)).premultiply(inverse)
  const local: Pose = { position: new Vector3(), quaternion: new Quaternion(), scale: 1, ...(pose.delay === undefined ? {} : { delay: pose.delay }) }
  placed.decompose(local.position, local.quaternion, scale)
  local.scale = scale.x
  return local
}

/** Where the pointer is over the canvas, from -1 to 1 across it and from -1 at the bottom to 1 at the top */
export type ScreenPointer = { x: number; y: number }

/**
 * The frame of a hand held at the bottom left of the screen, as Courtisans does it: a frame that follows the camera, so that what is laid in it keeps its place on the screen whatever the window, the entrance of the camera and the view. `children` is given the `ScreenHandView`
 * (where the edges of the picture are in the frame, and `local`, which puts a place of the table in it) and lays the cards there, with `screenHandLayout` for the slots. The cards are a `Zone` like any other, so they glide, fly and glow as cards of the table do, and a card that goes to
 * the table flies from where it was on the screen. It is not in the share photo.
 */
/** Where the hint of a card stands above a hand held on the screen, from the bottom of the picture, as a share of its height (`--card-hint-bottom` of core's `CardHintHost`): just above the top of a hand whose cards are not picked */
export const CARD_HINT_BOTTOM = 0.31

export function ScreenHand({
  settings = SCREEN_HAND_SETTINGS,
  picks = false,
  onFrame,
  children,
}: {
  settings?: ScreenHandSettings
  /** The cards of this hand are picked, and rise by `lift` (`picked` of `screenHandLayout`): the hint of the card picked stands that much higher, clear of it */
  picks?: boolean
  /** Called on every frame, once the frame has gone to the camera, with its view and where the pointer is: for poses that depend on the camera and the pointer together, such as a card that leans toward the pointer or one that rests on the table while the camera moves. It changes the poses its cards are given in place, and the cards read them on their own frame */
  onFrame?: (view: ScreenHandView, pointer: ScreenPointer) => void
  children: (view: ScreenHandView) => ReactNode
}) {
  useSettingsVersion()
  const still = usePrefersReducedMotion()
  const camera = useThree((three) => three.camera)
  const group = useRef<Group>(null)
  const [view, setView] = useState<ScreenHandView | null>(null)
  const local = useCallback((pose: Pose) => inCameraFrame(camera, pose), [camera])
  useEffect(() => {
    if (!picks) return
    const root = document.documentElement.style
    root.setProperty("--card-hint-bottom", `${((CARD_HINT_BOTTOM + 0.02 + (settings.lift * settings.size) / 2) * 100).toFixed(1)}%`)
    return () => void root.removeProperty("--card-hint-bottom")
  }, [picks, settings.lift, settings.size])
  useFrame(({ pointer }) => {
    const g = group.current
    if (!g) return
    // The camera has been put where it stands this frame (the rig runs first): the frame goes there, and the picture's edges are read from its lens
    camera.updateMatrixWorld()
    g.position.copy(camera.position)
    g.quaternion.copy(camera.quaternion)
    // The edges are the board's: with a column of information beside it the lens sees more of the table at the right (`centreInBoard`), and the hand keeps to the board
    const { projectionMatrix, aspect } = camera as PerspectiveCamera
    const m11 = projectionMatrix.elements[5]!
    const next = screenViewOf({ m00: m11 / aspect, m11 }, settings.distance)
    const changed = !view || Math.abs(next.halfWidth - view.halfWidth) > 1e-3 || Math.abs(next.halfHeight - view.halfHeight) > 1e-3 || next.distance !== view.distance || view.still !== still
    const current = changed || !view ? { ...next, still, local } : view
    if (changed) setView(current)
    onFrame?.(current, pointer)
  })
  return (
    <group ref={group} userData={{ hiddenInPhoto: true }}>
      {view && children(view)}
    </group>
  )
}
