import { Euler, Quaternion, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import type { Pose } from "../pose"
import { SWEEP, scratchPose, sweepDelay, sweepPose } from "./sweep-path"

const from: Pose = { position: new Vector3(0, 0, 0), quaternion: new Quaternion(), scale: 1 }
const to: Pose = { position: new Vector3(4, 0, 2), quaternion: new Quaternion().setFromEuler(new Euler(Math.PI, 0, 0)), scale: 0.5 }

describe("sweepDelay", () => {
  it("sends one card at once and the others one a hair after the other", () => {
    expect(sweepDelay(0, 1)).toBe(0)
    expect(sweepDelay(1, 3)).toBeCloseTo(SWEEP.step)
  })

  it("spreads many cards over `most` at the most", () => {
    expect(sweepDelay(99, 100)).toBeCloseTo(SWEEP.most)
  })
})

describe("sweepPose", () => {
  it("starts where the card left and ends on the place, with its turn and its scale", () => {
    const start = sweepPose(scratchPose(), from, to, 0)
    expect(start.position.distanceTo(from.position)).toBeCloseTo(0)
    const end = sweepPose(scratchPose(), from, to, 1)
    expect(end.position.distanceTo(to.position)).toBeCloseTo(0)
    expect(end.quaternion.angleTo(to.quaternion)).toBeCloseTo(0)
    expect(end.scale).toBeCloseTo(0.5)
  })

  it("arches above the straight line on its way", () => {
    const mid = sweepPose(scratchPose(), from, to, 0.5)
    expect(mid.position.y).toBeGreaterThan(0.1)
  })

  it("holds the ends for a `u` out of 0 to 1", () => {
    expect(sweepPose(scratchPose(), from, to, 2).position.distanceTo(to.position)).toBeCloseTo(0)
    expect(sweepPose(scratchPose(), from, to, -1).position.distanceTo(from.position)).toBeCloseTo(0)
  })
})
