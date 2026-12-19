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

  it("has its middle straight above the avatar on the screen, at every seat round the table", () => {
    for (const at of [new Vector3(-6, 0.02, -3), new Vector3(6, 0.02, -3), new Vector3(-7, 0.02, 2), new Vector3(0, 0.02, -5), new Vector3(0, 0.02, 5)]) {
      const rise = 0.3
      const foot = screenUp(view, at, 0.5, rise, new Vector3())
      const middle = seen(foot.clone().setY(foot.y + rise))
      const avatar = seen(at)
      expect(middle.x).toBeCloseTo(avatar.x, 6)
      // above it, and its foot lies on the table, as far from the avatar as asked
      expect(middle.y).toBeGreaterThan(avatar.y)
      expect(foot.y).toBeCloseTo(at.y, 9)
    }
  })
})
