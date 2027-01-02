import { Group, Mesh, PerspectiveCamera, PlaneGeometry, Scene } from "three"
import { describe, expect, it } from "vitest"
import { PERSONAL, personalRegions } from "./replay-regions"

/** A camera 10 above the middle of the table, looking straight down: 20 units high in a window of 400 × 200, so 10 pixels a unit */
function overhead() {
  const camera = new PerspectiveCamera(90, 2, 0.1, 100)
  camera.position.set(0, 10, 0)
  camera.up.set(0, 0, -1)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  return camera
}

function plate(x: number, z: number, personal = true) {
  const mesh = new Mesh(new PlaneGeometry(4, 2))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(x, 0, z)
  if (personal) mesh.userData = PERSONAL
  return mesh
}

const regionsOf = (scene: Scene, camera = overhead()) => {
  scene.updateMatrixWorld()
  return personalRegions(scene, camera, 400, 200)
}

describe("personalRegions", () => {
  it("covers a name where it stands on the canvas, with a margin, and nothing else", () => {
    const scene = new Scene().add(plate(5, -3), plate(0, 0, false))
    const [region, ...others] = regionsOf(scene)
    expect(others).toEqual([])
    expect(region!.x).toBeCloseTo(200 + 30 - 2)
    expect(region!.y).toBeCloseTo(100 - 40 - 2)
    expect(region!.width).toBeCloseTo(44)
    expect(region!.height).toBeCloseTo(24)
  })

  it("follows the seat that holds it, and leaves out one that is hidden or out of the picture", () => {
    const seat = new Group().add(plate(5, 0))
    seat.rotation.y = Math.PI
    const scene = new Scene().add(seat)
    expect(regionsOf(scene)[0]!.x).toBeCloseTo(200 - 70 - 2)
    seat.visible = false
    expect(regionsOf(scene)).toEqual([])
    expect(regionsOf(new Scene().add(plate(60, 0)))).toEqual([])
  })

  it("covers everything when a name passes beside the camera, where its edges cannot be told", () => {
    const wall = plate(0, 0)
    wall.rotation.x = 0
    wall.scale.y = 20
    expect(regionsOf(new Scene().add(wall))).toEqual([{ x: 0, y: 0, width: 400, height: 200 }])
  })
})
