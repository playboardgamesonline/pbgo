import { BoxGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { contentBox, frameIn } from "./photo-frame"

const W = 1600
const H = 1200
const ROOM = { left: 64, top: 168, right: 1536, bottom: 930 }

function table() {
  const scene = new Scene()
  const camera = new PerspectiveCamera(35, W / H, 0.1, 500)
  camera.position.set(0, 20, 12)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const add = (x: number, z: number) => {
    const card = new Mesh(new BoxGeometry(1, 0.1, 1.4), new MeshBasicMaterial())
    card.position.set(x, 0, z)
    scene.add(card)
    return card
  }
  return { scene, camera, add }
}

/** The box of what lies on the table, in the pixels of the photo */
function pixels(scene: Scene, camera: PerspectiveCamera) {
  const box = contentBox(scene, camera, 24)!
  return { left: ((box.left + 1) / 2) * W, right: ((box.right + 1) / 2) * W, top: ((1 - box.top) / 2) * H, bottom: ((1 - box.bottom) / 2) * H }
}

describe("the frame of the photo", () => {
  it.each([
    ["a table that leans to a side", [[-1, 0], [6, -3], [7, 1]]],
    ["a table wider than the photo", [[-14, 0], [14, 0], [0, 2]]],
    ["a deep table", [[0, -9], [0, 6]]],
  ])("keeps the middle of the table in the middle of its room, with %s whole in it", (_, cards) => {
    const { scene, camera, add } = table()
    for (const [x, z] of cards) add(x!, z!)
    frameIn(camera, contentBox(scene, camera, 24), W, H, ROOM)
    const seen = pixels(scene, camera)
    expect(((new Vector3().project(camera).x + 1) / 2) * W).toBeCloseTo((ROOM.left + ROOM.right) / 2, 0)
    expect((seen.top + seen.bottom) / 2).toBeCloseTo((ROOM.top + ROOM.bottom) / 2, 0)
    expect(seen.left).toBeGreaterThanOrEqual(ROOM.left - 1)
    expect(seen.right).toBeLessThanOrEqual(ROOM.right + 1)
    expect(seen.top).toBeGreaterThanOrEqual(ROOM.top - 1)
  })

  it("counts neither the ground nor what is not seen", () => {
    const { scene, camera, add } = table()
    add(0, 0)
    const alone = contentBox(scene, camera, 24)
    scene.add(new Mesh(new PlaneGeometry(200, 200), new MeshBasicMaterial()))
    add(5, 0).visible = false
    add(6, 0).material = new MeshBasicMaterial({ transparent: true, opacity: 0 })
    expect(contentBox(scene, camera, 24)).toEqual(alone)
  })

  it("leaves the camera as it is over an empty table", () => {
    const { scene, camera } = table()
    const before = camera.projectionMatrix.clone()
    frameIn(camera, contentBox(scene, camera, 24), W, H, ROOM)
    expect(camera.projectionMatrix.equals(before)).toBe(true)
  })
})
