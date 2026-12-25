import type { PhotoRoom } from "@pbgo/core/lib/photo"
import { type Box3, type BufferGeometry, type Material, type Object3D, type PerspectiveCamera, Vector3 } from "three"

/** A box on the screen of a camera, in its own units: -1 to 1 from left to right and from the foot to the top */
export type ScreenBox = { left: number; right: number; bottom: number; top: number }

/** What is as wide as this share of the camera's distance is the ground or a light of the table, not something that lies on it */
const GROUND = 0.5
/** How much nearer or farther than the board shows it the table may be framed */
const ZOOM = { least: 0.45, most: 1.35 } as const

const CORNER = new Vector3()

const seen = (material: Material | Material[] | undefined) => (Array.isArray(material) ? material : [material]).some((m) => m && m.visible && m.opacity > 0.05)

/** Where what lies on the table stands on the screen of `camera`: the cards, the pieces, the plates of the players, not the table itself nor its lights and its dust. Null for an empty table. */
export function contentBox(scene: Object3D, camera: PerspectiveCamera, distance: number): ScreenBox | null {
  const box: ScreenBox = { left: Infinity, right: -Infinity, bottom: Infinity, top: -Infinity }
  scene.updateMatrixWorld()
  scene.traverseVisible((object) => {
    const mesh = object as Object3D & { isMesh?: boolean; geometry?: BufferGeometry; material?: Material | Material[] }
    if (!mesh.isMesh || !mesh.geometry || mesh.userData.tableItself || !seen(mesh.material)) return
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    const bounds: Box3 | null = mesh.geometry.boundingBox
    if (!bounds || bounds.isEmpty()) return
    const scale = mesh.matrixWorld.getMaxScaleOnAxis()
    if (bounds.getSize(CORNER).length() * scale > distance * GROUND || !(scale > 0.001)) return
    for (let i = 0; i < 8; i++) {
      CORNER.set(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y, i & 4 ? bounds.max.z : bounds.min.z)
        .applyMatrix4(mesh.matrixWorld)
        .project(camera)
      box.left = Math.min(box.left, CORNER.x)
      box.right = Math.max(box.right, CORNER.x)
      box.bottom = Math.min(box.bottom, CORNER.y)
      box.top = Math.max(box.top, CORNER.y)
    }
  })
  return Number.isFinite(box.left) && Number.isFinite(box.top) && box.right > box.left && box.top > box.bottom ? box : null
}

/** Turns the lens of `camera` so that the table is centred in `room`, as large as it can be there with all of `box` in it: from left to right on the middle of the table, where the camera looks, since a player who has no card left would else push it to a side, and from top to foot on `box`, without moving the camera: the table is seen as the players saw it, and it goes on past what they saw. */
export function frameIn(camera: PerspectiveCamera, box: ScreenBox | null, width: number, height: number, room: PhotoRoom): void {
  if (!box) return
  const wide = Math.max(-box.left, box.right) * width
  const deep = ((box.top - box.bottom) / 2) * height
  const zoom = Math.min(ZOOM.most, Math.max(ZOOM.least, Math.min((room.right - room.left) / wide, (room.bottom - room.top) / deep)))
  const y = ((1 - (box.top + box.bottom) / 2) / 2) * height
  camera.setViewOffset(width * zoom, height * zoom, (width * zoom) / 2 - (room.left + room.right) / 2, y * zoom - (room.top + room.bottom) / 2, width, height)
  camera.updateProjectionMatrix()
}
