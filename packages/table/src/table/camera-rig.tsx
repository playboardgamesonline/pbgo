"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { PerspectiveCamera } from "three"
import { boardAside } from "@pbgo/core/lib/rail"
import { ENTRANCE } from "../debug/overrides"
import { CAMERA_INTRO, type CameraIntro, type CameraSettings, aspectScale, centreInBoard, introRest, placeCamera } from "./camera"

export type CameraRigProps = {
  /** Where the camera looks from. Read on every frame, so a game can change it live */
  settings: CameraSettings
  /** The entrance, read on every frame too (default `CAMERA_INTRO`) */
  intro?: CameraIntro
  /** Plays the entrance, from the moment this turns true (default true): false holds the camera on its settings */
  playIntro?: boolean
  /** The entrance is on its way but waits (default false): the camera stands at the first frame of it until this turns false, and the entrance plays from there. Only means something with `playIntro` */
  held?: boolean
  /** How wide the column of information over the right of the canvas is, in pixels (default 0): the board stands a hair to the left of the middle (`boardAside`), and the table goes on under the column */
  rail?: number
}

/** Puts the camera where the settings say on every frame: backed off on a narrow screen, with the entrance on top while it plays */
export function CameraRig({ settings, intro = CAMERA_INTRO, playIntro = true, held = false, rail = 0 }: CameraRigProps) {
  const startedAt = useRef<number | null>(null)
  const replays = useRef(ENTRANCE.replays)

  useFrame((state) => {
    const now = performance.now()
    // The debug panel asked for the entrance again: it begins anew on this frame
    if (replays.current !== ENTRANCE.replays) {
      replays.current = ENTRANCE.replays
      startedAt.current = null
    }
    if (!playIntro || held) startedAt.current = null
    else if (startedAt.current === null) startedAt.current = now
    const camera = state.camera as PerspectiveCamera
    const board = Math.max(1, state.size.width - boardAside(rail, state.size.width))
    centreInBoard(camera, board, state.size.width, state.size.height)
    placeCamera(camera, settings, {
      distanceScale: aspectScale(board / state.size.height),
      rest: introRest(intro, startedAt.current, now, playIntro && held),
      intro,
    })
  })

  return null
}
