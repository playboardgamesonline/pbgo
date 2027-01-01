"use client"

import { maskCanvas, type Region } from "@pbgo/analytics/replay"
import { useThree } from "@react-three/fiber"
import { useEffect } from "react"
import { personalRegions } from "./replay-regions"

/**
 * Tells the session replays where the table shows who the players are, so that their names and their pictures are painted black before a frame leaves the browser. It costs nothing while the boards are not recorded: it is only asked for a frame that is (`captureCanvas` of `@pbgo/analytics`).
 */
export function ReplayMask() {
  const canvas = useThree((state) => state.gl.domElement)
  const scene = useThree((state) => state.scene)
  const get = useThree((state) => state.get)
  useEffect(() => {
    // A plate that has just gone from the scene is still on the canvas until the next frame is drawn: what was hidden the time before is hidden once more
    let before: Region[] = []
    return maskCanvas(canvas, () => {
      const { camera, size } = get()
      const now = personalRegions(scene, camera, size.width, size.height)
      const regions = [...now, ...before]
      before = now
      return regions
    })
  }, [canvas, scene, get])
  return null
}
