import type { PerspectiveCamera } from "three"
import type { Field } from "../debug/settings"

const RAD = Math.PI / 180

/** Where the camera looks at the table from: `tilt` is measured from the vertical (0 looks straight down), `yaw` turns around the table, both in degrees; `distance` is in world units; `fov` is the vertical field of view in degrees; `targetX` / `targetZ` is the point of the table in the middle of the picture */
export type CameraSettings = {
  tilt: number
  yaw: number
  distance: number
  fov: number
  targetX: number
  targetZ: number
}

/** The camera's entrance: it starts `zoom` times farther, `rotate` degrees around and `tilt` degrees more tilted, then settles into `CameraSettings` over `duration` seconds */
export type CameraIntro = { enabled: boolean; duration: number; zoom: number; rotate: number; tilt: number }

/** The defaults of the entrance. Copy it for a game's own knobs: the camera reads the object it is given on every frame */
export const CAMERA_INTRO: CameraIntro = { enabled: true, duration: 2.6, zoom: 1.45, rotate: 22, tilt: 12 }

/** The knobs a debug panel offers for a `CameraSettings`: the table's camera, and the camera of the share photo */
export const CAMERA_FIELDS = {
  tilt: ["tilt °", 0, 85, 0.5],
  yaw: ["yaw °", -180, 180, 1],
  distance: ["distance", 4, 90, 0.1],
  fov: ["fov °", 10, 100, 0.5],
  targetX: ["target x", -12, 12, 0.05],
  targetZ: ["target z", -12, 12, 0.05],
} satisfies Record<keyof CameraSettings, Field>

/** The knobs a debug panel offers for a `CameraIntro` */
export const INTRO_FIELDS = {
  enabled: "enabled",
  duration: ["duration (s)", 0, 8, 0.1],
  zoom: ["zoom (×)", 1, 4, 0.01],
  rotate: ["rotate °", -180, 180, 1],
  tilt: ["tilt °", -45, 45, 0.5],
} satisfies Record<keyof CameraIntro, Field>

/** The camera never sinks below this height, so a flat view still clears the table */
export const MIN_HEIGHT = 0.5

/** A table framed for a 1.6 aspect ratio keeps its distance on wider screens and backs the camera off on narrower ones, so it always fits */
export const aspectScale = (aspect: number) => (aspect > 0 ? Math.max(1, 1.6 / aspect) : 1)

/** How much of the entrance is left `now` (milliseconds) when it began at `startedAt`: 1 at its start, 0 once settled, and 0 when it is off or has not begun. A `held` entrance waits at its start: 1, until it begins */
export function introRest(intro: CameraIntro, startedAt: number | null, now: number, held = false) {
  if (!intro.enabled || !(intro.duration > 0)) return 0
  if (held) return 1
  if (startedAt === null) return 0
  const progress = Math.min(1, Math.max(0, (now - startedAt) / (intro.duration * 1000)))
  return (1 - progress) ** 3
}

export type Placement = {
  /** Multiplies the distance: the live camera backs off on narrow screens (see `aspectScale`) */
  distanceScale?: number
  /** How much of the entrance is left (see `introRest`) */
  rest?: number
  /** The entrance that `rest` is a share of */
  intro?: CameraIntro
}

/** Puts a camera where `settings` say, looking at the target, with the entrance `rest` still has to cover. The same maths places the live camera and the camera of the share photo */
export function placeCamera(camera: PerspectiveCamera, settings: CameraSettings, { distanceScale = 1, rest = 0, intro = CAMERA_INTRO }: Placement = {}) {
  const distance = settings.distance * distanceScale * (1 + (intro.zoom - 1) * rest)
  const tilt = Math.max(0, settings.tilt + intro.tilt * rest) * RAD
  const yaw = (settings.yaw + intro.rotate * rest) * RAD
  camera.up.set(0, 1, 0)
  camera.position.set(
    settings.targetX + distance * Math.sin(tilt) * Math.sin(yaw),
    Math.max(MIN_HEIGHT, distance * Math.cos(tilt)),
    settings.targetZ + distance * Math.sin(tilt) * Math.cos(yaw),
  )
  // Straight above the target "up" has no direction left on the screen: take the table's far side
  if (tilt < 0.001) camera.up.set(-Math.sin(yaw), 0, -Math.cos(yaw))
  camera.lookAt(settings.targetX, 0, settings.targetZ)
  if (camera.fov !== settings.fov) {
    camera.fov = settings.fov
    camera.updateProjectionMatrix()
  }
}

/**
 * Makes the middle of a picture `width` wide that of its first `board` pixels: the camera is that of a picture `board` wide, and sees more of the table at its right (an offset view). The pointer, the hand held on the screen and the overlays read the
 * camera's own projection, so they follow. With no column (`board` as wide as the picture) the view is the plain one.
 */
export function centreInBoard(camera: PerspectiveCamera, board: number, width: number, height: number) {
  const view = camera.view
  if (board >= width) {
    if (view?.enabled) {
      camera.clearViewOffset()
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    return
  }
  // The canvas gives the camera its own proportions again when it is resized: the aspect is checked with the view
  if (view?.enabled && view.fullWidth === board && view.fullHeight === height && view.width === width && Math.abs(camera.aspect - board / height) < 1e-6) return
  camera.setViewOffset(board, height, 0, 0, width, height)
}

/** Where the eye of the camera stands once its entrance is over, in the world, for a window of `aspect` (its width over its height): what `placeCamera` gives the live camera, for a board that follows a line of sight without the camera itself (`seenBoxOfPoses`) */
export function eyeOf(settings: CameraSettings, aspect: number): { x: number; y: number; z: number } {
  const distance = settings.distance * aspectScale(aspect)
  const tilt = Math.max(0, settings.tilt) * RAD
  const yaw = settings.yaw * RAD
  return { x: settings.targetX + distance * Math.sin(tilt) * Math.sin(yaw), y: Math.max(MIN_HEIGHT, distance * Math.cos(tilt)), z: settings.targetZ + distance * Math.sin(tilt) * Math.cos(yaw) }
}
