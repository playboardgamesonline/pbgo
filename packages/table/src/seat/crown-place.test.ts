import { PerspectiveCamera, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { screenUp } from "./crown"

/** A camera looking at the middle of the table from above and in front, as the table's camera does */
function camera(): PerspectiveCamera {
  const view = new PerspectiveCamera(35, 16 / 9, 0.1, 300)
  view.position.set(0, 14, 12)
  view.lookAt(0, 0, 0)
  view.updateProjectionMatrix()
  view.updateMatrixWorld()
  return view
}

describe("where the turn crown stands", () => {
  const view = camera()
  const seen = (point: Vector3) => point.clone().project(view)

  it("is seen upright, straight above the avatar, from its foot to its top, at every seat round the table", () => {
    for (const at of [new Vector3(-6, 0.02, -3), new Vector3(6, 0.02, -3), new Vector3(-7, 0.02, 2), new Vector3(0, 0.02, -5), new Vector3(0, 0.02, 5)]) {
      const foot = new Vector3()
      const up = new Vector3()
      screenUp(view, at, 0.5, foot, up)
      const avatar = seen(at)
      for (const rise of [0, 0.3, 0.6]) {
        const point = seen(foot.clone().addScaledVector(up, rise))
        expect(point.x).toBeCloseTo(avatar.x, 6)
        expect(point.y).toBeGreaterThan(avatar.y)
      }
      // its foot lies on the table, as far from the avatar as asked, and it barely leaves the vertical of the table
      expect(foot.y).toBeCloseTo(at.y, 9)
      expect(up.y).toBeGreaterThan(0.85)
    }
  })
})
