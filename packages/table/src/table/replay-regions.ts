import type { Region } from "@pbgo/analytics/replay"
import { type Camera, type Mesh, type Object3D, Vector4 } from "three"

/** The `userData` of a mesh that says who somebody is (a nickname, a picture), and of one that does not: constants, so that a mesh is not given a new object at each draw */
export const PERSONAL = { personal: true }
export const NOT_PERSONAL = {}

/** How far past the mesh the black goes, in pixels: the table is drawn antialiased and the recorder scales the frame */
const MARGIN = 2

const corner = new Vector4()

/** Where a mesh stands on a canvas of `width` × `height` CSS pixels as `camera` last drew it: null when nothing of it is in the picture, the whole canvas when it passes beside the camera, where its edges cannot be told */
function regionOf(mesh: Mesh, camera: Camera, width: number, height: number): Region | null {
  mesh.geometry.computeBoundingBox()
  const box = mesh.geometry.boundingBox
  if (!box || box.isEmpty()) return null
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
  let behind = 0
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z, 1)
    // The matrices of the last frame drawn, which is the one on the canvas
    corner.applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
    if (corner.w <= 1e-6) {
      behind++
      continue
    }
    const x = ((corner.x / corner.w + 1) / 2) * width
    const y = ((1 - corner.y / corner.w) / 2) * height
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  if (behind === 8) return null
  if (behind > 0) return { x: 0, y: 0, width, height }
  left = Math.max(0, left - MARGIN)
  top = Math.max(0, top - MARGIN)
  right = Math.min(width, right + MARGIN)
  bottom = Math.min(height, bottom + MARGIN)
  return right > left && bottom > top ? { x: left, y: top, width: right - left, height: bottom - top } : null
}

/** The parts of the picture that show who the players are: every mesh of the scene marked `PERSONAL` that is drawn */
export function personalRegions(scene: Object3D, camera: Camera, width: number, height: number): Region[] {
  const regions: Region[] = []
  scene.traverseVisible((object) => {
    if (!object.userData.personal || !("isMesh" in object)) return
    const region = regionOf(object as Mesh, camera, width, height)
    if (region) regions.push(region)
  })
  return regions
}
