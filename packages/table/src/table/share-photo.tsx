"use client"

import { setPhotoCapture, setTableCapture } from "@pbgo/core/lib/photo"
import { useThree } from "@react-three/fiber"
import { useEffect } from "react"
import { type Camera, type Object3D, PerspectiveCamera, type Scene, Vector2, type WebGLRenderer } from "three"
import { type CameraSettings, placeCamera } from "./camera"

type Still = {
  gl: WebGLRenderer
  scene: Scene
  /** The live camera, whose view is drawn again once the photo is taken */
  camera: Camera
  settings: CameraSettings
  /** In CSS pixels; the picture has `density` pixels to each */
  width: number
  height: number
  density?: number
  /** What is left out of the photo */
  hide: (object: Object3D) => boolean
}

/** The scene seen by a camera of its own, at the size asked for, without what `hide` leaves out; the canvas is left as it was */
function takeStill({ gl, scene, camera, settings, width, height, density = 1, hide }: Still): HTMLCanvasElement {
  // The photo sees as near and as far as the live camera does
  const { near, far } = camera as PerspectiveCamera
  const photo = new PerspectiveCamera(settings.fov, width / height, near, far)
  placeCamera(photo, settings)
  photo.updateMatrixWorld()

  const masks: Object3D[] = []
  scene.traverse((o) => {
    if (o.visible && hide(o)) masks.push(o)
  })
  masks.forEach((o) => (o.visible = false))

  const size = gl.getSize(new Vector2())
  const dpr = gl.getPixelRatio()
  const output = document.createElement("canvas")
  output.width = Math.round(width * density)
  output.height = Math.round(height * density)
  try {
    gl.setPixelRatio(density)
    gl.setSize(width, height, false)
    gl.render(scene, photo)
    output.getContext("2d")!.drawImage(gl.domElement, 0, 0, output.width, output.height)
  } finally {
    masks.forEach((o) => (o.visible = true))
    gl.setPixelRatio(dpr)
    gl.setSize(size.x, size.y, false)
    gl.render(scene, camera)
  }
  return output
}

export type SharePhotoProps = {
  /** Where the photo is taken from. Read when the photo is taken, so a game can change it live */
  settings: CameraSettings
}

/** Registers the table's photo for the share card of the game over: the table seen by its own camera, at the size asked for. Anything with `userData.hiddenInPhoto` set is left out of it */
export function SharePhoto({ settings }: SharePhotoProps) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)

  useEffect(
    () => setPhotoCapture((width, height) => takeStill({ gl, scene, camera, settings, width, height, hide: (o) => Boolean(o.userData.hiddenInPhoto) })),
    [gl, scene, camera, settings],
  )

  return null
}

/** What draws something: hidden one by one, since a group that holds the table may hold the cards too */
const DRAWN = ["isMesh", "isLine", "isPoints", "isSprite"] as const
const draws = (object: Object3D) => DRAWN.some((kind) => kind in object)

/** The mark of the meshes that are the table itself (`Surface`), the only ones left in the picture of the table */
export const TABLE_ITSELF = { tableItself: true } as const

/** How light the middle of a picture is, 0 to 1: its half in width and height drawn as one small square, whose channels are averaged as the eye weighs them */
function lightOf(still: HTMLCanvasElement): number {
  const small = document.createElement("canvas")
  small.width = small.height = 8
  const ctx = small.getContext("2d")!
  ctx.drawImage(still, still.width / 4, still.height / 4, still.width / 2, still.height / 2, 0, 0, 8, 8)
  const { data } = ctx.getImageData(0, 0, 8, 8)
  let sum = 0
  for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!
  return sum / (data.length / 4) / 255
}

/** The most pixels to a CSS pixel in the picture of the table */
const TABLE_DENSITY = 2

/**
 * Registers the picture of the table for the end screen (`setTableCapture`): what the window shows from the seat of the viewer, with nothing on the table. `look` says what the table looks like: another one is another picture
 */
export function TablePhoto({ settings, look }: { settings: CameraSettings; look: string }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)

  useEffect(
    () =>
      setTableCapture(() => {
        const { x: width, y: height } = gl.getSize(new Vector2())
        if (!width || !height) return null
        const density = Math.min(TABLE_DENSITY, window.devicePixelRatio || 1)
        const still = takeStill({ gl, scene, camera, settings, width, height, density, hide: (o) => draws(o) && !o.userData.tableItself })
        return { url: still.toDataURL("image/jpeg", 0.92), width, height, light: lightOf(still) }
      }),
    [gl, scene, camera, settings, look],
  )

  return null
}
