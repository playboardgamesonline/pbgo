"use client"

import { type PhotoRoom, setPhotoCapture, setTableCapture } from "@pbgo/core/lib/photo"
import { useThree } from "@react-three/fiber"
import { useEffect } from "react"
import { type Camera, type Object3D, PerspectiveCamera, type Scene, Vector2, type WebGLRenderer } from "three"
import { aspectScale, type CameraSettings, placeCamera } from "./camera"
import { contentBox, frameIn } from "./photo-frame"

type Still = {
  gl: WebGLRenderer
  scene: Scene
  /** The live camera, whose view is drawn again once the photo is taken */
  camera: Camera
  settings: CameraSettings
  width: number
  height: number
  /** Where what lies on the table is to stand in the photo, in pixels: the photo is framed so that it is centred there and fits; as the board shows it by default */
  room?: PhotoRoom
  /** What is left out of the photo */
  hide: (object: Object3D) => boolean
}

/** The scene seen by a camera of its own, at the size asked for, without what `hide` leaves out; the canvas is left as it was */
function takeStill({ gl, scene, camera, settings, width, height, room, hide }: Still): HTMLCanvasElement {
  // The photo sees as near and as far as the live camera does
  const { near, far } = camera as PerspectiveCamera
  const photo = new PerspectiveCamera(settings.fov, width / height, near, far)
  placeCamera(photo, settings, { distanceScale: aspectScale(width / height) })
  photo.updateMatrixWorld()

  const masks: Object3D[] = []
  scene.traverse((o) => {
    if (o.visible && hide(o)) masks.push(o)
  })
  masks.forEach((o) => (o.visible = false))
  if (room) frameIn(photo, contentBox(scene, photo, settings.distance), width, height, room)

  const size = gl.getSize(new Vector2())
  const dpr = gl.getPixelRatio()
  const output = document.createElement("canvas")
  output.width = width
  output.height = height
  try {
    gl.setPixelRatio(1)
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
  /** The camera of the board: the photo is what the players had in front of them. Read when the photo is taken */
  settings: CameraSettings
}

/** Registers the table's photo for the share card of the game over: the table seen from where the board is, at the size asked for, with what lies on it centred in the room asked for. Anything with `userData.hiddenInPhoto` set is left out of it */
export function SharePhoto({ settings }: SharePhotoProps) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)

  useEffect(
    () => setPhotoCapture((width, height, room) => takeStill({ gl, scene, camera, settings, width, height, room, hide: (o) => Boolean(o.userData.hiddenInPhoto) })),
    [gl, scene, camera, settings],
  )

  return null
}

/** What draws something: hidden one by one, since a group that holds the table may hold the cards too */
const DRAWN = ["isMesh", "isLine", "isPoints", "isSprite"] as const
const draws = (object: Object3D) => DRAWN.some((kind) => kind in object)

/** The mark of the meshes that are the table itself (`Surface`), the only ones left in the picture of the table */
export const TABLE_ITSELF = { tableItself: true } as const

/**
 * The picture of the table that the end screen keeps: how much wider and deeper the table is photographed than what is kept (`around`: more is a softer vignette in it), how much farther than the board's camera it is seen from (`back`), where the middle of the table, where its light
 * is, lies in it, as a share of its height (`light`: near the top, the lit part of the card), and how bright that middle is at least, 0 to 1 (`bright`), a dark table being exposed longer, up to `exposure` times
 */
const TABLE_PICTURE = { around: 2, back: 1.3, light: 0.25, bright: 0.2, exposure: 2 } as const

/** How bright a square of a picture is, 0 to 1, as the eye weighs its channels */
function brightnessOf(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): number {
  const { data } = ctx.getImageData(x, y, size, size)
  let sum = 0
  for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!
  return sum / (data.length / 4) / 255
}

/**
 * Registers the picture of the table for the end screen (`setTableCapture`): the table with nothing on it, seen straight from above, from as far as the board's camera stands, with its pool of light and its vignette, and kept from a little above its middle down: lit at the top, darker toward the foot. `look` says what the
 * table looks like: another one is another picture
 */
export function TablePhoto({ settings, look }: { settings: CameraSettings; look: string }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)

  useEffect(
    () =>
      setTableCapture((width, height) => {
        const { around, back, light, bright, exposure } = TABLE_PICTURE
        const above = { ...settings, distance: settings.distance * back, tilt: 0, yaw: 0, targetX: 0, targetZ: 0 }
        const wide = Math.round(width * around)
        const deep = Math.round(height * around)
        const still = takeStill({ gl, scene, camera, settings: above, width: wide, height: deep, hide: (o) => draws(o) && !o.userData.tableItself })
        const kept = document.createElement("canvas")
        kept.width = width
        kept.height = height
        const ctx = kept.getContext("2d")!
        const draw = () => ctx.drawImage(still, (width - wide) / 2, height * light - deep / 2)
        draw()
        // A dark table is exposed longer: the picture added to itself, so that its motif and its light read as they are, only brighter
        const side = Math.round(Math.min(width, height) / 4)
        const longer = Math.min(exposure, bright / Math.max(0.01, brightnessOf(ctx, Math.round((width - side) / 2), Math.round(height * light - side / 2), side)))
        if (longer > 1) {
          ctx.globalCompositeOperation = "lighter"
          ctx.globalAlpha = longer - 1
          draw()
        }
        return kept.toDataURL("image/jpeg", 0.92)
      }),
    [gl, scene, camera, settings, look],
  )

  return null
}
